import "./global.css";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, useTheme } from "./src/theme/ThemeContext";
import { AuthProvider } from "./src/modules/auth/AuthContext";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { getDb } from "./src/lib/db";

function Arranque() {
  const { C, oscuro } = useTheme();
  const [dbLista, setDbLista] = useState(false);
  const [errorDb, setErrorDb] = useState<string | null>(null);

  // La base local es la fuente de verdad: se abre y migra antes que todo.
  useEffect(() => {
    getDb()
      .then(() => setDbLista(true))
      .catch((e) => setErrorDb(e instanceof Error ? e.message : String(e)));
  }, []);

  if (errorDb) {
    return (
      <View
        className="flex-1 items-center justify-center px-8"
        style={{ backgroundColor: C.bg }}
      >
        <Text className="text-base font-semibold mb-2" style={{ color: C.text }}>
          No se pudo abrir la base de datos
        </Text>
        <Text className="text-sm text-center" style={{ color: C.textSecondary }}>
          {errorDb}
        </Text>
      </View>
    );
  }

  if (!dbLista) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: C.bg }}
      >
        <ActivityIndicator color={C.blue} />
      </View>
    );
  }

  return (
    <AuthProvider>
      <StatusBar style={oscuro ? "light" : "dark"} />
      <RootNavigator />
    </AuthProvider>
  );
}

export default function App() {
  // GestureHandlerRootView es obligatorio para los gestos (deslizar para
  // eliminar en Movimientos); debe envolver TODA la app.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Arranque />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
