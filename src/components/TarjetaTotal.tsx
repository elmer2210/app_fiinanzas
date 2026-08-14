import { Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  etiqueta: string;
  valor: string;
  color: string;
  /** "base" en las tres tarjetas de Movimientos, "lg" cuando son solo dos. */
  tamano?: "base" | "lg";
}

/** Tarjeta compacta de total, en fila con sus hermanas (flex-1). */
export function TarjetaTotal({ etiqueta, valor, color, tamano = "base" }: Props) {
  const { C } = useTheme();
  return (
    <View className="flex-1 rounded-xl p-3" style={{ backgroundColor: C.card }}>
      <Text className="text-xs" style={{ color: C.textSecondary }}>
        {etiqueta}
      </Text>
      <Text
        className={`font-bold ${tamano === "lg" ? "text-lg" : "text-base"}`}
        style={{ color }}
      >
        {valor}
      </Text>
    </View>
  );
}
