import { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import { tintaSobrePastel } from "../theme/colors";
import { usePresionado } from "./usePresionado";

interface Props {
  titulo: string;
  onPress: () => void;
  cargando?: boolean;
  deshabilitado?: boolean;
  /** Ícono opcional antes del texto (ej. Plus en "Nuevo movimiento"). */
  icono?: ReactNode;
}

/** Botón principal azul pastel, como "Nuevo movimiento" del prototipo. */
export function BotonPrimario({
  titulo,
  onPress,
  cargando,
  deshabilitado,
  icono,
}: Props) {
  const { C, oscuro } = useTheme();
  const { presionado, propsPresion } = usePresionado();
  const inactivo = cargando || deshabilitado;
  const colorTexto = tintaSobrePastel(C, oscuro);
  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      {...propsPresion}
      className="w-full rounded-xl py-3 flex-row items-center justify-center gap-2"
      style={{
        backgroundColor: C.blue,
        opacity: inactivo ? 0.5 : presionado ? 0.8 : 1,
      }}
    >
      {cargando ? <ActivityIndicator size="small" color={colorTexto} /> : icono}
      <Text className="text-base font-semibold" style={{ color: colorTexto }}>
        {titulo}
      </Text>
    </Pressable>
  );
}
