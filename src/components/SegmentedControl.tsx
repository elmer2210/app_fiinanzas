import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Opcion<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: Opcion<T>[];
  value: T;
  onChange: (v: T) => void;
}

/**
 * Selector segmentado iOS del prototipo: pista sobre el fondo de pantalla,
 * segmento activo resaltado en tarjeta con sombra suave.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: Props<T>) {
  const { C } = useTheme();
  return (
    <View
      className="flex-row rounded-lg p-1 gap-1"
      style={{ backgroundColor: C.bg }}
    >
      {options.map((opt) => {
        const activa = value === opt.value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            className="flex-1 rounded-md py-1.5 items-center"
            style={
              activa
                ? {
                    backgroundColor: C.card,
                    shadowColor: "#000000",
                    shadowOpacity: 0.1,
                    shadowRadius: 3,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 2,
                  }
                : undefined
            }
          >
            <Text
              className="text-sm font-medium"
              style={{ color: activa ? C.text : C.textSecondary }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
