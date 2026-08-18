import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { PiggyBank } from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "./AuthContext";
import { CampoTexto } from "../../components/CampoTexto";
import { BotonPrimario } from "../../components/BotonPrimario";
import { nubeTieneDatosYLocalVacia, restaurarDesdeNube } from "../../lib/backup";
import { AuthStackParamList } from "../../navigation/tipos";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const { C } = useTheme();
  const { iniciarSesion } = useAuth();
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function entrar() {
    if (!email.trim() || !contrasena) {
      setError("Escribe tu correo y contraseña.");
      return;
    }
    setError(null);
    setCargando(true);
    const mensajeError = await iniciarSesion(email, contrasena);
    setCargando(false);
    if (mensajeError) {
      setError(mensajeError);
      return;
    }
    // Base local vacía y hay respaldo en la nube (ej. app reinstalada):
    // única situación donde la nube puede escribir sobre lo local, y
    // siempre con confirmación explícita.
    try {
      if (await nubeTieneDatosYLocalVacia()) {
        Alert.alert(
          "Respaldo encontrado",
          "Tu cuenta tiene un respaldo en la nube y este teléfono no tiene datos. ¿Quieres restaurarlo?\n\n" +
            "Si dices que ahora no, podrás hacerlo desde Ajustes → Restaurar respaldo, pero solo mientras no guardes nada en este teléfono.",
          [
            { text: "Ahora no", style: "cancel" },
            {
              text: "Restaurar",
              onPress: async () => {
                try {
                  await restaurarDesdeNube();
                  Alert.alert(
                    "Restauración completa",
                    "Tus datos ya están en este teléfono. El tema guardado se aplicará al volver a abrir la app."
                  );
                } catch {
                  Alert.alert(
                    "Error",
                    "No se pudo restaurar el respaldo. Mientras no guardes nada en este teléfono, puedes reintentarlo desde Ajustes → Restaurar respaldo."
                  );
                }
              },
            },
          ]
        );
      }
    } catch {
      // sin red o sin permisos: seguir sin ofrecer restauración
    }
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: C.bg }}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-6 py-8"
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center mb-8">
            <View
              className="w-16 h-16 rounded-2xl items-center justify-center mb-3"
              style={{ backgroundColor: C.green }}
            >
              <PiggyBank size={34} color="#FFFFFF" />
            </View>
            <Text className="text-3xl font-bold" style={{ color: C.text }}>
              Finanzas
            </Text>
            <Text className="text-sm mt-1" style={{ color: C.textSecondary }}>
              Tu dinero, claro y en orden.
            </Text>
          </View>

          <CampoTexto
            label="Correo"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="tu@correo.com"
          />
          <CampoTexto
            label="Contraseña"
            value={contrasena}
            onChangeText={setContrasena}
            secureTextEntry
            placeholder="••••••••"
          />

          {error && (
            <Text className="text-sm mb-3" style={{ color: C.red }}>
              {error}
            </Text>
          )}

          <BotonPrimario titulo="Entrar" onPress={entrar} cargando={cargando} />

          <Pressable
            className="py-4"
            onPress={() => navigation.navigate("Recuperar")}
          >
            <Text className="text-sm text-center" style={{ color: C.blue }}>
              ¿Olvidaste tu contraseña?
            </Text>
          </Pressable>

          <View
            className="flex-row justify-center items-center gap-1 border-t mt-2 pt-2"
            style={{ borderTopColor: C.separator }}
          >
            <Text className="text-sm" style={{ color: C.textSecondary }}>
              ¿Primera vez?
            </Text>
            <Pressable className="py-3" onPress={() => navigation.navigate("Registro")}>
              <Text className="text-sm font-semibold" style={{ color: C.blue }}>
                Crear cuenta
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
