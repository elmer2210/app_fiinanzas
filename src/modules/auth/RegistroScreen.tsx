import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTheme } from "../../theme/ThemeContext";
import { LargeTitle } from "../../components/LargeTitle";
import { useAuth } from "./AuthContext";
import { CampoTexto } from "../../components/CampoTexto";
import { BotonPrimario } from "../../components/BotonPrimario";
import { AuthStackParamList } from "../../navigation/tipos";

type Props = NativeStackScreenProps<AuthStackParamList, "Registro">;

export function RegistroScreen({ navigation }: Props) {
  const { C } = useTheme();
  const { registrarse } = useAuth();
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function crearCuenta() {
    if (!email.trim() || !contrasena) {
      setError("Escribe tu correo y una contraseña.");
      return;
    }
    if (contrasena.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (contrasena !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setError(null);
    setCargando(true);
    const resultado = await registrarse(email, contrasena);
    setCargando(false);
    if (resultado.error) {
      setError(resultado.error);
      return;
    }
    if (resultado.requiereConfirmacion) {
      Alert.alert(
        "Revisa tu correo",
        "Te enviamos un enlace para confirmar la cuenta. Después vuelve aquí e inicia sesión.",
        [{ text: "Entendido", onPress: () => navigation.navigate("Login") }]
      );
    }
    // Si no requiere confirmación, la sesión ya quedó activa y el
    // RootNavigator cambia solo a las pestañas.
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
          <LargeTitle title="Crear cuenta" />
          <Text className="text-sm mb-8 -mt-2" style={{ color: C.textSecondary }}>
            Solo necesitas internet esta primera vez. Después, la app funciona
            sin conexión y tus datos se respaldan solos cuando haya red.
          </Text>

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
            placeholder="Mínimo 6 caracteres"
          />
          <CampoTexto
            label="Repite la contraseña"
            value={confirmacion}
            onChangeText={setConfirmacion}
            secureTextEntry
            placeholder="••••••••"
          />

          {error && (
            <Text className="text-sm mb-3" style={{ color: C.red }}>
              {error}
            </Text>
          )}

          <BotonPrimario
            titulo="Crear cuenta"
            onPress={crearCuenta}
            cargando={cargando}
          />

          <Pressable className="py-4" onPress={() => navigation.goBack()}>
            <Text className="text-sm text-center" style={{ color: C.blue }}>
              Ya tengo cuenta
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
