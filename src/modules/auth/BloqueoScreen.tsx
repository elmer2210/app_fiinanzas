import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import { Lock, ScanFace } from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";
import { BotonPrimario } from "../../components/BotonPrimario";

interface Props {
  autenticando: boolean;
  onDesbloquear: () => void;
}

type Biometria = "faceid" | "touchid" | "codigo";

/** Pantalla de bloqueo: nada financiero es visible hasta validar identidad. */
export function BloqueoScreen({ autenticando, onDesbloquear }: Props) {
  const { C } = useTheme();
  const [biometria, setBiometria] = useState<Biometria>("codigo");

  useEffect(() => {
    (async () => {
      try {
        const tipos =
          await LocalAuthentication.supportedAuthenticationTypesAsync();
        const enrolado = await LocalAuthentication.isEnrolledAsync();
        if (
          enrolado &&
          tipos.includes(
            LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
          )
        ) {
          setBiometria("faceid");
        } else if (
          enrolado &&
          tipos.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
        ) {
          setBiometria("touchid");
        }
      } catch {
        // se queda en "codigo"
      }
    })();
    // OJO: aquí NO se llama a onDesbloquear(). Esta pantalla se monta también
    // cuando la app se va a segundo plano, así que pedir Face ID al montar
    // abría el diálogo del sistema con el teléfono bloqueándose y encendía la
    // pantalla sola. Quien decide cuándo pedirlo es useBloqueoApp, que espera
    // a que la app vuelva a primer plano.
  }, []);

  const titulo =
    biometria === "faceid"
      ? "Iniciar con Face ID"
      : biometria === "touchid"
      ? "Iniciar con Touch ID"
      : "Desbloquear con código";

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: C.bg }}>
      <View className="flex-1 items-center justify-center px-8">
        <View
          className="w-16 h-16 rounded-2xl items-center justify-center mb-4"
          style={{ backgroundColor: C.blue }}
        >
          {biometria === "faceid" ? (
            <ScanFace size={30} color="#FFFFFF" />
          ) : (
            <Lock size={30} color="#FFFFFF" />
          )}
        </View>
        <Text className="text-2xl font-bold mb-1" style={{ color: C.text }}>
          Finanzas
        </Text>
        <Text
          className="text-sm text-center mb-8"
          style={{ color: C.textSecondary }}
        >
          {biometria === "codigo"
            ? "Valida tu identidad para ver tu información."
            : "Tu información está protegida. Valida tu identidad para entrar."}
        </Text>
        <BotonPrimario
          titulo={titulo}
          onPress={onDesbloquear}
          cargando={autenticando}
        />
      </View>
    </SafeAreaView>
  );
}
