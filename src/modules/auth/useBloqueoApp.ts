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
  const veniaDeSegundoPlano = useRef(false);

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

  // Quién pide Face ID y cuándo. Este hook es el ÚNICO que lo dispara solo:
  // antes lo hacía BloqueoScreen en su efecto de montaje, y como esa pantalla
  // aparece en cuanto la app se va a segundo plano, el diálogo del sistema se
  // abría justo mientras el teléfono se bloqueaba — y lo despertaba de nuevo.
  useEffect(() => {
    // Al arrancar solo si ya estamos en primer plano. Si la app nació en
    // segundo plano, ya se encarga el listener cuando el usuario vuelva.
    if (AppState.currentState === "active") void desbloquear();

    const sub = AppState.addEventListener("change", (estado) => {
      // Re-bloquear al pasar a segundo plano. Se usa "background" (no
      // "inactive") porque el propio prompt de Face ID y el selector de apps
      // disparan "inactive" y causarían bucles de bloqueo.
      if (estado === "background") {
        setBloqueada(true);
        veniaDeSegundoPlano.current = true;
        return;
      }

      // Pedir Face ID SOLO al volver de segundo plano, ya con la pantalla
      // encendida y el teléfono en la mano.
      //
      // Es una bandera y no una comparación con el estado anterior porque iOS
      // pasa por "inactive" en AMBOS sentidos: al volver hace
      // background → inactive → active, así que mirar solo el estado previo
      // dejaría de pedir Face ID al regresar. Y al cerrar el propio diálogo de
      // Face ID hace active → inactive → active, que nunca enciende la
      // bandera: por eso un "Cancelar" no reabre el diálogo en bucle.
      if (estado === "active" && veniaDeSegundoPlano.current) {
        veniaDeSegundoPlano.current = false;
        void desbloquear();
      }
    });
    return () => sub.remove();
  }, [desbloquear]);

  return { bloqueada, autenticando, desbloquear };
}
