import { ahoraISO, getConfigLocal, getDb, nuevoId, setConfigLocal } from "../../lib/db";
import { Activo, Categoria, Movimiento, TipoMovimiento } from "../../lib/modelos";
import {
  PRESUPUESTO_EXTRA_DEFAULT,
  PRESUPUESTO_SUELDO_DEFAULT,
  PresupuestoExtra,
  PresupuestoSueldo,
} from "../../lib/presupuesto";

// Acceso a datos del módulo Movimientos. Todo contra SQLite local (db.ts);
// los INSERT nacen con sin_respaldar = 1 (default) y los UPDATE quedan
// marcados por los triggers, así que el respaldo los recoge solo.

/** Categorías iniciales del prototipo; se siembran una sola vez por usuario. */
export const CATEGORIAS_DEFAULT = {
  ingreso: ["Sueldo", "Décimo", "Otro ingreso"],
  gasto: [
    "Crédito 36 meses",
    "IESS Quirografario",
    "Vivienda/Servicios/Comida",
    "Almuerzo",
    "Recarga celular",
    "Transporte",
    "Regalo / Gusto",
    "Otro gasto",
  ],
} as const;

/**
 * Siembra las categorías iniciales UNA sola vez. La marca vive en config_local
 * y no en el conteo de la tabla: desde la Fase 7 el usuario puede borrarlas
 * todas en Ajustes, y no deben reaparecer solas.
 */
export async function asegurarCategoriasDefault(userId: string) {
  if ((await getConfigLocal("categorias_sembradas")) === "1") return;
  const db = await getDb();
  for (const tipo of ["ingreso", "gasto"] as const) {
    for (const nombre of CATEGORIAS_DEFAULT[tipo]) {
      await db.runAsync(
        "insert or ignore into categorias (id, user_id, nombre, tipo) values (?, ?, ?, ?)",
        nuevoId(),
        userId,
        nombre,
        tipo
      );
    }
  }
  await setConfigLocal("categorias_sembradas", "1");
}

/** Historial completo (sin borrados), del más reciente al más antiguo. */
export async function listarMovimientos(userId: string): Promise<Movimiento[]> {
  const db = await getDb();
  return db.getAllAsync<Movimiento>(
    `select * from movimientos
      where user_id = ? and deleted_at is null
      order by fecha desc, created_at desc`,
    userId
  );
}

export async function listarCategorias(userId: string): Promise<Categoria[]> {
  const db = await getDb();
  return db.getAllAsync<Categoria>(
    "select * from categorias where user_id = ? order by rowid",
    userId
  );
}

export async function listarActivos(userId: string): Promise<Activo[]> {
  const db = await getDb();
  return db.getAllAsync<Activo>(
    "select * from activos where user_id = ? order by rowid",
    userId
  );
}

export async function guardarIngreso(
  userId: string,
  categoria: string,
  monto: number,
  descripcion: string | null
) {
  await insertarMovimiento(userId, "ingreso", categoria, descripcion, monto, null, null);
}

export async function guardarGasto(
  userId: string,
  categoria: string,
  monto: number,
  fijo: boolean,
  descripcion: string | null
) {
  await insertarMovimiento(
    userId,
    "gasto",
    categoria,
    descripcion,
    monto,
    fijo ? 1 : 0,
    null
  );
}

/**
 * Un ahorro exige activo destino (fondo o inversión) e incrementa
 * automáticamente su valor_actual; ambas escrituras van en una transacción.
 */
export async function guardarAhorro(
  userId: string,
  activo: Activo,
  monto: number,
  descripcion: string | null
) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await insertarMovimiento(
      userId,
      "ahorro",
      activo.nombre,
      descripcion,
      monto,
      null,
      activo.id
    );
    await db.runAsync(
      "update activos set valor_actual = valor_actual + ? where id = ?",
      monto,
      activo.id
    );
  });
}

