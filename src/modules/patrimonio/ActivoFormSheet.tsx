import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useTheme } from "../../theme/ThemeContext";
import { Sheet } from "../../components/Sheet";
import { SegmentedControl } from "../../components/SegmentedControl";
import { CampoTexto } from "../../components/CampoTexto";
import { CampoMonto } from "../../components/CampoMonto";
import { Activo, TipoActivo } from "../../lib/modelos";
import { mensajeGuardado } from "../../lib/errores";
import {
  actualizarBienOInversion,
  actualizarFondo,
  crearActivo,
  eliminarActivo,
} from "./datos";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Se llama tras guardar o eliminar, para recargar la lista. */
  onGuardado: () => void;
  userId: string;
  moneda: string;
  /** null = crear; con activo = editar (el tipo ya no se puede cambiar). */
  activo: Activo | null;
  /** Tipo preseleccionado al crear (la vista activa de la pantalla). */
  tipoInicial: TipoActivo;
}

function num(texto: string): number {
  return Number(texto.replace(",", ".")) || 0;
}

/**
 * Sheet "Nuevo activo / Editar activo" del prototipo: tipo (solo al crear),
 * nombre, y campos condicionales — meta y aporte en fondos; categoría, valor
 * actual y monto invertido en bienes/inversiones. Eliminar solo al editar,
 * con confirmación obligatoria.
 */
export function ActivoFormSheet({
  visible,
  onClose,
  onGuardado,
  userId,
  moneda,
  activo,
  tipoInicial,
}: Props) {
  const { C } = useTheme();

  const [tipo, setTipo] = useState<TipoActivo>("fondo");
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("");
  const [meta, setMeta] = useState("");
  const [valorActual, setValorActual] = useState("");
  const [montoInvertido, setMontoInvertido] = useState("");
  const [aporte, setAporte] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Al abrir: formulario limpio (crear) o precargado (editar).
  useEffect(() => {
    if (!visible) return;
    setTipo(activo?.tipo ?? tipoInicial);
    setNombre(activo?.nombre ?? "");
    setCategoria(activo?.categoria ?? "");
    setMeta(activo?.meta != null ? String(activo.meta) : "");
    setValorActual(activo ? String(activo.valor_actual) : "");
    setMontoInvertido(
      activo?.monto_invertido != null ? String(activo.monto_invertido) : ""
    );
    setAporte("");
    setGuardando(false);
    // Solo debe reiniciarse al abrir la hoja.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const esFondo = tipo === "fondo";

  async function guardar() {
    const nombreLimpio = nombre.trim();
    if (guardando || !nombreLimpio) return;
    setGuardando(true);
    const categoriaLimpia = categoria.trim() || null;
    try {
      if (!activo) {
        await crearActivo(userId, {
          tipo,
          nombre: nombreLimpio,
          categoria: categoriaLimpia,
          // Meta vacía = sin meta (null), no 0: si no, la fila diría "de $0.00".
          meta: esFondo && meta.trim() ? num(meta) : null,
          // En fondos el valor inicial es el "Saldo inicial (opcional)".
          valorActual: esFondo ? num(aporte) : num(valorActual),
          montoInvertido: tipo === "inversion" ? num(montoInvertido) : null,
        });
      } else if (esFondo) {
        await actualizarFondo(userId, activo.id, nombreLimpio, num(meta), num(aporte));
      } else {
        await actualizarBienOInversion(
          activo.id,
          nombreLimpio,
          categoriaLimpia,
          num(valorActual),
          tipo === "inversion" ? num(montoInvertido) : null
        );
      }
      onClose();
      onGuardado();
    } catch (e) {
      Alert.alert("No se pudo guardar", mensajeGuardado(e));
    } finally {
      setGuardando(false);
    }
  }

  function confirmarEliminar() {
    if (!activo) return;
    Alert.alert(
      "Eliminar activo",
      `¿Eliminar "${activo.nombre}"? Sus ahorros del historial se conservan, pero dejarán de estar vinculados.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            await eliminarActivo(activo.id);
            onClose();
            onGuardado();
          },
        },
      ]
    );
  }

  return (
    <Sheet
      visible={visible}
      title={activo ? "Editar activo" : "Nuevo activo"}
      onClose={onClose}
      onDone={() => void guardar()}
      doneLabel="Guardar"
      doneDeshabilitado={!nombre.trim() || guardando}
    >
      {!activo && (
        <View className="mb-4">
          <SegmentedControl
            value={tipo}
            onChange={setTipo}
            options={[
              { value: "fondo", label: "Fondo" },
              { value: "bien", label: "Bien" },
              { value: "inversion", label: "Inversión" },
            ]}
          />
        </View>
      )}

      <CampoTexto
        label="Nombre"
        value={nombre}
        onChangeText={setNombre}
        placeholder={
          esFondo
            ? "Ej. Fondo Vacaciones"
            : tipo === "bien"
              ? "Ej. Moto"
              : "Ej. Acciones Apple"
        }
      />

      {!esFondo && (
        <CampoTexto
          label="Categoría (opcional)"
          value={categoria}
          onChangeText={setCategoria}
          placeholder={
            tipo === "bien" ? "Ej. Vehículo, Inmueble" : "Ej. Acciones, Fondo indexado"
          }
        />
      )}

      {esFondo && (
        <CampoMonto
          label="Meta"
          moneda={moneda}
          value={meta}
          onChangeText={setMeta}
          placeholder="0"
        />
      )}

      {esFondo ? (
        <CampoMonto
          label={activo ? "Aportar ahora (opcional)" : "Saldo inicial (opcional)"}
          moneda={moneda}
          value={aporte}
          onChangeText={setAporte}
        />
      ) : (
        <CampoMonto
          label="Valor actual"
          moneda={moneda}
          value={valorActual}
          onChangeText={setValorActual}
        />
      )}

      {tipo === "inversion" && (
        <CampoMonto
          label="Monto invertido (para calcular ganancia/pérdida)"
          moneda={moneda}
          value={montoInvertido}
          onChangeText={setMontoInvertido}
        />
      )}

      {activo && (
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
