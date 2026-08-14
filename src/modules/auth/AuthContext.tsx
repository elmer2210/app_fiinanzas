import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { supabase } from "../../lib/supabase";
import {
  getDb,
  getConfigLocal,
  setConfigLocal,
  borrarConfigLocal,
} from "../../lib/db";

// La "sesión" que gobierna la entrada a la app es LOCAL (config_local):
// se crea al iniciar sesión con Supabase UNA vez (requiere internet) y desde
// entonces la app entra siempre, con o sin red — la puerta es Face ID.
// El token de Supabase (SecureStore) solo importa para el respaldo.

export interface Usuario {
  id: string;
  email: string;
}

interface ValorAuth {
  usuario: Usuario | null;
  cargando: boolean;
  iniciarSesion: (email: string, contrasena: string) => Promise<string | null>;
  registrarse: (
    email: string,
    contrasena: string
  ) => Promise<{ error?: string; requiereConfirmacion?: boolean }>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<ValorAuth>({
  usuario: null,
  cargando: true,
  iniciarSesion: async () => null,
  registrarse: async () => ({}),
  cerrarSesion: async () => {},
});

function traducirErrorAuth(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes("invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (m.includes("already registered")) return "Ese correo ya tiene una cuenta.";
  if (m.includes("password should be")) return "La contraseña debe tener al menos 6 caracteres.";
  if (m.includes("network") || m.includes("fetch"))
    return "Sin conexión. Crear cuenta o iniciar sesión requiere internet (solo la primera vez).";
  if (m.includes("email not confirmed")) return "Confirma tu correo antes de entrar.";
  if (m.includes("rate limit")) return "Demasiados intentos. Espera unos minutos.";
  return mensaje;
}

async function asegurarPerfilLocal(userId: string) {
  const db = await getDb();
  await db.runAsync(
    "insert or ignore into perfil_configuracion (user_id) values (?)",
    userId
  );
}

async function guardarUsuarioLocal(u: Usuario) {
  await setConfigLocal("usuario_actual", u.id);
  await setConfigLocal("email_actual", u.email);
  await asegurarPerfilLocal(u.id);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  // Arranque 100% offline: el usuario actual sale de la base local.
  useEffect(() => {
    (async () => {
      try {
        const id = await getConfigLocal("usuario_actual");
        const email = await getConfigLocal("email_actual");
        if (id) setUsuario({ id, email: email ?? "" });
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  async function iniciarSesion(email: string, contrasena: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: contrasena,
    });
    if (error) return traducirErrorAuth(error.message);
    const u = { id: data.user.id, email: data.user.email ?? email.trim() };
    await guardarUsuarioLocal(u);
    setUsuario(u);
    return null;
  }

  async function registrarse(email: string, contrasena: string) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: contrasena,
    });
    if (error) return { error: traducirErrorAuth(error.message) };
    // Si la confirmación por correo está activada, aún no hay sesión.
    if (!data.session || !data.user) return { requiereConfirmacion: true };
    const u = { id: data.user.id, email: data.user.email ?? email.trim() };
    await guardarUsuarioLocal(u);
    setUsuario(u);
    return {};
  }

  async function cerrarSesion() {
    try {
      await supabase.auth.signOut();
    } catch {
      // sin red: se limpia solo lo local; el token expira por su cuenta
    }
    await borrarConfigLocal("usuario_actual");
    await borrarConfigLocal("email_actual");
    setUsuario(null);
  }

  return (
    <AuthContext.Provider
      value={{ usuario, cargando, iniciarSesion, registrarse, cerrarSesion }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