async function insertarMovimiento(
  userId: string,
  tipo: "ingreso" | "gasto" | "ahorro",
  categoria: string,
  descripcion: string | null,
  monto: number,
  fijo: number | null,
  activoId: string | null
) {
  const db = await getDb();
  const ahora = ahoraISO();
  await db.runAsync(
    `insert into movimientos (id, user_id, tipo, categoria, descripcion, monto, fijo, activo_id, fecha, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    nuevoId(),
    userId,
    tipo,
    categoria,
    descripcion,
    monto,
    fijo,
    activoId,
    ahora,
    ahora
  );
}

/**
 * Edición de un movimiento ya guardado. Un ahorro tiene efecto lateral sobre el
 * valor_actual de su activo destino, así que el cambio se aplica en dos pasos
 * dentro de una transacción: se revierte el aporte anterior y se aplica el
 * nuevo. Eso cubre también cambiar de activo destino o dejar de ser ahorro.
 * La fecha NO se toca: corregir un dato mal cargado no debe moverlo de mes.
 */
export async function actualizarMovimiento(
  anterior: Movimiento,
  cambios: {
    tipo: TipoMovimiento;
    categoria: string;
    descripcion: string | null;
    monto: number;
    fijo: number | null;
    activoId: string | null;
  }
) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    // max(0, ...) por el CHECK valor_actual >= 0, igual que al eliminar.
    if (anterior.tipo === "ahorro" && anterior.activo_id) {
      await db.runAsync(
        "update activos set valor_actual = max(0, valor_actual - ?) where id = ?",
        anterior.monto,
        anterior.activo_id
      );
    }
    if (cambios.tipo === "ahorro" && cambios.activoId) {
      await db.runAsync(
        "update activos set valor_actual = valor_actual + ? where id = ?",
        cambios.monto,
        cambios.activoId
      );
    }
    await db.runAsync(
      `update movimientos
          set tipo = ?, categoria = ?, descripcion = ?, monto = ?, fijo = ?, activo_id = ?
        where id = ?`,
      cambios.tipo,
      cambios.categoria,
      cambios.descripcion,
      cambios.monto,
      cambios.fijo,
      cambios.activoId,
      anterior.id
    );
  });
}

/**
 * Borrado SIEMPRE lógico (deleted_at); nunca DELETE físico. Si era un ahorro,
 * revierte el aporte del activo destino (sin bajar de 0 por el CHECK).
 */
export async function eliminarMovimiento(m: Movimiento) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "update movimientos set deleted_at = ? where id = ?",
      ahoraISO(),
      m.id
    );
    if (m.tipo === "ahorro" && m.activo_id) {
      await db.runAsync(
        "update activos set valor_actual = max(0, valor_actual - ?) where id = ?",
        m.monto,
        m.activo_id
      );
    }
  });
}

export interface PerfilPresupuesto {
  moneda: string;
  presupuestoSueldo: PresupuestoSueldo;
  presupuestoExtra: PresupuestoExtra;
}

export async function cargarPerfil(userId: string): Promise<PerfilPresupuesto> {
  const db = await getDb();
  const fila = await db.getFirstAsync<{
    moneda: string;
    presupuesto_sueldo: string;
    presupuesto_extra: string;
  }>(
    "select moneda, presupuesto_sueldo, presupuesto_extra from perfil_configuracion where user_id = ?",
    userId
  );
  return {
    moneda: fila?.moneda ?? "$",
    presupuestoSueldo: parseJson(fila?.presupuesto_sueldo, PRESUPUESTO_SUELDO_DEFAULT),
    presupuestoExtra: parseJson(fila?.presupuesto_extra, PRESUPUESTO_EXTRA_DEFAULT),
  };
}

function parseJson<T>(texto: string | undefined, fallback: T): T {
  if (!texto) return fallback;
  try {
    return { ...fallback, ...JSON.parse(texto) };
  } catch {
    return fallback;
  }
}
