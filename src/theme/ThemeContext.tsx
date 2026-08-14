import { createContext, useContext, useEffect, useState, ReactNode } from "react";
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

  return (
    <ThemeContext.Provider value={{ C: oscuro ? DARK : LIGHT, oscuro, setOscuro }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
