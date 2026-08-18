import { Pressable, Text } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import { tintaSobrePastel } from "../theme/colors";
import { usePresionado } from "./usePresionado";

interface Props {
  etiqueta: string;
  activo: boolean;
  onPress: () => void;
  /** Color de fondo cuando está activo (C.blue en categorías, C.purple en activos…). */
  colorActivo: string;
  /**
   * "borde": tarjeta con contorno, para listas largas de opciones (categorías
   * y fondos del formulario). "plano": sin contorno, para grupos cortos (moneda).
   */
  variante?: "borde" | "plano";
}

/** Píldora seleccionable del prototipo. */
export function Chip({
  etiqueta,
  activo,
  onPress,
  colorActivo,
  variante = "borde",
}: Props) {
  const { C, oscuro } = useTheme();
  const { presionado, propsPresion } = usePresionado();
  const conBorde = variante === "borde";
  const colorTexto = activo ? tintaSobrePastel(C, oscuro) : C.text;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      {...propsPresion}
      className="px-3 py-1.5 rounded-full"
      style={{
        backgroundColor: activo ? colorActivo : conBorde ? C.card : C.bg,
        borderWidth: conBorde ? 1 : 0,
        borderColor: activo ? colorActivo : C.separator,
        opacity: presionado ? 0.6 : 1,
      }}
    >
      <Text className="text-sm font-medium" style={{ color: colorTexto }}>
        {etiqueta}
      </Text>
    </Pressable>
  );
}
