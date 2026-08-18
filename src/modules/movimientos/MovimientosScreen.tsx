import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { Plus, Trash2 } from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";
import { usePresionado } from "../../components/usePresionado";
import { useAuth } from "../auth/AuthContext";
import { LargeTitle } from "../../components/LargeTitle";
import { Section } from "../../components/Section";
import { Row } from "../../components/Row";
import { TarjetaTotal } from "../../components/TarjetaTotal";
import { SelectorMes } from "../../components/SelectorMes";
import { claveMesDeISO, mesActual } from "../../lib/periodo";
import { fmt } from "../../lib/formato";
import { iconoMovimiento } from "../../theme/iconos";
import { Activo, Categoria, Movimiento } from "../../lib/modelos";
import {
  asegurarCategoriasDefault,
  cargarPerfil,
  eliminarMovimiento,
  listarActivos,
  listarCategorias,
  listarMovimientos,
  PerfilPresupuesto,
} from "./datos";
import { MovimientoFormSheet } from "./MovimientoFormSheet";
import {
  PRESUPUESTO_EXTRA_DEFAULT,
  PRESUPUESTO_SUELDO_DEFAULT,
} from "../../lib/presupuesto";

/** Lo que necesitamos de una fila deslizable: poder cerrarla. */
type MetodosSwipe = { close: () => void };

/** Acción roja que aparece al deslizar una fila hacia la izquierda. */
function AccionEliminar({ onPress }: { onPress: () => void }) {
  const { C } = useTheme();
  const { presionado, propsPresion } = usePresionado();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Eliminar movimiento"
      {...propsPresion}
      className="items-center justify-center px-6"
      style={{
        backgroundColor: C.red,
        opacity: presionado ? 0.8 : 1,
      }}
    >
      <Trash2 size={18} color="#FFFFFF" />
    </Pressable>
  );
}

