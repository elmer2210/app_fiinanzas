import { useEffect, useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { useTheme } from "../../theme/ThemeContext";
import { Sheet } from "../../components/Sheet";
import { SegmentedControl } from "../../components/SegmentedControl";
import { IOSSwitch } from "../../components/IOSSwitch";
import { Chip } from "../../components/Chip";
import { CampoTexto } from "../../components/CampoTexto";
import { fmt } from "../../lib/formato";
import { mensajeGuardado } from "../../lib/errores";
import {
  desgloseIngreso,
  tipoIngreso,
  PresupuestoExtra,
  PresupuestoSueldo,
} from "../../lib/presupuesto";
import { Activo, Categoria, Movimiento, TipoMovimiento } from "../../lib/modelos";
import {
  actualizarMovimiento,
  eliminarMovimiento,
  guardarAhorro,
  guardarGasto,
  guardarIngreso,
  PerfilPresupuesto,
} from "./datos";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Se llama tras guardar con éxito, para recargar el historial. */
  onGuardado: () => void;
  userId: string;
  perfil: PerfilPresupuesto;
  categorias: Categoria[];
  activos: Activo[];
  /** null = crear; con movimiento = editar uno ya guardado. */
  movimiento: Movimiento | null;
}

/**
 * Formulario "Nuevo movimiento" del prototipo: selector Gasto/Ingreso/Ahorro,
 * monto grande, chips de categoría (o activo destino en ahorros), desglose en
 * vivo del plan para ingresos y switch de gasto fijo.
 */
