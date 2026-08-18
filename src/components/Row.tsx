import { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import { usePresionado } from "./usePresionado";

interface Props {
  icon?: ReactNode;
  iconBg?: string;
  label: string;
  sub?: string;
  value?: string;
  valueColor?: string;
  trailing?: ReactNode;
  last?: boolean;
  onPress?: () => void;
}

/** Fila de lista agrupada iOS: ícono en cuadrado de color, etiqueta, valor. */
export function Row({
  icon,
  iconBg,
  label,
  sub,
  value,
  valueColor,
  trailing,
  last,
  onPress,
}: Props) {
  const { C } = useTheme();
  const { presionado, propsPresion } = usePresionado();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      {...propsPresion}
      className="flex-row items-center gap-3 px-4 py-3"
      style={{
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: C.separator,
        opacity: presionado ? 0.6 : 1,
      }}
    >
      {icon && (
        <View
          className="w-7 h-7 rounded-md items-center justify-center"
          style={{ backgroundColor: iconBg ?? C.textSecondary }}
        >
          {icon}
        </View>
      )}
      <View className="flex-1">
        <Text className="text-sm" style={{ color: C.text }} numberOfLines={1}>
          {label}
        </Text>
        {sub && (
          <Text className="text-xs" style={{ color: C.textSecondary }}>
            {sub}
          </Text>
        )}
      </View>
      {value !== undefined && (
        <Text
          className="text-sm font-medium"
          style={{ color: valueColor || C.textSecondary }}
        >
          {value}
        </Text>
      )}
      {trailing}
    </Pressable>
  );
}
