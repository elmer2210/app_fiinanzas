import { ahoraISO, anotarLapida, getDb, nuevoId } from "../../lib/db";
// (ahoraISO y nuevoId también se usan para el movimiento de ahorro del aporte)
import { TipoActivo } from "../../lib/modelos";

// Acceso a datos del módulo Patrimonio. Los CHECK del esquema exigen:
// meta solo en fondos, monto_invertido solo en inversiones y categoria
// solo en bienes/inversiones — los helpers normalizan a null lo que no aplica.

export interface DatosActivo {
  tipo: TipoActivo;
  nombre: string;
  categoria: string | null;
  meta: number | null;
  valorActual: number;
  montoInvertido: number | null;
}

export async function crearActivo(userId: string, a: DatosActivo) {
  const db = await getDb();
  await db.runAsync(
    `insert into activos (id, user_id, tipo, nombre, categoria, meta, valor_actual, monto_invertido, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    nuevoId(),
    userId,
    a.tipo,
    a.nombre,
    a.tipo === "fondo" ? null : a.categoria,
    a.tipo === "fondo" ? a.meta : null,
    a.valorActual,
    a.tipo === "inversion" ? a.montoInvertido : null,
    ahoraISO()
  );
}

/**
 * Edición de un fondo: nombre, meta y aporte opcional. El aporte NO es un
 * ajuste silencioso del saldo: genera su movimiento de ahorro, igual que si
 * se registrara desde Movimientos, para que cuente en la barra de Ahorro,
 * aparezca en el historial y se pueda deshacer.
 */
export async function actualizarFondo(
  userId: string,
  id: string,
  nombre: string,
  meta: number,
  aporte: number
) {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async () => {
    await db.runAsync(
      "update activos set nombre = ?, meta = ? where id = ?",
      nombre,
      meta,
      id
    );
    if (aporte > 0) {
      const ahora = ahoraISO();
      await db.runAsync(
        `insert into movimientos (id, user_id, tipo, categoria, descripcion, monto, activo_id, fecha, created_at)
         values (?, ?, 'ahorro', ?, ?, ?, ?, ?, ?)`,
        nuevoId(),
        userId,
        nombre,
        // Deja claro en el historial de dónde salió este ahorro.
        "Aporte desde Patrimonio",
        aporte,
        id,
        ahora,
        ahora
      );
      await db.runAsync(
        "update activos set valor_actual = valor_actual + ? where id = ?",
        aporte,
        id
      );
    }
  });
}

/** Edición de un bien o inversión: el valor actual se escribe directo. */
export async function actualizarBienOInversion(
  id: string,
  nombre: string,
  categoria: string | null,
  valorActual: number,
  montoInvertido: number | null
) {
  const db = await getDb();
  await db.runAsync(
    "update activos set nombre = ?, categoria = ?, valor_actual = ?, monto_invertido = ? where id = ?",
    nombre,
    categoria,
    valorActual,
    montoInvertido,
    id
  );
}

/**
 * Borrado físico + lápida para replicarlo en la nube. Los movimientos de
 * ahorro que apuntaban aquí quedan con activo_id null (FK ON DELETE SET NULL)
 * y la UI los sigue mostrando por el nombre guardado en su categoría.
 */
export async function eliminarActivo(id: string) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("delete from activos where id = ?", id);
    await anotarLapida("activos", id);
  });
}
