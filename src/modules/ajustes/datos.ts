import { anotarLapida, getDb, nuevoId } from "../../lib/db";
import { PresupuestoExtra, PresupuestoSueldo } from "../../lib/presupuesto";

// Escrituras de Ajustes sobre la base local. Los triggers de db.ts marcan
// sin_respaldar = 1 en cada UPDATE, así que el respaldo las recoge solo.

export async function guardarMoneda(userId: string, moneda: string) {
  const db = await getDb();
  await db.runAsync(
    "update perfil_configuracion set moneda = ? where user_id = ?",
    moneda,
    userId
  );
}

export async function guardarTema(userId: string, tema: "claro" | "oscuro") {
  const db = await getDb();
  await db.runAsync(
    "update perfil_configuracion set tema = ? where user_id = ?",
    tema,
    userId
  );
}

/** Los presupuestos viajan como JSON serializado (jsonb en el esquema remoto). */
export async function guardarPresupuestoSueldo(
  userId: string,
  p: PresupuestoSueldo
) {
  const db = await getDb();
  await db.runAsync(
    "update perfil_configuracion set presupuesto_sueldo = ? where user_id = ?",
    JSON.stringify(p),
    userId
  );
}

export async function guardarPresupuestoExtra(
  userId: string,
  p: PresupuestoExtra
) {
  const db = await getDb();
  await db.runAsync(
    "update perfil_configuracion set presupuesto_extra = ? where user_id = ?",
    JSON.stringify(p),
    userId
  );
}

/** Devuelve false si ya existía una categoría con ese nombre y tipo. */
export async function crearCategoria(
  userId: string,
  tipo: "ingreso" | "gasto",
  nombre: string
): Promise<boolean> {
  const db = await getDb();
  const r = await db.runAsync(
    "insert or ignore into categorias (id, user_id, nombre, tipo) values (?, ?, ?, ?)",
    nuevoId(),
    userId,
    nombre,
    tipo
  );
  return r.changes > 0;
}

/**
 * Borrado físico + lápida. Los movimientos guardan la categoría como texto,
 * así que el historial no se altera al eliminarla.
 */
export async function eliminarCategoria(id: string) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("delete from categorias where id = ?", id);
    await anotarLapida("categorias", id);
  });
}
