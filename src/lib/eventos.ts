// Aviso mínimo para cuando la base local cambia por debajo de las pantallas
// (hoy: la restauración desde la nube). Las pantallas recargan solas al tomar
// foco, pero la que ya está montada necesita enterarse.

type Oyente = () => void;

const oyentes = new Set<Oyente>();

/** Suscribe un oyente y devuelve la función para darse de baja. */
export function alRecargarDatos(o: Oyente): () => void {
  oyentes.add(o);
  return () => {
    oyentes.delete(o);
  };
}

export function avisarDatosRecargados() {
  oyentes.forEach((o) => o());
}
