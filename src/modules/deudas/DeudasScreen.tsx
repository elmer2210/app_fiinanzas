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
import { BarraProgreso } from "../../components/BarraProgreso";
import { TarjetaHero } from "../../components/TarjetaHero";
import { fmt } from "../../lib/formato";
import { Deuda } from "../../lib/modelos";
import { cargarPerfil } from "../movimientos/datos";
import { listarDeudas } from "./datos";
import { DeudaFormSheet } from "./DeudaFormSheet";

/**
 * Fila de crédito del prototipo: nombre y cuota/mes, barra de progreso
 * naranja (meses pagados / plazo), leyenda de meses y saldo en rojo.
 */
function FilaDeuda({
  deuda,
  moneda,
  last,
  onPress,
}: {
  deuda: Deuda;
  moneda: string;
  last: boolean;
  onPress: () => void;
}) {
  const { C } = useTheme();
  const { presionado, propsPresion } = usePresionado();
  const pagados = deuda.plazo_total - deuda.meses_restantes;
  const pct = (pagados / deuda.plazo_total) * 100;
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
      <View className="flex-row justify-between items-baseline mb-1">
        <Text className="text-sm font-medium" style={{ color: C.text }} numberOfLines={1}>
          {deuda.nombre}
        </Text>
        <Text className="text-xs" style={{ color: C.textSecondary }}>
          {fmt(deuda.cuota, moneda)}/mes
        </Text>
      </View>
      <View className="mb-2">
        <BarraProgreso pct={pct} color={C.orange} />
      </View>
      <Text className="text-xs" style={{ color: C.textSecondary }}>
        {pagados} de {deuda.plazo_total} meses pagados ({deuda.meses_restantes} restantes)
      </Text>
      <Text className="text-xs font-semibold mt-1" style={{ color: C.red }}>
        Saldo: {fmt(deuda.cuota * deuda.meses_restantes, moneda)}
      </Text>
    </Pressable>
  );
}

// Pestaña Deudas (Fase 4): saldo pendiente total y créditos activos con
// alta, edición y eliminación (física, con lápida para el respaldo).
// Saldo simplificado = cuota × meses restantes, sin interés.
export function DeudasScreen() {
  const { C } = useTheme();
  const { usuario } = useAuth();

  const [deudas, setDeudas] = useState<Deuda[]>([]);
  const [moneda, setMoneda] = useState("$");
  const [sheetVisible, setSheetVisible] = useState(false);
  const [deudaEnEdicion, setDeudaEnEdicion] = useState<Deuda | null>(null);

  const cargar = useCallback(async () => {
    if (!usuario) return;
    const [lista, perf] = await Promise.all([
      listarDeudas(usuario.id),
      cargarPerfil(usuario.id),
    ]);
    setDeudas(lista);
    setMoneda(perf.moneda);
  }, [usuario]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  const pasivosTotal = deudas.reduce((s, d) => s + d.cuota * d.meses_restantes, 0);

  function abrirNueva() {
    setDeudaEnEdicion(null);
    setSheetVisible(true);
  }

  function abrirEditar(d: Deuda) {
    setDeudaEnEdicion(d);
    setSheetVisible(true);
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: C.bg }} edges={["top"]}>
      <ScrollView className="flex-1" contentContainerClassName="px-4 pb-24">
        <LargeTitle
          title="Deudas"
          trailing={
            <Pressable onPress={abrirNueva} hitSlop={8}>
              <Plus size={22} color={C.blue} />
            </Pressable>
          }
        />

        <TarjetaHero
          etiqueta="Saldo pendiente total (lo que debo)"
          valor={fmt(pasivosTotal, moneda)}
          color={C.red}
        />

        <Section title="Créditos activos">
          {deudas.map((d, i) => (
            <FilaDeuda
              key={d.id}
              deuda={d}
              moneda={moneda}
              last={i === deudas.length - 1}
              onPress={() => abrirEditar(d)}
            />
          ))}
          {deudas.length === 0 && (
            <View className="px-4 py-6">
              <Text className="text-sm text-center" style={{ color: C.textSecondary }}>
                Aún no tienes créditos registrados. Toca + para agregar el primero.
              </Text>
            </View>
          )}
        </Section>

        <Text className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
          Saldo simplificado (cuota × meses restantes, sin interés). Toca un
          crédito para editarlo o eliminarlo.
        </Text>
      </ScrollView>

      {usuario && (
        <DeudaFormSheet
          visible={sheetVisible}
          onClose={() => setSheetVisible(false)}
          onGuardado={() => void cargar()}
          userId={usuario.id}
          moneda={moneda}
          deuda={deudaEnEdicion}
        />
      )}
    </SafeAreaView>
  );
}
