// Tipos de las filas de la base LOCAL (src/lib/db.ts), tal como salen de
// SQLite: fijo es 0/1, las fechas son TEXT ISO-8601 y los opcionales null.

export type TipoMovimiento = "ingreso" | "gasto" | "ahorro";
export type TipoActivo = "fondo" | "bien" | "inversion";

/** Rótulos en plural de cada tipo de activo (TIPO_ACTIVO_LABEL del prototipo). */
export const TIPO_ACTIVO_LABEL: Record<TipoActivo, string> = {
  fondo: "Fondos",
  bien: "Bienes",
  inversion: "Inversiones",
};

export interface Movimiento {
  id: string;
  user_id: string;
  tipo: TipoMovimiento;
  categoria: string;
  /** Nota libre del usuario (ej. "Chicles"); no participa en el presupuesto. */
  descripcion: string | null;
  monto: number;
  /** 0/1; solo gastos (null en ingresos y ahorros). */
  fijo: number | null;
  /** Solo ahorros; puede quedar null si el activo destino fue eliminado. */
  activo_id: string | null;
  fecha: string;
  created_at: string;
  deleted_at: string | null;
}

export interface Activo {
  id: string;
  user_id: string;
  tipo: TipoActivo;
  nombre: string;
  categoria: string | null;
  meta: number | null;
  valor_actual: number;
  monto_invertido: number | null;
  updated_at: string;
}

export interface Deuda {
  id: string;
  user_id: string;
  nombre: string;
  cuota: number;
  plazo_total: number;
  meses_restantes: number;
}

export interface Categoria {
  id: string;
  user_id: string;
  nombre: string;
  tipo: "ingreso" | "gasto";
}
