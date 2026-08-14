import * as SQLite from "expo-sqlite";
import * as Crypto from "expo-crypto";

// ============================================================
// Base de datos LOCAL (SQLite) — LA FUENTE DE VERDAD de la app.
// Espejo del esquema de Supabase (supabase/migrations/), con dos añadidos:
//  - sin_respaldar: marca las filas pendientes de subir en el próximo respaldo.
//  - tablas lapidas / config_local: cola de borrados remotos y estado interno.
// Toda lectura/escritura de los módulos pasa por aquí; funciona 100% offline.
// El archivo queda cifrado por iOS con NSFileProtectionComplete (app.json).
// ============================================================

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) dbPromise = abrirYMigrar();
  return dbPromise;
}

async function abrirYMigrar(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync("finanzas.db");
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const { user_version: version } = (await db.getFirstAsync<{
    user_version: number;
  }>("PRAGMA user_version"))!;

  if (version < 1) {
    // Migración + bump de versión en una sola transacción: o entra todo o nada.
    await db.execAsync(`begin; ${MIGRACION_1} pragma user_version = 1; commit;`);
  }
  if (version < 2) {
    await db.execAsync(`begin; ${MIGRACION_2} pragma user_version = 2; commit;`);
  }
  return db;
}

// Espejo de supabase/migrations/0001_esquema_inicial.sql (mismos CHECK).
// Diferencias deliberadas: ids TEXT (UUID generado con expo-crypto), fechas TEXT
// ISO-8601, montos REAL, jsonb como TEXT (JSON serializado), sin RLS (la app
// está protegida por Face ID y el archivo por File Protection del sistema).
const MIGRACION_1 = `
create table if not exists activos (
  id text primary key,
  user_id text not null,
  tipo text not null check (tipo in ('fondo', 'bien', 'inversion')),
  nombre text not null check (length(trim(nombre)) > 0),
  categoria text,
  meta real check (meta is null or meta >= 0),
  valor_actual real not null default 0 check (valor_actual >= 0),
  monto_invertido real check (monto_invertido is null or monto_invertido >= 0),
  updated_at text not null,
  sin_respaldar integer not null default 1,
  check (tipo = 'fondo' or meta is null),
  check (tipo = 'inversion' or monto_invertido is null),
  check (tipo <> 'fondo' or categoria is null)
);

create table if not exists movimientos (
  id text primary key,
  user_id text not null,
  tipo text not null check (tipo in ('ingreso', 'gasto', 'ahorro')),
  categoria text not null,
  monto real not null check (monto > 0),
  fijo integer check (fijo is null or fijo in (0, 1)), -- boolean 0/1; solo gastos
  activo_id text references activos (id) on delete set null, -- solo ahorros
  fecha text not null,
  created_at text not null,
  deleted_at text,             -- soft delete: nunca DELETE físico
  sin_respaldar integer not null default 1,
  check (tipo = 'gasto' or fijo is null),
  check (tipo = 'ahorro' or activo_id is null)
);

create table if not exists deudas (
  id text primary key,
  user_id text not null,
  nombre text not null check (length(trim(nombre)) > 0),
  cuota real not null check (cuota > 0),
  plazo_total integer not null check (plazo_total > 0),
  meses_restantes integer not null
    check (meses_restantes >= 0 and meses_restantes <= plazo_total),
  sin_respaldar integer not null default 1
);

create table if not exists categorias (
  id text primary key,
  user_id text not null,
  nombre text not null check (length(trim(nombre)) > 0),
  tipo text not null check (tipo in ('ingreso', 'gasto')),
  sin_respaldar integer not null default 1,
  unique (user_id, tipo, nombre)
);

create table if not exists perfil_configuracion (
  user_id text primary key,
  moneda text not null default '$',
  tema text not null default 'claro' check (tema in ('claro', 'oscuro')),
  presupuesto_sueldo text not null
    default '{"necesidades":50,"ahorro":35,"gustos":15}',
  presupuesto_extra text not null default '{"ahorro":80,"gustos":20}',
  sin_respaldar integer not null default 1
);

create index if not exists movimientos_fecha_idx
  on movimientos (fecha desc) where deleted_at is null;
create index if not exists movimientos_activo_idx on movimientos (activo_id);
-- Índices parciales para el barrido incremental del respaldo:
create index if not exists activos_pendientes_idx on activos (sin_respaldar) where sin_respaldar = 1;
create index if not exists movimientos_pendientes_idx on movimientos (sin_respaldar) where sin_respaldar = 1;
create index if not exists deudas_pendientes_idx on deudas (sin_respaldar) where sin_respaldar = 1;
create index if not exists categorias_pendientes_idx on categorias (sin_respaldar) where sin_respaldar = 1;

-- Al EDITAR cualquier columna de datos, la fila queda marcada para respaldo
-- automáticamente (los INSERT ya nacen con sin_respaldar = 1 por default).
-- El desmarcado del motor de respaldo (set sin_respaldar = 0) no toca columnas
-- de datos, así que no dispara estos triggers. En activos el mismo trigger
-- mantiene también updated_at (espejo del trigger remoto).
create trigger if not exists activos_touch
after update of tipo, nombre, categoria, meta, valor_actual, monto_invertido on activos
begin
  update activos
    set updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), sin_respaldar = 1
    where id = new.id;
end;

create trigger if not exists movimientos_marcar
after update of tipo, categoria, monto, fijo, activo_id, fecha, deleted_at on movimientos
begin
  update movimientos set sin_respaldar = 1 where id = new.id;
end;

create trigger if not exists deudas_marcar
after update of nombre, cuota, plazo_total, meses_restantes on deudas
begin
  update deudas set sin_respaldar = 1 where id = new.id;
end;

create trigger if not exists categorias_marcar
after update of nombre, tipo on categorias
begin
  update categorias set sin_respaldar = 1 where id = new.id;
end;

create trigger if not exists perfil_marcar
after update of moneda, tema, presupuesto_sueldo, presupuesto_extra on perfil_configuracion
begin
  update perfil_configuracion set sin_respaldar = 1 where user_id = new.user_id;
end;

-- Cola de borrados físicos locales (activos/deudas/categorias) pendientes de
-- replicar en Supabase. Movimientos NUNCA entran aquí (soft delete).
create table if not exists lapidas (
  tabla text not null check (tabla in ('activos', 'deudas', 'categorias')),
  id text not null,
  primary key (tabla, id)
);

-- Estado interno clave/valor: usuario_actual, email_actual, ultimo_respaldo…
create table if not exists config_local (
  clave text primary key,
  valor text not null
);
`;

