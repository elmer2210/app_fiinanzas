// Paleta pastel oficial del proyecto (secciones 4.1 del plan y prototipo validado).
// NUNCA inventar colores nuevos: todo color visible debe salir de aquí.

export interface Palette {
  bg: string;
  card: string;
  text: string;
  textSecondary: string;
  separator: string;
  blue: string;
  green: string;
  red: string;
  orange: string;
  purple: string;
  teal: string;
}

export const LIGHT: Palette = {
  bg: "#F8F5FA",
  card: "#FFFFFF",
  text: "#4A4453",
  textSecondary: "#A79FB0",
  separator: "#EFE8F3",
  blue: "#8DB4E0",
  green: "#8FCBA3",
  red: "#E59BA3",
  orange: "#F0BE8B",
  purple: "#BCA3DE",
  teal: "#8FCDD4",
};

/**
 * Tinta legible SOBRE los colores pastel (botón principal, chip activo).
 * En claro el texto normal contrasta bien; en oscuro sería casi invisible,
 * así que se usa el fondo oscuro como tinta. Única fuente de esta regla.
 */
export function tintaSobrePastel(C: Palette, oscuro: boolean): string {
  return oscuro ? C.bg : C.text;
}

export const DARK: Palette = {
  bg: "#211D28",
  card: "#2D2735",
  text: "#F2EDF6",
  textSecondary: "#A79BB5",
  separator: "#3D3548",
  blue: "#A3C3E8",
  green: "#A6DAB6",
  red: "#EFAFB5",
  orange: "#F5CBA0",
  purple: "#CDB5E8",
  teal: "#A6DEE3",
};
