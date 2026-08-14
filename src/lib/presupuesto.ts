// Reglas de negocio del presupuesto automático (sección 7.5 del plan).
// Un ingreso se clasifica por su categoría: "Sueldo" → regla sueldo
// (Necesidades/Ahorro/Gustos); cualquier otra → regla extra (Ahorro/Gustos).

export type ReglaIngreso = "sueldo" | "extra";

export interface PresupuestoSueldo {
  necesidades: number;
  ahorro: number;
  gustos: number;
}

export interface PresupuestoExtra {
  ahorro: number;
  gustos: number;
}

export const PRESUPUESTO_SUELDO_DEFAULT: PresupuestoSueldo = {
  necesidades: 50,
  ahorro: 35,
  gustos: 15,
};

export const PRESUPUESTO_EXTRA_DEFAULT: PresupuestoExtra = {
  ahorro: 80,
  gustos: 20,
};

export function tipoIngreso(categoria: string): ReglaIngreso {
  return categoria === "Sueldo" ? "sueldo" : "extra";
}

/**
 * Presupuesto sugerido del período (regla 4 de la sección 7.5):
 * necesidades solo de sueldos; ahorro y gustos suman sueldos + extras.
 */
export function presupuestoSugerido(
  sueldos: number,
  extras: number,
  ps: PresupuestoSueldo,
  pe: PresupuestoExtra
): { necesidades: number; ahorro: number; gustos: number } {
  return {
    necesidades: (sueldos * ps.necesidades) / 100,
    ahorro: (sueldos * ps.ahorro) / 100 + (extras * pe.ahorro) / 100,
    gustos: (sueldos * ps.gustos) / 100 + (extras * pe.gustos) / 100,
  };
}

/** Desglose sugerido de un ingreso según su regla, para mostrar en vivo. */
export function desgloseIngreso(
  monto: number,
  categoria: string,
  sueldo: PresupuestoSueldo,
  extra: PresupuestoExtra
): { etiqueta: string; valor: number }[] {
  if (tipoIngreso(categoria) === "sueldo") {
    return [
      { etiqueta: "Necesidades", valor: (monto * sueldo.necesidades) / 100 },
      { etiqueta: "Ahorro", valor: (monto * sueldo.ahorro) / 100 },
      { etiqueta: "Gustos", valor: (monto * sueldo.gustos) / 100 },
    ];
  }
  return [
    { etiqueta: "Ahorro", valor: (monto * extra.ahorro) / 100 },
    { etiqueta: "Gustos", valor: (monto * extra.gustos) / 100 },
  ];
}