export function MovimientoFormSheet({
  visible,
  onClose,
  onGuardado,
  userId,
  perfil,
  categorias,
  activos,
  movimiento,
}: Props) {
  const { C } = useTheme();

  const categoriasGasto = categorias.filter((c) => c.tipo === "gasto");
  const categoriasIngreso = categorias.filter((c) => c.tipo === "ingreso");
  // Un ahorro solo puede ir a fondos o inversiones, nunca a bienes.
  const activosParaAhorro = activos.filter(
    (a) => a.tipo === "fondo" || a.tipo === "inversion"
  );

  const [tipo, setTipo] = useState<TipoMovimiento>("gasto");
  const [categoria, setCategoria] = useState("");
  const [activoId, setActivoId] = useState<string | null>(null);
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fijo, setFijo] = useState(true);
  const [guardando, setGuardando] = useState(false);

  // Al abrir: formulario limpio con los defaults del prototipo (crear) o
  // precargado con el movimiento (editar), como en Deudas y Patrimonio.
  useEffect(() => {
    if (!visible) return;
    setGuardando(false);
    if (movimiento) {
      setTipo(movimiento.tipo);
      setCategoria(movimiento.tipo === "ahorro" ? "" : movimiento.categoria);
      // Un ahorro histórico puede traer activo_id nulo (su fondo fue borrado).
      setActivoId(movimiento.activo_id ?? activosParaAhorro[0]?.id ?? null);
      setMonto(String(movimiento.monto));
      setDescripcion(movimiento.descripcion ?? "");
      setFijo(movimiento.fijo !== 0);
      return;
    }
    setTipo("gasto");
    setCategoria(categoriasGasto[0]?.nombre ?? "");
    setActivoId(activosParaAhorro[0]?.id ?? null);
    setMonto("");
    setDescripcion("");
    setFijo(true);
    // Solo debe reiniciarse al abrir, no si cambian las listas mientras está abierta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  function cambiarTipo(t: TipoMovimiento) {
    setTipo(t);
    setFijo(true);
    if (t === "ahorro") {
      setCategoria("");
      setActivoId(activosParaAhorro[0]?.id ?? null);
    } else {
      const lista = t === "gasto" ? categoriasGasto : categoriasIngreso;
      setCategoria(lista[0]?.nombre ?? "");
      setActivoId(null);
    }
  }

  const montoNum = Number(monto.replace(",", ".")) || 0;
  const desglose =
    tipo === "ingreso" && montoNum > 0 && categoria
      ? desgloseIngreso(
          montoNum,
          categoria,
          perfil.presupuestoSueldo,
          perfil.presupuestoExtra
        )
      : null;

  async function guardar() {
    if (guardando || montoNum <= 0) return;
    const activo = activosParaAhorro.find((a) => a.id === activoId);
    if (tipo === "ahorro" ? !activo : !categoria) return;
    setGuardando(true);
    const nota = descripcion.trim() || null;
    try {
      if (movimiento) {
        await actualizarMovimiento(movimiento, {
          tipo,
          // En un ahorro la categoría es el nombre del activo destino.
          categoria: tipo === "ahorro" && activo ? activo.nombre : categoria,
          descripcion: nota,
          monto: montoNum,
          // Los CHECK del esquema exigen fijo solo en gastos y activo_id solo
          // en ahorros: al cambiar de tipo hay que limpiar el campo que sobra.
          fijo: tipo === "gasto" ? (fijo ? 1 : 0) : null,
          activoId: tipo === "ahorro" && activo ? activo.id : null,
        });
      } else if (tipo === "ahorro" && activo) {
        await guardarAhorro(userId, activo, montoNum, nota);
      } else if (tipo === "gasto") {
        await guardarGasto(userId, categoria, montoNum, fijo, nota);
      } else {
        await guardarIngreso(userId, categoria, montoNum, nota);
      }
      onClose();
      onGuardado();
    } catch (e) {
      // Sin esto la hoja se quedaba abierta y muda, con "Guardar" apagado.
      Alert.alert("No se pudo guardar", mensajeGuardado(e));
    } finally {
      setGuardando(false);
    }
  }

  function confirmarEliminar() {
    if (!movimiento) return;
    const extra =
      movimiento.tipo === "ahorro"
        ? " El aporte se descontará del fondo o inversión destino."
        : "";
    Alert.alert(
      "Eliminar movimiento",
      `¿Eliminar "${movimiento.descripcion || movimiento.categoria}" por ${fmt(
        movimiento.monto,
        perfil.moneda
      )}?${extra}`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            await eliminarMovimiento(movimiento);
            onClose();
            onGuardado();
          },
        },
      ]
    );
  }

  const listaCategorias = tipo === "gasto" ? categoriasGasto : categoriasIngreso;
  // Guardar se atenúa mientras falte el monto o el destino del movimiento.
  const valido = montoNum > 0 && (tipo === "ahorro" ? !!activoId : !!categoria);

  return (
    <Sheet
      visible={visible}
      title={movimiento ? "Editar movimiento" : "Nuevo movimiento"}
      onClose={onClose}
      onDone={() => void guardar()}
      doneLabel="Guardar"
      doneDeshabilitado={!valido || guardando}
    >
      <SegmentedControl
        value={tipo}
        onChange={cambiarTipo}
        options={[
          { value: "gasto", label: "Gasto" },
          { value: "ingreso", label: "Ingreso" },
          { value: "ahorro", label: "Ahorro" },
        ]}
      />

      <View className="flex-row items-center justify-center py-5">
        <Text
          className="text-3xl font-semibold mr-1"
          style={{ color: C.textSecondary }}
        >
          {perfil.moneda}
        </Text>
        <TextInput
          value={monto}
          onChangeText={setMonto}
          placeholder="0.00"
          placeholderTextColor={C.textSecondary}
          keyboardType="decimal-pad"
          autoFocus
          selectTextOnFocus={!!movimiento}
          className="w-40 text-4xl font-bold text-center"
          style={{ color: C.text }}
        />
      </View>

      <Text
        className="text-xs font-semibold uppercase mb-2"
        style={{ color: C.textSecondary, letterSpacing: 0.5 }}
      >
        {tipo === "ahorro" ? "Fondo o inversión destino" : "Categoría"}
      </Text>
      <View className="flex-row flex-wrap gap-2 mb-4">
        {tipo === "ahorro" ? (
          activosParaAhorro.length ? (
            activosParaAhorro.map((a) => (
              <Chip
                key={a.id}
                etiqueta={a.nombre}
                activo={activoId === a.id}
                colorActivo={C.purple}
                onPress={() => setActivoId(a.id)}
              />
            ))
          ) : (
            <Text className="text-sm" style={{ color: C.textSecondary }}>
              Crea un fondo o inversión primero en la pestaña Patrimonio
            </Text>
          )
        ) : listaCategorias.length ? (
          listaCategorias.map((c) => (
            <Chip
              key={c.id}
              etiqueta={c.nombre}
              activo={categoria === c.nombre}
              colorActivo={C.blue}
              onPress={() => setCategoria(c.nombre)}
            />
          ))
        ) : (
          <Text className="text-sm" style={{ color: C.textSecondary }}>
            Agrega categorías en Ajustes
          </Text>
        )}
      </View>

      {/* Opcional y sin autoFocus: registrar sigue siendo monto → categoría →
          Guardar. Sirve para acordarse de las compras chicas ("Chicles"). */}
      <CampoTexto
        label="Descripción (opcional)"
        value={descripcion}
        onChangeText={setDescripcion}
        placeholder="Ej. Chicles, almuerzo con Ana"
        maxLength={60}
        returnKeyType="done"
      />

      {desglose && (
        <View className="rounded-xl p-4 mb-4" style={{ backgroundColor: C.card }}>
          <Text
            className="text-xs font-semibold uppercase mb-2"
            style={{ color: C.textSecondary, letterSpacing: 0.5 }}
          >
            Tu plan para este ingreso (
            {tipoIngreso(categoria) === "sueldo"
              ? "regla sueldo"
              : "regla ingreso extra"}
            )
          </Text>
          {desglose.map((d) => (
            <View key={d.etiqueta} className="flex-row justify-between py-1">
              <Text className="text-sm" style={{ color: C.textSecondary }}>
                {d.etiqueta}
              </Text>
              <Text className="text-sm font-semibold" style={{ color: C.text }}>
                {fmt(d.valor, perfil.moneda)}
              </Text>
            </View>
          ))}
        </View>
      )}

      {tipo === "gasto" && (
        <View
          className="flex-row items-center justify-between rounded-xl px-4 py-3"
          style={{ backgroundColor: C.card }}
        >
          <Text className="text-sm" style={{ color: C.text }}>
            Es un gasto fijo / necesario
          </Text>
          <IOSSwitch on={fijo} onToggle={() => setFijo(!fijo)} color={C.green} />
        </View>
      )}

      {/* Eliminar solo al editar, con confirmación: mismo patrón que Deudas
          y Patrimonio. En la lista sigue estando el deslizar hacia la izquierda. */}
      {movimiento && (
        <Pressable
          onPress={confirmarEliminar}
          className="w-full mt-4 rounded-xl py-3 items-center"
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
