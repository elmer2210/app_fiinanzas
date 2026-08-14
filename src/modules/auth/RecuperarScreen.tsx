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
import { supabase } from "../../lib/supabase";
import { CampoTexto } from "../../components/CampoTexto";
import { BotonPrimario } from "../../components/BotonPrimario";
import { AuthStackParamList } from "../../navigation/tipos";

type Props = NativeStackScreenProps<AuthStackParamList, "Recuperar">;

// Recuperación en dos pasos SIN salir de la app (sin deep links):
// 1) se envía el correo de recuperación; 2) el usuario escribe aquí el
// código de 6 dígitos del correo + su nueva contraseña.
// Requiere que la plantilla "Reset password" de Supabase incluya {{ .Token }}.
export function RecuperarScreen({ navigation }: Props) {
  const { C } = useTheme();
  const [paso, setPaso] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function enviarCorreo() {
    if (!email.trim()) {
      setError("Escribe tu correo.");
      return;
    }
    setError(null);
    setCargando(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim());
    setCargando(false);
    if (err) {
      setError(err.message);
      return;
    }
    setPaso(2);
  }

  async function cambiarContrasena() {
    if (codigo.trim().length < 6 || !contrasena) {
      setError("Escribe el código del correo y tu nueva contraseña.");
      return;
    }
    if (contrasena.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setError(null);
    setCargando(true);
    const { error: errOtp } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: codigo.trim(),
      type: "recovery",
    });
    if (errOtp) {
      setCargando(false);
      setError("Código inválido o vencido. Vuelve a enviar el correo.");
      return;
    }
    const { error: errPass } = await supabase.auth.updateUser({
      password: contrasena,
    });
    setCargando(false);
    if (errPass) {
      setError(errPass.message);
      return;
    }
    Alert.alert("Listo", "Tu contraseña fue cambiada. Inicia sesión con ella.", [
      { text: "OK", onPress: () => navigation.navigate("Login") },
    ]);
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
          <LargeTitle title="Recuperar contraseña" />
          <Text className="text-sm mb-8 -mt-2" style={{ color: C.textSecondary }}>
            {paso === 1
              ? "Te enviaremos un correo con un código de recuperación."
              : `Escribe el código que llegó a ${email.trim()} y tu nueva contraseña.`}
          </Text>

          {paso === 1 ? (
            <CampoTexto
              label="Correo"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="tu@correo.com"
            />
          ) : (
            <>
              <CampoTexto
                label="Código del correo"
                value={codigo}
                onChangeText={setCodigo}
                keyboardType="number-pad"
                placeholder="123456"
              />
              <CampoTexto
                label="Nueva contraseña"
                value={contrasena}
                onChangeText={setContrasena}
                secureTextEntry
                placeholder="Mínimo 6 caracteres"
              />
            </>
          )}

          {error && (
            <Text className="text-sm mb-3" style={{ color: C.red }}>
              {error}
            </Text>
          )}

          <BotonPrimario
            titulo={paso === 1 ? "Enviar correo" : "Cambiar contraseña"}
            onPress={paso === 1 ? enviarCorreo : cambiarContrasena}
            cargando={cargando}
          />

          {paso === 2 && (
            <Pressable className="py-4" onPress={() => setPaso(1)}>
              <Text className="text-sm text-center" style={{ color: C.blue }}>
                Volver a enviar el correo
              </Text>
            </Pressable>
          )}

          <Pressable className="py-4" onPress={() => navigation.goBack()}>
            <Text className="text-sm text-center" style={{ color: C.blue }}>
              Volver
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
