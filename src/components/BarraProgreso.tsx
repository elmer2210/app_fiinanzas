import { useEffect, useState } from "react";
import { LayoutChangeEvent, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  /** Porcentaje 0-100; se acota internamente. */
  pct: number;
  color: string;
}

/** Alto de la barra del prototipo. Explícito en píxeles a propósito: */
const ALTO = 6;

/**
 * Barra fina de progreso del prototipo (6px, extremos redondeados, pista en
 * C.separator). Se usa en presupuesto, fondos y deudas.
 *
 * Geometría deliberadamente rígida: alto en píxeles (no clase) y relleno
 * animado en píxeles medidos con onLayout (no porcentajes). Con alto por clase
 * y relleno al "100%" la barra puede estirarse a toda la pantalla si la clase
 * no resuelve, y los anchos en texto ("50%") dentro del worklet no son fiables.
 */
export function BarraProgreso({ pct, color }: Props) {
  const { C } = useTheme();
  const objetivo = Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0;
  const [anchoTotal, setAnchoTotal] = useState(0);
  const ancho = useSharedValue(0);

  useEffect(() => {
    ancho.value = withTiming((objetivo / 100) * anchoTotal, { duration: 500 });
  }, [objetivo, anchoTotal, ancho]);

  const animado = useAnimatedStyle(() => ({ width: ancho.value }));

  function medir(e: LayoutChangeEvent) {
    setAnchoTotal(e.nativeEvent.layout.width);
  }

  return (
    <View
      onLayout={medir}
      className="rounded-full overflow-hidden"
      style={{ height: ALTO, backgroundColor: C.separator }}
    >
      <Animated.View
        style={[
          { height: ALTO, borderRadius: 999, backgroundColor: color },
          animado,
        ]}
      />
    </View>
  );
}
