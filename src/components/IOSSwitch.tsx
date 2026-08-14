import { Pressable, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  on: boolean;
  onToggle: () => void;
  /** Color de la pista encendida (ej. C.green para gasto fijo). */
  color?: string;
}

/** Interruptor estilo iOS del prototipo: pista de 44×24 y perilla blanca. */
export function IOSSwitch({ on, onToggle, color }: Props) {
  const { C } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={6}
      className="w-11 h-6 rounded-full"
      style={{ backgroundColor: on ? color ?? C.green : C.separator }}
    >
      <View
        className="w-5 h-5 rounded-full absolute"
        style={{
          backgroundColor: "#FFFFFF",
          top: 2,
          left: on ? 22 : 2,
          shadowColor: "#000000",
          shadowOpacity: 0.2,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
      />
    </Pressable>
  );
}
