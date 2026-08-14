import "react-native-url-polyfill/auto";
import { AppState } from "react-native";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

// Supabase cumple DOS roles únicamente: identidad (Auth) y respaldo en la nube.
// Los datos en vivo de la app viven en SQLite local (src/lib/db.ts).
// La anon key es pública por diseño: la seguridad del respaldo es RLS.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// Sesión cifrada en el Keychain vía expo-secure-store (sección 8 del plan).
// La sesión de Supabase (~3-4 KB) supera el límite de 2048 bytes por clave de
// SecureStore, así que se trocea: la clave principal guarda "__trozos__:N" y
// cada fragmento vive en `${key}.N`. Al leer se reúnen en orden.
const LIMITE_TROZO = 2000;
const MARCA_TROZOS = "__trozos__:";

function trocear(valor: string): string[] {
  const trozos: string[] = [];
  let i = 0;
  while (i < valor.length) {
    let fin = Math.min(i + LIMITE_TROZO, valor.length);
    // No partir un par sustituto UTF-16 (emoji, etc.) entre dos trozos.
    const codigo = valor.charCodeAt(fin - 1);
    if (fin < valor.length && codigo >= 0xd800 && codigo <= 0xdbff) fin -= 1;
    trozos.push(valor.slice(i, fin));
    i = fin;
  }
  return trozos;
}

async function borrarTrozos(key: string, desde: number, hasta: number) {
  for (let i = desde; i < hasta; i++) {
    await SecureStore.deleteItemAsync(`${key}.${i}`);
  }
}

function contarTrozos(marca: string | null): number {
  if (marca == null || !marca.startsWith(MARCA_TROZOS)) return 0;
  const n = parseInt(marca.slice(MARCA_TROZOS.length), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const secureStoreAdapter = {
  async getItem(key: string): Promise<string | null> {
    const marca = await SecureStore.getItemAsync(key);
    if (marca == null) return null;
    const n = contarTrozos(marca);
    if (n === 0) return marca; // valor entero (formato antiguo o corto)
    const partes: string[] = [];
    for (let i = 0; i < n; i++) {
      const parte = await SecureStore.getItemAsync(`${key}.${i}`);
      if (parte == null) return null; // sesión incompleta = sin sesión
      partes.push(parte);
    }
    return partes.join("");
  },

  async setItem(key: string, value: string): Promise<void> {
    const previos = contarTrozos(await SecureStore.getItemAsync(key));
    if (value.length <= LIMITE_TROZO) {
      await SecureStore.setItemAsync(key, value);
      await borrarTrozos(key, 0, previos);
      return;
    }
    const trozos = trocear(value);
    for (let i = 0; i < trozos.length; i++) {
      await SecureStore.setItemAsync(`${key}.${i}`, trozos[i]);
    }
    await SecureStore.setItemAsync(key, `${MARCA_TROZOS}${trozos.length}`);
    await borrarTrozos(key, trozos.length, previos);
  },

  async removeItem(key: string): Promise<void> {
    const previos = contarTrozos(await SecureStore.getItemAsync(key));
    await SecureStore.deleteItemAsync(key);
    await borrarTrozos(key, 0, previos);
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Refrescar el token solo mientras la app está en primer plano (patrón oficial).
// Si no hay red, el refresco falla en silencio: la app NUNCA depende de esto.
AppState.addEventListener("change", (estado) => {
  if (estado === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
