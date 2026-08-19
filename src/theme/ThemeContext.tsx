import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Appearance } from "react-native";
import { LIGHT, DARK, Palette } from "./colors";
import { getDb } from "../lib/db";

interface ValorTema {
  /** Paleta activa — mismo rol que la "C" del prototipo. */
  C: Palette;
  oscuro: boolean;
  setOscuro: (v: boolean) => void;
}

const ThemeContext = createContext<ValorTema>({
  C: LIGHT,
  oscuro: false,
  setOscuro: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [oscuro, setOscuro] = useState(false);

  // Carga el tema guardado en el perfil local (si existe). Al cambiarlo,
  // AjustesSheet llama a setOscuro y persiste en perfil_configuracion.tema
  // (este proveedor envuelve a AuthProvider, así que no conoce al usuario).
  useEffect(() => {
    (async () => {
      try {
        const db = await getDb();
        const fila = await db.getFirstAsync<{ tema: string }>(
          "select tema from perfil_configuracion limit 1"
        );
        if (fila?.tema === "oscuro") setOscuro(true);
      } catch {
        // sin perfil aún: tema claro por defecto
      }
    })();
  }, []);

  // Arrastra la UI NATIVA (Alert de confirmación al eliminar, teclado, hojas de
  // acción) al tema que eligió el usuario en Ajustes. Sin esto se quedaría en
  // claro sobre la app en oscuro, porque esos componentes los pinta iOS y no
  // pasan por la paleta. Exige `userInterfaceStyle: "automatic"` en app.json:
  // con "light" el sistema ignora la orden.
  useEffect(() => {
    Appearance.setColorScheme(oscuro ? "dark" : "light");
  }, [oscuro]);

  return (
    <ThemeContext.Provider value={{ C: oscuro ? DARK : LIGHT, oscuro, setOscuro }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
