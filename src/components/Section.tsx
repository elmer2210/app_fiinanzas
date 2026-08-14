import { ReactNode } from "react";
import { Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  title?: string;
  children: ReactNode;
}

/** Lista agrupada estilo iOS: rótulo en mayúsculas + tarjeta redondeada. */
export function Section({ title, children }: Props) {
  const { C } = useTheme();
  return (
    <View className="mb-6">
      {title && (
        <Text
          className="text-xs font-semibold uppercase px-4 mb-2"
          style={{ color: C.textSecondary, letterSpacing: 0.5 }}
        >
          {title}
        </Text>
      )}
      <View className="rounded-xl overflow-hidden" style={{ backgroundColor: C.card }}>
        {children}
      </View>
    </View>
  );
}
