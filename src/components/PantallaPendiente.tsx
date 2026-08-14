import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../theme/ThemeContext";
import { LargeTitle } from "./LargeTitle";

interface Props {
  titulo: string;
  fase: string;
}

/** Marcador de posición para pestañas de fases aún no construidas. */
export function PantallaPendiente({ titulo, fase }: Props) {
  const { C } = useTheme();
  return (
    <SafeAreaView className="flex-1 px-4" style={{ backgroundColor: C.bg }} edges={["top"]}>
      <LargeTitle title={titulo} />
      <View className="flex-1 items-center justify-center pb-24">
        <Text className="text-sm text-center px-8" style={{ color: C.textSecondary }}>
          Este módulo se construye en la Fase {fase} del plan.
        </Text>
      </View>
    </SafeAreaView>
  );
}