// MIGRACION_1 ya se aplicó en teléfonos reales: NO se edita nunca. Todo cambio
// posterior del esquema entra como una migración nueva.
// v2: descripción libre y opcional del movimiento ("Chicles", "Almuerzo con Ana").
// Es solo memoria para el usuario; la categoría sigue siendo la que manda en el
// presupuesto. El trigger se recrea para que también marque el respaldo si
// algún día la descripción se vuelve editable.
const MIGRACION_2 = `
alter table movimientos add column descripcion text;

drop trigger if exists movimientos_marcar;
create trigger movimientos_marcar
after update of tipo, categoria, descripcion, monto, fijo, activo_id, fecha, deleted_at on movimientos
begin
  update movimientos set sin_respaldar = 1 where id = new.id;
end;
`;

/** UUID v4 generado localmente; el mismo id viaja al respaldo (upsert directo). */
export function nuevoId(): string {
  return Crypto.randomUUID();
}

export function ahoraISO(): string {
  return new Date().toISOString();
}

// ---------- config_local ----------

export async function getConfigLocal(clave: string): Promise<string | null> {
  const db = await getDb();
  const fila = await db.getFirstAsync<{ valor: string }>(
    "select valor from config_local where clave = ?",
    clave
  );
  return fila?.valor ?? null;
}

export async function setConfigLocal(clave: string, valor: string) {
  const db = await getDb();
  await db.runAsync(
    "insert into config_local (clave, valor) values (?, ?) on conflict (clave) do update set valor = excluded.valor",
    clave,
    valor
  );
}

export async function borrarConfigLocal(clave: string) {
  const db = await getDb();
  await db.runAsync("delete from config_local where clave = ?", clave);
}

/** Registra un borrado físico local para replicarlo en la nube al respaldar. */
export async function anotarLapida(
  tabla: "activos" | "deudas" | "categorias",
  id: string
) {
  const db = await getDb();
  await db.runAsync(
    "insert or ignore into lapidas (tabla, id) values (?, ?)",
    tabla,
    id
  );
}
