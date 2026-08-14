import { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "../theme/ThemeContext";
import { useAuth } from "../modules/auth/AuthContext";
import { useBloqueoApp } from "../modules/auth/useBloqueoApp";
import { BloqueoScreen } from "../modules/auth/BloqueoScreen";
import { LoginScreen } from "../modules/auth/LoginScreen";
import { RegistroScreen } from "../modules/auth/RegistroScreen";
import { RecuperarScreen } from "../modules/auth/RecuperarScreen";
import { MainTabs } from "./MainTabs";
import { respaldoAlAbrir } from "../lib/backup";
import { AuthStackParamList } from "./tipos";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

export function RootNavigator() {
  const { C, oscuro } = useTheme();
  const { usuario, cargando } = useAuth();
  const { bloqueada, autenticando, desbloquear } = useBloqueoApp();
  const respaldoDisparado = useRef(false);

  // Respaldo automático al abrir: en segundo plano, una vez por apertura,
  // recién después de pasar Face ID y solo si hay un usuario local.
  useEffect(() => {
    if (!bloqueada && usuario && !respaldoDisparado.current) {
      respaldoDisparado.current = true;
      respaldoAlAbrir();
    }
  }, [bloqueada, usuario]);

  if (cargando) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: C.bg }}>
        <ActivityIndicator color={C.blue} />
      </View>
    );
  }

  // Face ID: primera puerta SIEMPRE, antes de cualquier contenido,
  // con o sin internet, haya o no sesión.
  if (bloqueada) {
    return <BloqueoScreen autenticando={autenticando} onDesbloquear={desbloquear} />;
  }

  const temaBase = oscuro ? DarkTheme : DefaultTheme;
  const temaNavegacion = {
    ...temaBase,
    dark: oscuro,
    colors: {
      ...temaBase.colors,
      primary: C.blue,
      background: C.bg,
      card: C.card,
      text: C.text,
      border: C.separator,
      notification: C.red,
    },
  };

  return (
    <NavigationContainer theme={temaNavegacion}>
      {usuario ? (
        <MainTabs />
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Registro" component={RegistroScreen} />
          <AuthStack.Screen name="Recuperar" component={RecuperarScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
