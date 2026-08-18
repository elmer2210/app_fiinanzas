import * as Network from "expo-network";
import { supabase } from "./supabase";
import { getDb, getConfigLocal, setConfigLocal } from "./db";
import { avisarDatosRecargados } from "./eventos";

// ============================================================
// Motor de respaldo: UNA sola vía, local → Supabase.
// - Incremental: solo sube filas con sin_respaldar = 1 y procesa lápidas.
// - Nunca bloqueante: sin red o sin sesión → termina en silencio.
// - Local siempre gana: la nube jamás pisa datos locales (salvo la
//   restauración inicial explícita cuando la base local está vacía).
// Disparadores: al abrir la app (si hay red) y botón "Respaldar ahora".
// ============================================================

export interface ResultadoRespaldo {
  ok: boolean;
  /** null cuando ok=false */
  filasRespaldadas: number | null;
  motivo?: "sin_red" | "sin_sesion" | "error";
  detalle?: string;
}

const TABLAS_DATOS = ["activos", "movimientos", "deudas", "categorias"] as const;
const LOTE = 200;
/** Tamaño de página al BAJAR de la nube; debe ser <= al "Max rows" de PostgREST. */
const PAGINA = 1000;

// Por defecto el upsert resuelve por id (PK). Las categorías necesitan su
// clave natural: tras reinstalar la app, las de fábrica se siembran de nuevo
// con UUID distintos y chocarían contra unique (user_id, tipo, nombre) de la
// nube. Resolviendo por esa clave, la fila remota se actualiza (adopta el id
// local) en vez de romper el respaldo entero.
const OPCIONES_UPSERT: Partial<
  Record<(typeof TABLAS_DATOS)[number], { onConflict: string }>
> = {
  categorias: { onConflict: "user_id,tipo,nombre" },
};

let respaldoEnCurso = false;

async function hayInternet(): Promise<boolean> {
  try {
    const estado = await Network.getNetworkStateAsync();
    return !!estado.isConnected && estado.isInternetReachable !== false;
  } catch {
    return false;
  }
}

