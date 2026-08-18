import { useState } from "react";

/**
 * Realimentación de pulsación para Pressable SIN pasar `style` como función.
 *
 * NativeWind (react-native-css-interop) DESCARTA el prop `style` cuando es una
 * función y el elemento lleva además `className`. Al fusionar hace:
 *
 *   const target = parent.style;                  // la función
 *   else if (typeof target === "object" && ...)   // una función NO es "object"
 *   else if (value && typeof value === "object")  // los estilos del className
 *     parent.style = Object.assign({}, value);    // la función se pierde
 *
 * (react-native-css-interop/dist/shared.js). El síntoma es silencioso y solo
 * se nota por el color: botones sin fondo, chips sin relleno al seleccionarse
 * y filas sin separador. Pasando `style` como OBJETO sí se fusiona bien
 * (className y estilo en línea no comparten propiedades en este proyecto).
 *
 * Uso:
 *   const { presionado, propsPresion } = usePresionado();
 *   <Pressable {...propsPresion} className="..." style={{ opacity: presionado ? 0.6 : 1 }} />
 */
export function usePresionado() {
  const [presionado, setPresionado] = useState(false);
  return {
    presionado,
    propsPresion: {
      onPressIn: () => setPresionado(true),
      onPressOut: () => setPresionado(false),
    },
  };
}
