import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";

// Face ID es la PRIMERA puerta de la app, siempre — con o sin internet,
// haya o no sesión de Supabase. Se bloquea al abrir y al volver de segundo
// plano (sección 7.1 del plan). Si Face ID no está disponible o falla,
// iOS ofrece automáticamente el código del dispositivo como alternativa.

export function useBloqueoApp() {
  const [bloqueada, setBloqueada] = useState(true);
  const [autenticando, setAutenticando] = useState(false);
  const autenticandoRef = useRef(false);

  const desbloquear = useCallback(async () => {
    if (autenticandoRef.current) return;
    autenticandoRef.current = true;
    setAutenticando(true);
    try {
      // Dispositivo sin Face ID NI código configurado: no hay nada con qué
      // autenticar; se deja pasar (la protección real exige tener código).
      const nivel = await LocalAuthentication.getEnrolledLevelAsync();
      if (nivel === LocalAuthentication.SecurityLevel.NONE) {
        setBloqueada(false);
        return;
      }
      const resultado = await LocalAuthentication.authenticateAsync({
        promptMessage: "Desbloquear Finanzas",
        cancelLabel: "Cancelar",
        // disableDeviceFallback queda en false: si Face ID falla,
        // iOS pide el código de acceso del dispositivo.
      });
      if (resultado.success) setBloqueada(false);
    } finally {
      autenticandoRef.current = false;
      setAutenticando(false);
    }
  }, []);

  // Re-bloquear al pasar a segundo plano. Se usa "background" (no "inactive")
  // porque el propio prompt de Face ID y el selector de apps disparan
  // "inactive" y causarían bucles de bloqueo.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (estado) => {
      if (estado === "background") setBloqueada(true);
    });
    return () => sub.remove();
  }, []);

  return { bloqueada, autenticando, desbloquear };
}
