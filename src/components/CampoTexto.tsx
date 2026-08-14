import { Text, TextInput, TextInputProps, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props extends TextInputProps {
  label?: string;
}

/** Campo de texto sobre tarjeta redondeada, estilo formularios del prototipo. */
export function CampoTexto({ label, ...inputProps }: Props) {
  const { C } = useTheme();
  return (
    <View className="mb-4">
      {label && (
        <Text
          className="text-xs font-semibold uppercase mb-2"
          style={{ color: C.textSecondary, letterSpacing: 0.5 }}
        >
          {label}
        </Text>
      )}
      <TextInput
        className="w-full rounded-xl px-4 py-3 text-sm"
        style={{ backgroundColor: C.card, color: C.text }}
        placeholderTextColor={C.textSecondary}
        {...inputProps}
      />
    </View>
  );
}
