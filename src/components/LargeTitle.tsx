import { ReactNode } from "react";
import { Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  title: string;
  /** Acción opcional a la derecha (ej. ícono de Ajustes). */
  trailing?: ReactNode;
}

export function LargeTitle({ title, trailing }: Props) {
  const { C } = useTheme();
  return (
    <View className="flex-row items-center justify-between pt-1 pb-4">
      <Text className="text-3xl font-bold" style={{ color: C.text }}>
        {title}
      </Text>
      {trailing}
    </View>
  );
}
