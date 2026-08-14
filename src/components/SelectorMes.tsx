import { Pressable, Text, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { desplazarMes, esMesActual, etiquetaMes } from "../lib/periodo";

interface Props {
  /** Clave "AAAA-MM" del mes visible. */
  mes: string;
  onCambiar: (mes: string) => void;
}

/**
 * Navegación entre meses: ‹ Agosto 2026 ›. No deja avanzar más allá del mes
 * en curso, porque no hay movimientos en el futuro.
 */
export function SelectorMes({ mes, onCambiar }: Props) {
  const { C } = useTheme();
  const enElActual = esMesActual(mes);

  return (
    <View
      className="flex-row items-center justify-between rounded-xl px-2 py-2 mb-4"
      style={{ backgroundColor: C.card }}
    >
      <Pressable
        onPress={() => onCambiar(desplazarMes(mes, -1))}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Mes anterior"
        style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 4 })}
      >
        <ChevronLeft size={20} color={C.blue} />
      </Pressable>

      <Text className="text-sm font-semibold" style={{ color: C.text }}>
        {etiquetaMes(mes)}
      </Text>

      <Pressable
        onPress={() => onCambiar(desplazarMes(mes, 1))}
        disabled={enElActual}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Mes siguiente"
        style={({ pressed }) => ({
          opacity: enElActual ? 0.3 : pressed ? 0.5 : 1,
          padding: 4,
        })}
      >
        <ChevronRight size={20} color={C.blue} />
      </Pressable>
    </View>
  );
}
