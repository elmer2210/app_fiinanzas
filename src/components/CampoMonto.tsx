import { Text, TextInput, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  label: string;
  moneda: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}

/** Campo de monto del prototipo: tarjeta con símbolo de moneda + entrada decimal. */
export function CampoMonto({
  label,
  moneda,
  value,
  onChangeText,
  placeholder = "0.00",
}: Props) {
  const { C } = useTheme();
  return (
    <View className="mb-4">
      <Text
        className="text-xs font-semibold uppercase mb-2"
        style={{ color: C.textSecondary, letterSpacing: 0.5 }}
      >
        {label}
      </Text>
      <View
        className="flex-row items-center rounded-xl px-4 py-3"
        style={{ backgroundColor: C.card }}
      >
        <Text className="mr-1 text-sm" style={{ color: C.textSecondary }}>
          {moneda}
        </Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={C.textSecondary}
          keyboardType="decimal-pad"
          className="flex-1 text-sm"
          style={{ color: C.text }}
        />
      </View>
    </View>
  );
}
