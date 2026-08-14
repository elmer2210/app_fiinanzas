import { useEffect, useState } from "react";
import { Alert, Pressable, Text } from "react-native";
import { useTheme } from "../../theme/ThemeContext";
import { Sheet } from "../../components/Sheet";
import { CampoTexto } from "../../components/CampoTexto";
import { CampoMonto } from "../../components/CampoMonto";
import { Deuda } from "../../lib/modelos";
import { mensajeGuardado } from "../../lib/errores";
import { actualizarDeuda, crearDeuda, eliminarDeuda } from "./datos";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Se llama tras guardar o eliminar, para recargar la lista. */
  onGuardado: () => void;
  userId: string;
  moneda: string;
  /** null = crear; con deuda = editar. */
  deuda: Deuda | null;
}

/**
 * Sheet "Nuevo crédito / Editar crédito" del prototipo: nombre, cuota
 * mensual, plazo total y meses restantes (acotados al plazo, como el
 * prototipo y el CHECK del esquema). Eliminar solo al editar, con
 * confirmación obligatoria.
 */
export function DeudaFormSheet({
  visible,
  onClose,
  onGuardado,
  userId,
  moneda,
  deuda,
}: Props) {
  const { C } = useTheme();

  const [nombre, setNombre] = useState("");
  const [cuota, setCuota] = useState("");
  const [plazoTotal, setPlazoTotal] = useState("");
  const [mesesRestantes, setMesesRestantes] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Al abrir: formulario limpio (crear) o precargado (editar).
  useEffect(() => {
    if (!visible) return;
    setNombre(deuda?.nombre ?? "");
    setCuota(deuda ? String(deuda.cuota) : "");
    setPlazoTotal(deuda ? String(deuda.plazo_total) : "");
    setMesesRestantes(deuda ? String(deuda.meses_restantes) : "");
    setGuardando(false);
    // Solo debe reiniciarse al abrir la hoja.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  async function guardar() {
    const nombreLimpio = nombre.trim();
    const cuotaNum = Number(cuota.replace(",", ".")) || 0;
    const plazoNum = Math.floor(Number(plazoTotal)) || 0;
    let restantesNum = Math.floor(Number(mesesRestantes)) || 0;
    if (guardando || !nombreLimpio || cuotaNum <= 0 || plazoNum <= 0) return;
    if (restantesNum > plazoNum) restantesNum = plazoNum;
    if (restantesNum < 0) restantesNum = 0;
    setGuardando(true);
    const datos = {
      nombre: nombreLimpio,
      cuota: cuotaNum,
      plazo_total: plazoNum,
      meses_restantes: restantesNum,
    };
    try {
      if (deuda) await actualizarDeuda(deuda.id, datos);
      else await crearDeuda(userId, datos);
      onClose();
      onGuardado();
    } catch (e) {
      Alert.alert("No se pudo guardar", mensajeGuardado(e));
    } finally {
      setGuardando(false);
    }
  }

  function confirmarEliminar() {
    if (!deuda) return;
    Alert.alert("Eliminar crédito", `¿Eliminar "${deuda.nombre}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          await eliminarDeuda(deuda.id);
          onClose();
          onGuardado();
        },
      },
    ]);
  }

  // Guardar se atenúa hasta que nombre, cuota y plazo sean válidos.
  const valido =
    nombre.trim() !== "" &&
    (Number(cuota.replace(",", ".")) || 0) > 0 &&
    (Math.floor(Number(plazoTotal)) || 0) > 0;

  return (
    <Sheet
      visible={visible}
      title={deuda ? "Editar crédito" : "Nuevo crédito"}
      onClose={onClose}
      onDone={() => void guardar()}
      doneLabel="Guardar"
      doneDeshabilitado={!valido || guardando}
    >
      <CampoTexto
        label="Nombre"
        value={nombre}
        onChangeText={setNombre}
        placeholder="Ej. Crédito personal, IESS Quirografario"
      />

      <CampoMonto
        label="Cuota mensual"
        moneda={moneda}
        value={cuota}
        onChangeText={setCuota}
      />
      <Text className="text-xs px-1 -mt-3 mb-4" style={{ color: C.textSecondary }}>
        La cuota fija que le pagas al banco cada mes (no el monto del préstamo;
        ya incluye interés y seguros). El saldo pendiente será cuota × meses
        restantes.
      </Text>

      <CampoTexto
        label="Plazo total (meses)"
        value={plazoTotal}
        onChangeText={setPlazoTotal}
        placeholder="Ej. 36"
        keyboardType="number-pad"
      />

      <CampoTexto
        label="Meses restantes"
        value={mesesRestantes}
        onChangeText={setMesesRestantes}
        placeholder="Ej. 30"
        keyboardType="number-pad"
      />

      {deuda && (
        <Pressable
          onPress={confirmarEliminar}
          className="w-full mt-2 rounded-xl py-3 items-center"
          style={{ backgroundColor: C.card }}
        >
          <Text className="text-sm font-semibold" style={{ color: C.red }}>
            Eliminar
          </Text>
        </Pressable>
      )}
    </Sheet>
  );
}
