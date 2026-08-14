// Mes calendario como período de trabajo de la app (Inicio, Movimientos y
// Análisis). La clave es "AAAA-MM" y SIEMPRE se calcula en la hora LOCAL del
// teléfono: las fechas se guardan en UTC, así que cortar el texto ISO metería
// los movimientos de la tarde del último día en el mes siguiente.

const MESES_LARGOS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const MESES_CORTOS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

/** "2026-08" de una fecha, en hora local. */
export function claveMes(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "2026-08" de una fecha ISO guardada en la base (UTC → local). */
export function claveMesDeISO(iso: string): string {
  return claveMes(new Date(iso));
}

export function mesActual(): string {
  return claveMes(new Date());
}

export function esMesActual(clave: string): boolean {
  return clave === mesActual();
}

/** Mes vecino: desplazarMes("2026-01", -1) → "2025-12". */
export function desplazarMes(clave: string, delta: number): string {
  const anio = Number(clave.slice(0, 4));
  const mes = Number(clave.slice(5, 7));
  return claveMes(new Date(anio, mes - 1 + delta, 1));
}

/** "Agosto 2026" */
export function etiquetaMes(clave: string): string {
  const mes = Number(clave.slice(5, 7));
  return `${MESES_LARGOS[mes - 1] ?? clave} ${clave.slice(0, 4)}`;
}

/** "Ago" — para ejes y listas compactas. */
export function etiquetaMesCorta(clave: string): string {
  return MESES_CORTOS[Number(clave.slice(5, 7)) - 1] ?? clave;
}

/** "Ago 26" — cuando el año importa (ventanas que cruzan años). */
export function etiquetaMesCortaConAnio(clave: string): string {
  return `${etiquetaMesCorta(clave)} ${clave.slice(2, 4)}`;
}
