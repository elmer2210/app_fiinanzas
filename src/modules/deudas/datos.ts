import { anotarLapida, getDb, nuevoId } from "../../lib/db";
import { Deuda } from "../../lib/modelos";

// Acceso a datos del módulo Deudas. El CHECK del esquema exige cuota > 0,
// plazo_total > 0 y 0 <= meses_restantes <= plazo_total; la UI valida antes.

export async function listarDeudas(userId: string): Promise<Deuda[]> {
  const db = await getDb();
  return db.getAllAsync<Deuda>(
    "select * from deudas where user_id = ? order by rowid",
    userId
  );
}

export async function crearDeuda(
  userId: string,
  d: Pick<Deuda, "nombre" | "cuota" | "plazo_total" | "meses_restantes">
) {
  const db = await getDb();
  await db.runAsync(
    `insert into deudas (id, user_id, nombre, cuota, plazo_total, meses_restantes)
     values (?, ?, ?, ?, ?, ?)`,
    nuevoId(),
    userId,
    d.nombre,
    d.cuota,
    d.plazo_total,
    d.meses_restantes
  );
}

export async function actualizarDeuda(
  id: string,
  d: Pick<Deuda, "nombre" | "cuota" | "plazo_total" | "meses_restantes">
) {
  const db = await getDb();
  await db.runAsync(
    "update deudas set nombre = ?, cuota = ?, plazo_total = ?, meses_restantes = ? where id = ?",
    d.nombre,
    d.cuota,
    d.plazo_total,
    d.meses_restantes,
    id
  );
}

/** Borrado físico + lápida para replicar el DELETE en el próximo respaldo. */
export async function eliminarDeuda(id: string) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("delete from deudas where id = ?", id);
    await anotarLapida("deudas", id);
  });
}
