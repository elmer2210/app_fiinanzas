// Traducción de errores técnicos a algo que Elmer pueda leer. El texto crudo
// del SDK (en inglés, con nombres de restricciones de PostgreSQL) nunca debe
// llegar a un Alert.

function texto(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Errores al escribir en la base local (formularios). */
export function mensajeGuardado(e: unknown): string {
  const t = texto(e);
  if (/check constraint|CHECK/i.test(t)) {
    return "Algún dato no cumple las reglas de la app (por ejemplo un monto en cero o negativo). Revísalo e inténtalo de nuevo.";
  }
  if (/UNIQUE|duplicate/i.test(t)) return "Ya existe un registro igual.";
  if (/locked|busy/i.test(t)) {
    return "La base de datos está ocupada. Inténtalo de nuevo en un momento.";
  }
  return "No se pudo guardar en el teléfono. Inténtalo de nuevo.";
}

/** Errores del respaldo a la nube. */
export function mensajeRespaldo(detalle?: string): string {
  const t = detalle ?? "";
  if (/duplicate key|unique constraint/i.test(t)) {
    return "La nube ya tiene datos que chocan con los de este teléfono. Vuelve a intentarlo; si sigue fallando, restaura el respaldo en una instalación limpia.";
  }
  if (/row-level security|permission|JWT|401|403/i.test(t)) {
    return "Tu sesión con la nube caducó. Cierra sesión y vuelve a entrar (necesitas internet una vez).";
  }
  if (/network|fetch|timeout/i.test(t)) {
    return "Se perdió la conexión durante el respaldo. Se reintentará cuando haya internet.";
  }
  return "No se pudo completar el respaldo. Tus datos siguen guardados en el teléfono.";
}