// Pestaña Movimientos (Fase 2): totales del período, historial (más reciente
// primero) y alta vía Sheet. El borrado es lógico, con confirmación.
export function MovimientosScreen() {
  const { C } = useTheme();
  const { usuario } = useAuth();

  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [perfil, setPerfil] = useState<PerfilPresupuesto>({
    moneda: "$",
    presupuestoSueldo: PRESUPUESTO_SUELDO_DEFAULT,
    presupuestoExtra: PRESUPUESTO_EXTRA_DEFAULT,
  });
  const [formVisible, setFormVisible] = useState(false);
  const [mes, setMes] = useState(mesActual());
  // Solo una fila abierta a la vez, como en iOS.
  const metodosPorFila = useRef<Record<string, MetodosSwipe>>({});
  const filaAbierta = useRef<string | null>(null);

  function cerrarOtras(id: string) {
    const anterior = filaAbierta.current;
    if (anterior && anterior !== id) metodosPorFila.current[anterior]?.close();
    filaAbierta.current = id;
  }

  const cargar = useCallback(async () => {
    if (!usuario) return;
    await asegurarCategoriasDefault(usuario.id);
    const [movs, cats, acts, perf] = await Promise.all([
      listarMovimientos(usuario.id),
      listarCategorias(usuario.id),
      listarActivos(usuario.id),
      cargarPerfil(usuario.id),
    ]);
    setMovimientos(movs);
    setCategorias(cats);
    setActivos(acts);
    setPerfil(perf);
  }, [usuario]);

  // Recarga al volver a la pestaña (los ahorros tocan activos en Patrimonio).
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  // Todo lo que se ve en esta pantalla es del mes seleccionado.
  const delMes = movimientos.filter((m) => claveMesDeISO(m.fecha) === mes);
  const ingresosTotal = suma(delMes, "ingreso");
  const gastosTotal = suma(delMes, "gasto");
  const ahorroTotal = suma(delMes, "ahorro");

  function confirmarEliminar(m: Movimiento, swipe: MetodosSwipe) {
    const extra =
      m.tipo === "ahorro"
        ? " El aporte se descontará del fondo o inversión destino."
        : "";
    Alert.alert(
      "Eliminar movimiento",
      `¿Eliminar "${m.descripcion || m.categoria}" por ${fmt(m.monto, perfil.moneda)}?${extra}`,
      [
        // Cancelar debe devolver la fila a su sitio, como en iOS.
        { text: "Cancelar", style: "cancel", onPress: () => swipe.close() },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            swipe.close();
            await eliminarMovimiento(m);
            await cargar();
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: C.bg }} edges={["top"]}>
      <ScrollView className="flex-1" contentContainerClassName="px-4 pb-24">
        <LargeTitle
          title="Movimientos"
          trailing={
            <Pressable onPress={() => setFormVisible(true)} hitSlop={8}>
              <Plus size={22} color={C.blue} />
            </Pressable>
          }
        />

        <SelectorMes mes={mes} onCambiar={setMes} />

        <View className="flex-row gap-2 mb-4">
          <TarjetaTotal
            etiqueta="Ingresos"
            valor={fmt(ingresosTotal, perfil.moneda)}
            color={C.green}
          />
          <TarjetaTotal
            etiqueta="Gastos"
            valor={fmt(gastosTotal, perfil.moneda)}
            color={C.red}
          />
          <TarjetaTotal
            etiqueta="Ahorros"
            valor={fmt(ahorroTotal, perfil.moneda)}
            color={C.purple}
          />
        </View>

        {delMes.length === 0 ? (
          <View className="items-center py-16">
            <Text
              className="text-sm text-center px-8"
              style={{ color: C.textSecondary }}
            >
              No hay movimientos este mes.{"\n"}Registra uno con el botón + o
              revisa otro mes.
            </Text>
          </View>
        ) : (
          <Section
            title={`${delMes.length} ${delMes.length === 1 ? "movimiento" : "movimientos"}`}
          >
            {delMes.map((m, i) => {
              const { Icon, color } = iconoMovimiento(m, activos, C);
              const signo = m.tipo === "ingreso" ? "+" : m.tipo === "ahorro" ? "→" : "-";
              const colorValor =
                m.tipo === "ingreso" ? C.green : m.tipo === "ahorro" ? C.purple : C.text;
              const clase =
                m.tipo === "gasto"
                  ? m.fijo
                    ? "Fijo"
                    : "Gusto"
                  : m.tipo === "ahorro"
                    ? "Ahorro"
                    : "Ingreso";
              // Con descripción manda ella y la categoría baja al subtítulo:
              // "Chicles" se reconoce de un vistazo, "Otro gasto" no.
              const titulo = m.descripcion || m.categoria;
              const sub = m.descripcion ? `${clase} · ${m.categoria}` : clase;
              return (
                <Swipeable
                  key={m.id}
                  renderRightActions={(_progreso, _traslacion, metodos) => {
                    // Se guardan para poder cerrar esta fila desde fuera.
                    metodosPorFila.current[m.id] = metodos;
                    return (
                      <AccionEliminar
                        onPress={() => confirmarEliminar(m, metodos)}
                      />
                    );
                  }}
                  onSwipeableWillOpen={() => cerrarOtras(m.id)}
                  childrenContainerStyle={{ backgroundColor: C.card }}
                  rightThreshold={40}
                  overshootRight={false}
                >
                  <Row
                    icon={<Icon size={15} color="#FFFFFF" />}
                    iconBg={color}
                    label={titulo}
                    sub={sub}
                    value={`${signo}${fmt(m.monto, perfil.moneda)}`}
                    valueColor={colorValor}
                    last={i === delMes.length - 1}
                  />
                </Swipeable>
              );
            })}
          </Section>
        )}

        {delMes.length > 0 && (
          <Text className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
            Desliza un movimiento hacia la izquierda para eliminarlo.
          </Text>
        )}
      </ScrollView>

      {usuario && (
        <MovimientoFormSheet
          visible={formVisible}
          onClose={() => setFormVisible(false)}
          onGuardado={() => void cargar()}
          userId={usuario.id}
          perfil={perfil}
          categorias={categorias}
          activos={activos}
        />
      )}
    </SafeAreaView>
  );
}

function suma(movs: Movimiento[], tipo: Movimiento["tipo"]): number {
  return movs.filter((m) => m.tipo === tipo).reduce((s, m) => s + m.monto, 0);
}
