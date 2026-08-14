import { Deuda, Movimiento } from "../../lib/modelos";
import { claveMes, claveMesDeISO, etiquetaMesCorta } from "../../lib/periodo";

// Agregaciones del módulo Análisis. Son funciones puras sobre los datos ya
// cargados de SQLite: el prototipo usaba una proyección inventada (PROJECTION),
// aquí todo sale de los movimientos y deudas reales del usuario.

// Nota: type y no interface — CartesianChart exige Record<string, unknown>,
// y solo los alias de tipo aportan el índice de string implícito.
export type MesFlujo = {
  /** Posición en el gráfico (eje X numérico). */
  indice: number;
  /** "2026-08" */
  clave: string;
  /** "Ago" */
  etiqueta: string;
  ingresos: number;
  gastos: number;
  ahorros: number;
  /** Ahorro acumulado desde el primer movimiento hasta este mes. */
  acumulado: number;
};


/**
 * Agrupa los movimientos por mes calendario y devuelve los últimos `maxMeses`
 * con actividad. El acumulado se calcula sobre TODO el historial, aunque la
 * ventana visible sea más corta.
 */
export function agruparPorMes(movs: Movimiento[], maxMeses = 6): MesFlujo[] {
  const mapa = new Map<
    string,
    { ingresos: number; gastos: number; ahorros: number }
  >();

  for (const m of movs) {
    // Mes en hora local: las fechas se guardan en UTC y cortar el texto ISO
    // mandaría los movimientos de la tarde del día 31 al mes siguiente.
    const clave = claveMesDeISO(m.fecha);
    const acc = mapa.get(clave) ?? { ingresos: 0, gastos: 0, ahorros: 0 };
    if (m.tipo === "ingreso") acc.ingresos += m.monto;
    else if (m.tipo === "gasto") acc.gastos += m.monto;
    else acc.ahorros += m.monto;
    mapa.set(clave, acc);
  }

  let acumulado = 0;
  const todos = [...mapa.keys()]
    .sort()
    .map((clave) => {
      const v = mapa.get(clave)!;
      acumulado += v.ahorros;
      return {
        clave,
        etiqueta: etiquetaMesCorta(clave),
        ingresos: v.ingresos,
        gastos: v.gastos,
        ahorros: v.ahorros,
        acumulado,
      };
    });

  return todos.slice(-maxMeses).map((m, i) => ({ ...m, indice: i }));
}

/** Ritmo de ahorro: promedio mensual de los meses con actividad. */
export function ahorroMensualPromedio(meses: MesFlujo[]): number {
  if (meses.length === 0) return 0;
  return meses.reduce((s, m) => s + m.ahorros, 0) / meses.length;
}

export type PuntoProyeccion = {
  indice: number;
  etiqueta: string;
  activos: number;
  pasivos: number;
  neto: number;
};

/**
 * Proyección del patrimonio: los activos crecen al ritmo de ahorro actual y
 * los pasivos bajan una cuota por mes en cada deuda (saldo simplificado, sin
 * interés — ver regla de negocio de deudas). El primer punto es hoy.
 */
export function proyectarPatrimonio(
  totalActivos: number,
  deudas: Deuda[],
  ahorroMensual: number,
  meses = 6,
  desde = new Date()
): PuntoProyeccion[] {
  const puntos: PuntoProyeccion[] = [];
  for (let i = 0; i < meses; i++) {
    const activos = totalActivos + ahorroMensual * i;
    const pasivos = deudas.reduce(
      (s, d) => s + d.cuota * Math.max(0, d.meses_restantes - i),
      0
    );
    puntos.push({
      indice: i,
      etiqueta: etiquetaMesCorta(
        claveMes(new Date(desde.getFullYear(), desde.getMonth() + i, 1))
      ),
      activos,
      pasivos,
      neto: activos - pasivos,
    });
  }
  return puntos;
}
