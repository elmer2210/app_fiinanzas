import { useEffect } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  value: number;
  max: number;
  color: string;
  size?: number;
  stroke?: number;
}

const CirculoAnimado = Animated.createAnimatedComponent(Circle);

/**
 * Anillo de progreso estilo Apple Fitness del prototipo: pista en
 * C.separator y arco redondeado que parte desde arriba (rotación -90°).
 * El arco se anima al cambiar el valor, como el prototipo.
 */
export function ProgressRing({ value, max, color, size = 148, stroke = 14 }: Props) {
  const { C } = useTheme();
  const pct = Math.min(1, Math.max(0, max ? value / max : 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progreso = useSharedValue(pct);

  useEffect(() => {
    progreso.value = withTiming(pct, { duration: 600 });
  }, [pct, progreso]);

  const animado = useAnimatedProps(() => ({
    strokeDashoffset: c * (1 - progreso.value),
  }));

  return (
    // Tamaño y rotación en el estilo, no por clases: el anillo debe medir
    // exactamente `size` aunque NativeWind no resuelva alguna utilidad.
    <View
      style={{ width: size, height: size, transform: [{ rotate: "-90deg" }] }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={C.separator}
          strokeWidth={stroke}
          fill="none"
        />
        <CirculoAnimado
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={c}
          strokeLinecap="round"
          animatedProps={animado}
        />
      </Svg>
    </View>
  );
}
