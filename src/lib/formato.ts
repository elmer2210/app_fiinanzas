// Formato de moneda del prototipo (fmt): símbolo configurable,
// miles con coma y siempre 2 decimales. Ej: $1,234.50 / -$8,121.00

export function fmt(n: number, moneda = "$"): string {
  // Se redondea ANTES de mirar el signo: un residuo de coma flotante como
  // -0.000001 no debe imprimirse "-$0.00" (y pintarse en rojo).
  const redondeado = Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
  const signo = redondeado < 0 ? "-" : "";
  const partes = Math.abs(redondeado).toFixed(2).split(".");
  partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${signo}${moneda}${partes.join(".")}`;
}
