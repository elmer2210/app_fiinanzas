import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { Plus } from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";
import { usePresionado } from "../../components/usePresionado";
import { useAuth } from "../auth/AuthContext";
import { LargeTitle } from "../../components/LargeTitle";
import { Section } from "../../components/Section";
import { SegmentedControl } from "../../components/SegmentedControl";
import { BarraProgreso } from "../../components/BarraProgreso";
import { TarjetaHero } from "../../components/TarjetaHero";
import { fmt } from "../../lib/formato";
import { estiloActivo } from "../../theme/iconos";
import { Activo, TipoActivo, TIPO_ACTIVO_LABEL } from "../../lib/modelos";
import { cargarPerfil, listarActivos } from "../movimientos/datos";
import { ActivoFormSheet } from "./ActivoFormSheet";

const TEXTO_VACIO: Record<TipoActivo, string> = {
  fondo: "Aún no tienes fondos. Toca + para crear el primero.",
  bien: "Aún no tienes bienes registrados. Toca + para agregar uno.",
  inversion: "Aún no tienes inversiones registradas. Toca + cuando empieces a invertir.",
};

/**
 * Fila de activo del prototipo: ícono, nombre y subtítulo; a la derecha el %
 * de meta (fondos) o el valor (bienes/inversiones); debajo, barra de progreso
 * en fondos o línea de ganancia/pérdida en inversiones.
 */
function FilaActivo({
  activo,
  moneda,
  last,
  onPress,
}: {
  activo: Activo;
  moneda: string;
  last: boolean;
  onPress: () => void;
}) {
  const { C } = useTheme();
  const { presionado, propsPresion } = usePresionado();
  const { Icon, color } = estiloActivo(activo, C);
  const esFondo = activo.tipo === "fondo";
  const esInversion = activo.tipo === "inversion";
  const pct =
    esFondo && activo.meta
      ? Math.min(100, (activo.valor_actual / activo.meta) * 100)
      : null;
  // Con el dato crudo, no con el % redondeado: así Inicio y Patrimonio coinciden.
  const logrado = esFondo && !!activo.meta && activo.valor_actual >= activo.meta;
  const ganancia = activo.valor_actual - (activo.monto_invertido || 0);
  const gananciaPct = activo.monto_invertido
    ? (ganancia / activo.monto_invertido) * 100
    : 0;

  return (
    <Pressable
      onPress={onPress}
      {...propsPresion}
      className="px-4 py-3"
      style={{
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: C.separator,
        opacity: presionado ? 0.6 : 1,
      }}
    >
      <View className="flex-row items-center gap-3 mb-1">
        <View
          className="w-8 h-8 rounded-lg items-center justify-center"
          style={{ backgroundColor: color }}
        >
          <Icon size={17} color="#FFFFFF" />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-medium" style={{ color: C.text }} numberOfLines={1}>
            {activo.nombre}
          </Text>
          <Text className="text-xs" style={{ color: C.textSecondary }}>
            {esFondo
              ? `${fmt(activo.valor_actual, moneda)} de ${fmt(activo.meta ?? 0, moneda)}`
              : activo.categoria || fmt(activo.valor_actual, moneda)}
          </Text>
        </View>
        {esFondo && pct !== null ? (
          // Meta alcanzada: el porcentaje pasa a verde (rol "metas" de la paleta).
          <Text
            className="text-sm font-semibold"
            style={{ color: logrado ? C.green : color }}
          >
            {Math.round(pct)}%
          </Text>
        ) : !esFondo ? (
          <Text className="text-sm font-semibold" style={{ color: C.text }}>
            {fmt(activo.valor_actual, moneda)}
          </Text>
        ) : null}
      </View>
      {esFondo && pct !== null && (
        <BarraProgreso pct={pct} color={logrado ? C.green : color} />
      )}
      {esInversion && activo.monto_invertido ? (
        <Text
          className="text-xs font-medium"
          style={{ color: ganancia >= 0 ? C.green : C.red }}
        >
          {ganancia >= 0 ? "+" : ""}
          {fmt(ganancia, moneda)} ({gananciaPct >= 0 ? "+" : ""}
          {gananciaPct.toFixed(1)}%) vs. {fmt(activo.monto_invertido, moneda)}{" "}
          invertido
        </Text>
      ) : null}
    </Pressable>
  );
}

// Pestaña Patrimonio (Fase 3): fondos, bienes e inversiones con alta,
// edición, aportes y eliminación (física, con lápida para el respaldo).
export function PatrimonioScreen() {
  const { C } = useTheme();
  const { usuario } = useAuth();

  const [vista, setVista] = useState<TipoActivo>("fondo");
  const [activos, setActivos] = useState<Activo[]>([]);
  const [moneda, setMoneda] = useState("$");
  const [sheetVisible, setSheetVisible] = useState(false);
  const [activoEnEdicion, setActivoEnEdicion] = useState<Activo | null>(null);

  const cargar = useCallback(async () => {
    if (!usuario) return;
    const [acts, perf] = await Promise.all([
      listarActivos(usuario.id),
      cargarPerfil(usuario.id),
    ]);
    setActivos(acts);
    setMoneda(perf.moneda);
  }, [usuario]);

  // Recarga al volver a la pestaña (los ahorros de Movimientos tocan fondos).
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  const visibles = activos.filter((a) => a.tipo === vista);
  const totalVista = visibles.reduce((s, a) => s + a.valor_actual, 0);

  function abrirNuevo() {
    setActivoEnEdicion(null);
    setSheetVisible(true);
  }

  function abrirEditar(a: Activo) {
    setActivoEnEdicion(a);
    setSheetVisible(true);
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: C.bg }} edges={["top"]}>
      <ScrollView className="flex-1" contentContainerClassName="px-4 pb-24">
        <LargeTitle
          title="Patrimonio"
          trailing={
            <Pressable onPress={abrirNuevo} hitSlop={8}>
              <Plus size={22} color={C.blue} />
            </Pressable>
          }
        />

        <View className="mb-4">
          <SegmentedControl
            value={vista}
            onChange={setVista}
            options={[
              { value: "fondo", label: "Fondos" },
              { value: "bien", label: "Bienes" },
              { value: "inversion", label: "Inversiones" },
            ]}
          />
        </View>

        <TarjetaHero
          etiqueta={`Total en ${TIPO_ACTIVO_LABEL[vista].toLowerCase()}`}
          valor={fmt(totalVista, moneda)}
          color={C.green}
        />

        <Section title={TIPO_ACTIVO_LABEL[vista]}>
          {visibles.map((a, i) => (
            <FilaActivo
              key={a.id}
              activo={a}
              moneda={moneda}
              last={i === visibles.length - 1}
              onPress={() => abrirEditar(a)}
            />
          ))}
          {visibles.length === 0 && (
            <View className="px-4 py-6">
              <Text className="text-sm text-center" style={{ color: C.textSecondary }}>
                {TEXTO_VACIO[vista]}
              </Text>
            </View>
          )}
        </Section>

        <Text className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
          Toca un elemento para editarlo, actualizar su valor o eliminarlo.
        </Text>
      </ScrollView>

      {usuario && (
        <ActivoFormSheet
          visible={sheetVisible}
          onClose={() => setSheetVisible(false)}
          onGuardado={() => void cargar()}
          userId={usuario.id}
          moneda={moneda}
          activo={activoEnEdicion}
          tipoInicial={vista}
        />
      )}
    </SafeAreaView>
  );
}
