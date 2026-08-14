import { Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  /** Rótulo en mayúsculas (ej. "Patrimonio neto hoy"). */
  etiqueta: string;
  valor: string;
  color: string;
}

/**
 * Tarjeta destacada del prototipo: rótulo pequeño en mayúsculas y monto
 * grande centrado. Encabeza Patrimonio, Deudas y la vista de patrimonio
 * en Análisis.
 */
export function TarjetaHero({ etiqueta, valor, color }: Props) {
  const { C } = useTheme();
  return (
    <View className="rounded-xl p-4 mb-4 items-center" style={{ backgroundColor: C.card }}>
      <Text
        className="text-xs uppercase font-semibold"
        style={{ color: C.textSecondary, letterSpacing: 0.5 }}
      >
        {etiqueta}
      </Text>
      <Text className="text-3xl font-bold mt-1" style={{ color }}>
        {valor}
      </Text>
    </View>
  );
}