async function sesionActiva(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** Convierte una fila local al formato del esquema remoto. */
function aFilaRemota(tabla: string, fila: Record<string, unknown>) {
  const { sin_respaldar: _omitido, ...resto } = fila;
  if (tabla === "movimientos" && resto.fijo != null) {
    resto.fijo = resto.fijo === 1; // integer 0/1 → boolean
  }
  if (tabla === "perfil_configuracion") {
    resto.presupuesto_sueldo = JSON.parse(resto.presupuesto_sueldo as string);
    resto.presupuesto_extra = JSON.parse(resto.presupuesto_extra as string);
  }
  return resto;
}

export async function respaldarAhora(): Promise<ResultadoRespaldo> {
  if (respaldoEnCurso) {
    return { ok: false, filasRespaldadas: null, motivo: "error", detalle: "Respaldo ya en curso" };
  }
  respaldoEnCurso = true;
  try {
    if (!(await hayInternet())) {
      return { ok: false, filasRespaldadas: null, motivo: "sin_red" };
    }
    const userId = await sesionActiva();
    if (!userId) {
      return { ok: false, filasRespaldadas: null, motivo: "sin_sesion" };
    }

    const db = await getDb();
    let total = 0;

    // 1) Lápidas: replicar borrados físicos (activos/deudas/categorias).
    const lapidas = await db.getAllAsync<{ tabla: string; id: string }>(
      "select tabla, id from lapidas"
    );
    for (const { tabla, id } of lapidas) {
      const { error } = await supabase.from(tabla).delete().eq("id", id);
      if (error) throw new Error(`lapida ${tabla}/${id}: ${error.message}`);
      await db.runAsync("delete from lapidas where tabla = ? and id = ?", tabla, id);
    }

    // 2) Filas pendientes por tabla, en lotes (activos primero por la FK).
    for (const tabla of TABLAS_DATOS) {
      for (;;) {
        const filas = await db.getAllAsync<Record<string, unknown>>(
          `select * from ${tabla} where sin_respaldar = 1 limit ${LOTE}`
        );
        if (!filas.length) break;
        const { error } = await supabase
          .from(tabla)
          .upsert(filas.map((f) => aFilaRemota(tabla, f)), OPCIONES_UPSERT[tabla]);
        if (error) throw new Error(`${tabla}: ${error.message}`);

        // Desmarcar SOLO las filas que no cambiaron durante la subida: si el
        // usuario editó una fila mientras viajaba a la nube, debe seguir
        // marcada para el próximo respaldo (se compara el contenido actual
        // contra el que efectivamente se subió).
        const ids = filas.map((f) => f.id as string);
        const marcadores = ids.map(() => "?").join(",");
        const actuales = await db.getAllAsync<Record<string, unknown>>(
          `select * from ${tabla} where id in (${marcadores})`,
          ...ids
        );
        const huella = (f: Record<string, unknown>) =>
          JSON.stringify({ ...f, sin_respaldar: 0 });
        const porId = new Map(actuales.map((f) => [f.id as string, huella(f)]));
        const sinCambios = filas
          .filter((f) => porId.get(f.id as string) === huella(f))
          .map((f) => f.id as string);
        if (sinCambios.length) {
          await db.runAsync(
            `update ${tabla} set sin_respaldar = 0 where id in (${sinCambios.map(() => "?").join(",")})`,
            ...sinCambios
          );
        }
        total += filas.length;
        // Si alguna fila cambió en pleno vuelo, sigue marcada y el bucle la
        // resubirá en la siguiente vuelta.
      }
    }

    // 3) Perfil (1:1, sin lotes). Se toma el pendiente sin filtrar por el id
    // de la sesión: el usuario actual vive en config_local y la base local es
    // mono-usuario; si no coincidiera con la sesión, RLS rechaza y se reporta.
    const perfil = await db.getFirstAsync<Record<string, unknown>>(
      "select * from perfil_configuracion where sin_respaldar = 1"
    );
    if (perfil) {
      const { error } = await supabase
        .from("perfil_configuracion")
        .upsert(aFilaRemota("perfil_configuracion", perfil));
      if (error) throw new Error(`perfil: ${error.message}`);
      await db.runAsync(
        "update perfil_configuracion set sin_respaldar = 0 where user_id = ?",
        perfil.user_id as string
      );
      total += 1;
    }

    await setConfigLocal("ultimo_respaldo", new Date().toISOString());
    return { ok: true, filasRespaldadas: total };
  } catch (e) {
    return {
      ok: false,
      filasRespaldadas: null,
      motivo: "error",
      detalle: e instanceof Error ? e.message : String(e),
    };
  } finally {
    respaldoEnCurso = false;
  }
}

/** Respaldo automático al abrir la app: en segundo plano y en silencio. */
export function respaldoAlAbrir() {
  void respaldarAhora();
}

export async function fechaUltimoRespaldo(): Promise<Date | null> {
  const iso = await getConfigLocal("ultimo_respaldo");
  return iso ? new Date(iso) : null;
}

// ============================================================
// Restauración inicial (nube → local), SOLO cuando la base local está
// vacía y la nube tiene datos (ej. app reinstalada). Única excepción a
// "local siempre gana", y siempre con confirmación explícita del usuario.
// ============================================================

async function baseLocalVacia(): Promise<boolean> {
  const db = await getDb();
  const local = await db.getFirstAsync<{ n: number }>(
    `select (select count(*) from movimientos) +
            (select count(*) from activos) +
            (select count(*) from deudas) as n`
  );
  return (local?.n ?? 0) === 0;
}

export async function nubeTieneDatosYLocalVacia(): Promise<boolean> {
  if (!(await baseLocalVacia())) return false;
  if (!(await hayInternet())) return false;
  const { count, error } = await supabase
    .from("movimientos")
    .select("id", { count: "exact", head: true });
  if (error) return false;
  if ((count ?? 0) > 0) return true;
  const { count: nActivos, error: errorActivos } = await supabase
    .from("activos")
    .select("id", { count: "exact", head: true });
  return !errorActivos && (nActivos ?? 0) > 0;
}

export async function restaurarDesdeNube(): Promise<void> {
  // Los "insert or replace" de abajo solo son seguros sobre base vacía
  // (un REPLACE con FKs activas haría DELETE real y dispararía set null).
  if (!(await baseLocalVacia())) {
    throw new Error("La base local ya tiene datos; no se puede restaurar encima.");
  }
  const db = await getDb();
  // PostgREST corta las respuestas en 1000 filas por defecto (ajuste "Max rows"
  // del proyecto). Sin paginar, una restauración con más de 1000 movimientos
  // recuperaría solo los primeros y el resto se perdería EN SILENCIO. Se baja
  // por páginas, ordenando por id para que el corte sea estable.
  const bajar = async (tabla: string): Promise<Record<string, any>[]> => {
    // perfil_configuracion no tiene columna id: su PK es user_id.
    const clave = tabla === "perfil_configuracion" ? "user_id" : "id";
    const todo: Record<string, any>[] = [];
    for (let desde = 0; ; desde += PAGINA) {
      const { data, error } = await supabase
        .from(tabla)
        .select("*")
        .order(clave, { ascending: true })
        .range(desde, desde + PAGINA - 1);
      if (error) throw new Error(`${tabla}: ${error.message}`);
      todo.push(...(data ?? []));
      if ((data?.length ?? 0) < PAGINA) return todo;
    }
  };

  const activos = await bajar("activos");
  const movimientos = await bajar("movimientos");
  const deudas = await bajar("deudas");
  const categorias = await bajar("categorias");
  const perfiles = await bajar("perfil_configuracion");

  await db.withTransactionAsync(async () => {
    for (const a of activos) {
      await db.runAsync(
        `insert or replace into activos
           (id, user_id, tipo, nombre, categoria, meta, valor_actual, monto_invertido, updated_at, sin_respaldar)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        a.id, a.user_id, a.tipo, a.nombre, a.categoria, a.meta, a.valor_actual, a.monto_invertido, a.updated_at
      );
    }
    for (const m of movimientos) {
      await db.runAsync(
        `insert or replace into movimientos
           (id, user_id, tipo, categoria, descripcion, monto, fijo, activo_id, fecha, created_at, deleted_at, sin_respaldar)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        m.id, m.user_id, m.tipo, m.categoria, m.descripcion ?? null, m.monto,
        m.fijo === null ? null : m.fijo ? 1 : 0,
        m.activo_id, m.fecha, m.created_at, m.deleted_at
      );
    }
    for (const d of deudas) {
      await db.runAsync(
        `insert or replace into deudas
           (id, user_id, nombre, cuota, plazo_total, meses_restantes, sin_respaldar)
         values (?, ?, ?, ?, ?, ?, 0)`,
        d.id, d.user_id, d.nombre, d.cuota, d.plazo_total, d.meses_restantes
      );
    }
    for (const c of categorias) {
      await db.runAsync(
        `insert or replace into categorias (id, user_id, nombre, tipo, sin_respaldar)
         values (?, ?, ?, ?, 0)`,
        c.id, c.user_id, c.nombre, c.tipo
      );
    }
    for (const p of perfiles) {
      await db.runAsync(
        `insert or replace into perfil_configuracion
           (user_id, moneda, tema, presupuesto_sueldo, presupuesto_extra, sin_respaldar)
         values (?, ?, ?, ?, ?, 0)`,
        p.user_id, p.moneda, p.tema,
        JSON.stringify(p.presupuesto_sueldo), JSON.stringify(p.presupuesto_extra)
      );
    }
  });

  // Tras restaurar, local y nube están al día: reflejarlo en la UI.
  await setConfigLocal("ultimo_respaldo", new Date().toISOString());
  // Las categorías vienen de la nube: no volver a sembrar las de fábrica
  // (el usuario pudo haber borrado varias en Ajustes).
  await setConfigLocal("categorias_sembradas", "1");
  // Las pantallas ya montadas (Inicio) no se enteran solas de este cambio.
  avisarDatosRecargados();
}
