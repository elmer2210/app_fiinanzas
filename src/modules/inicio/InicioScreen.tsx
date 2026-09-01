import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Plus, Settings } from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";
import { tintaSobrePastel } from "../../theme/colors";
import { useAuth } from "../auth/AuthContext";
import { LargeTitle } from "../../components/LargeTitle";
import { Section } from "../../components/Section";
import { Row } from "../../components/Row";
import { ProgressRing } from "../../components/ProgressRing";
import { BarraProgreso } from "../../components/BarraProgreso";
import { BotonPrimario } from "../../components/BotonPrimario";
import { SelectorMes } from "../../components/SelectorMes";
import { claveMesDeISO, esMesActual, mesActual } from "../../lib/periodo";
import { alRecargarDatos } from "../../lib/eventos";
import { fmt } from "../../lib/formato";
import { estiloActivo } from "../../theme/iconos";
import {
  PRESUPUESTO_EXTRA_DEFAULT,
  PRESUPUESTO_SUELDO_DEFAULT,
  presupuestoSugerido,
  tipoIngreso,
} from "../../lib/presupuesto";
import { Activo, Categoria, Deuda, Movimiento } from "../../lib/modelos";
import { TabsParamList } from "../../navigation/tipos";
import {
  asegurarCategoriasDefault,
  cargarPerfil,
  listarActivos,
  listarCategorias,
  listarMovimientos,
  PerfilPresupuesto,
} from "../movimientos/datos";
import { listarDeudas } from "../deudas/datos";
import { MovimientoFormSheet } from "../movimientos/MovimientoFormSheet";
import { AjustesSheet } from "../ajustes/AjustesSheet";

/** Diámetro del anillo; el marco y el ProgressRing deben compartirlo. */
const TAMANO_ANILLO = 148;

/**
 * Fila del presupuesto sugerido: etiqueta, "real de sugerido" y barra del
 * color de la categoría (Necesidades azul, Ahorro morado, Gustos naranja).
 */
function FilaPresupuesto({
  etiqueta,
  real,
  sugerido,
  color,
  moneda,
  last,
}: {
  etiqueta: string;
  real: number;
  sugerido: number;
  color: string;
  moneda: string;
  last?: boolean;
}) {
  const { C } = useTheme();
  const pct = sugerido ? Math.min(100, (real / sugerido) * 100) : 0;
  return (
    <View
      className="px-4 py-3"
      style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: C.separator }}
    >
      <View className="flex-row justify-between items-baseline mb-1">
        <Text className="text-sm" style={{ color: C.text }}>
          {etiqueta}
        </Text>
        <Text className="text-xs" style={{ color: C.textSecondary }}>
          {fmt(real, moneda)} de {fmt(sugerido, moneda)}
        </Text>
      </View>
      <BarraProgreso pct={pct} color={color} />
    </View>
  );
}

// Inicio (Fase 5): tablero — anillo del disponible del período (decisión de
// Elmer; el prototipo mostraba el fondo principal, que ya tiene barra en
// "Tus fondos"), presupuesto real vs. sugerido, patrimonio neto y fondos.
export function InicioScreen() {
  const { C, oscuro } = useTheme();
  const { usuario } = useAuth();
  const navigation = useNavigation<BottomTabNavigationProp<TabsParamList>>();

  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [deudas, setDeudas] = useState<Deuda[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [perfil, setPerfil] = useState<PerfilPresupuesto>({
    moneda: "$",
    presupuestoSueldo: PRESUPUESTO_SUELDO_DEFAULT,
    presupuestoExtra: PRESUPUESTO_EXTRA_DEFAULT,
  });
  const [ajustesVisible, setAjustesVisible] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [mes, setMes] = useState(mesActual());

  const cargar = useCallback(async () => {
    if (!usuario) return;
    await asegurarCategoriasDefault(usuario.id);
    const [movs, acts, deus, cats, perf] = await Promise.all([
      listarMovimientos(usuario.id),
      listarActivos(usuario.id),
      listarDeudas(usuario.id),
      listarCategorias(usuario.id),
      cargarPerfil(usuario.id),
    ]);
    setMovimientos(movs);
    setActivos(acts);
    setDeudas(deus);
    setCategorias(cats);
    setPerfil(perf);
  }, [usuario]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  // Esta pantalla ya está montada cuando termina una restauración desde la
  // nube, así que no basta con recargar al tomar foco.
  useEffect(() => alRecargarDatos(() => void cargar()), [cargar]);

  // El presupuesto es mensual: todo lo de abajo mira solo el mes elegido.
  const delMes = movimientos.filter((m) => claveMesDeISO(m.fecha) === mes);
  const ingresosTotal = suma(delMes.filter((m) => m.tipo === "ingreso"));
  const gastosTotal = suma(delMes.filter((m) => m.tipo === "gasto"));
  const ahorroTotal = suma(delMes.filter((m) => m.tipo === "ahorro"));
  const comprometido = gastosTotal + ahorroTotal;
  const disponible = ingresosTotal - comprometido;

  // Saldo de la cuenta (decisión de Elmer, 2026-08-19): ingresos − gastos −
  // ahorros, ACUMULADO hasta el final del mes elegido, no solo ese mes.
  //
  // El ahorro SÍ se resta: Elmer lo transfiere de verdad a otra cuenta y no lo
  // toca, así que sale del saldo disponible. Y se acumula porque un saldo
  // arrastra lo que sobró de los meses anteriores; si solo mirara el mes, cada
  // día 1 volvería a empezar de cero y no cuadraría nunca con el banco. Esa
  // acumulación es justamente lo que lo diferencia del anillo, que mide el
  // mismo cálculo pero acotado al período.
  //
  // Las claves "AAAA-MM" se comparan como texto sin peligro: el mes va con
  // cero delante, así que el orden lexicográfico es el cronológico.
  const hastaElMes = movimientos.filter((m) => claveMesDeISO(m.fecha) <= mes);
  const enCuenta =
    suma(hastaElMes.filter((m) => m.tipo === "ingreso")) -
    suma(hastaElMes.filter((m) => m.tipo === "gasto")) -
    suma(hastaElMes.filter((m) => m.tipo === "ahorro"));

  const gastoFijoTotal = suma(
    delMes.filter((m) => m.tipo === "gasto" && m.fijo === 1)
  );
  const gastoGustoTotal = suma(
    delMes.filter((m) => m.tipo === "gasto" && m.fijo !== 1)
  );

  const sueldoIngresos = suma(
    delMes.filter(
      (m) => m.tipo === "ingreso" && tipoIngreso(m.categoria) === "sueldo"
    )
  );
  const extraIngresos = suma(
    delMes.filter(
      (m) => m.tipo === "ingreso" && tipoIngreso(m.categoria) === "extra"
    )
  );
  const sugerido = presupuestoSugerido(
    sueldoIngresos,
    extraIngresos,
    perfil.presupuestoSueldo,
    perfil.presupuestoExtra
  );

  const pasivosTotal = deudas.reduce((s, d) => s + d.cuota * d.meses_restantes, 0);
  const totalActivos = activos.reduce((s, a) => s + a.valor_actual, 0);
  const patrimonioNeto = totalActivos - pasivosTotal;

  const fondos = activos.filter((a) => a.tipo === "fondo");

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: C.bg }} edges={["top"]}>
      <ScrollView className="flex-1" contentContainerClassName="px-4 pb-24">
        <LargeTitle
          title="Inicio"
          trailing={
            <Pressable onPress={() => setAjustesVisible(true)} hitSlop={8}>
              <Settings size={22} color={C.textSecondary} />
            </Pressable>
          }
        />

        <SelectorMes mes={mes} onCambiar={setMes} />

        {/* Anillo del disponible (decisión de Elmer, difiere del prototipo):
            se llena con lo comprometido (gastos + ahorros) sobre los ingresos
            DEL MES elegido; verde mientras queda margen, rojo si se sobregiró. */}
        <View className="items-center py-2">
          <View style={{ width: TAMANO_ANILLO, height: TAMANO_ANILLO }}>
            <ProgressRing
              value={comprometido}
              max={Math.max(ingresosTotal, comprometido)}
              color={disponible >= 0 ? C.green : C.red}
              size={TAMANO_ANILLO}
            />
            <View className="absolute inset-0 items-center justify-center">
              <Text
                className="text-2xl font-bold px-4"
                style={{ color: C.text }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
              >
                {fmt(disponible, perfil.moneda)}
              </Text>
              <Text
                className="text-xs text-center px-6"
                style={{ color: C.textSecondary }}
              >
                Disponible
              </Text>
            </View>
          </View>
          <Text className="text-sm mt-3 text-center" style={{ color: C.textSecondary }}>
            {ingresosTotal === 0 && comprometido === 0
              ? esMesActual(mes)
                ? "Aún no registras movimientos este mes."
                : "Sin movimientos en este mes."
              : `${fmt(comprometido, perfil.moneda)} comprometido de ${fmt(ingresosTotal, perfil.moneda)} ingresados`}
          </Text>
        </View>

        <Section title="En tu cuenta">
          <Row
            label={esMesActual(mes) ? "Saldo hoy" : "Saldo al cierre del mes"}
            sub="Acumulado: ingresos menos gastos y ahorros"
            value={fmt(enCuenta, perfil.moneda)}
            valueColor={enCuenta >= 0 ? C.green : C.red}
            last
          />
        </Section>

        <Section title="Presupuesto sugerido">
          <FilaPresupuesto
            etiqueta="Necesidades"
            real={gastoFijoTotal}
            sugerido={sugerido.necesidades}
            color={C.blue}
            moneda={perfil.moneda}
          />
          <FilaPresupuesto
            etiqueta="Ahorro"
            real={ahorroTotal}
            sugerido={sugerido.ahorro}
            color={C.purple}
            moneda={perfil.moneda}
          />
          <FilaPresupuesto
            etiqueta="Gustos"
            real={gastoGustoTotal}
            sugerido={sugerido.gustos}
            color={C.orange}
            moneda={perfil.moneda}
            last
          />
        </Section>

        <Section title="Patrimonio neto">
          <Row
            label="Hoy"
            value={fmt(patrimonioNeto, perfil.moneda)}
            valueColor={patrimonioNeto >= 0 ? C.green : C.red}
            last
          />
        </Section>

        <Section title="Tus fondos">
          {fondos.map((f, i) => {
            const { Icon, color } = estiloActivo(f, C);
            // Meta alcanzada se decide con el dato crudo (no con el % redondeado),
            // para que Inicio y Patrimonio nunca discrepen.
            const logrado = !!f.meta && f.valor_actual >= f.meta;
            return (
              <Row
                key={f.id}
                icon={<Icon size={15} color="#FFFFFF" />}
                iconBg={color}
                label={f.nombre}
                // Un fondo sin meta no tiene porcentaje que mostrar.
                value={
                  f.meta ? `${Math.round((f.valor_actual / f.meta) * 100)}%` : undefined
                }
                valueColor={logrado ? C.green : color}
                last={i === fondos.length - 1}
                onPress={() => navigation.navigate("Patrimonio")}
              />
            );
          })}
          {fondos.length === 0 && (
            <View className="px-4 py-4">
              <Text className="text-sm text-center" style={{ color: C.textSecondary }}>
                Aún no tienes fondos creados.
              </Text>
            </View>
          )}
        </Section>

        <View className="mb-4">
          <BotonPrimario
            titulo="Nuevo movimiento"
            icono={<Plus size={18} color={tintaSobrePastel(C, oscuro)} />}
            onPress={() => setFormVisible(true)}
          />
        </View>
      </ScrollView>

      {/* Al cerrar Ajustes se recarga: moneda y porcentajes cambian el tablero. */}
      <AjustesSheet
        visible={ajustesVisible}
        onClose={() => {
          setAjustesVisible(false);
          void cargar();
        }}
      />

      {usuario && (
        <MovimientoFormSheet
          visible={formVisible}
          onClose={() => setFormVisible(false)}
          onGuardado={() => void cargar()}
          userId={usuario.id}
          perfil={perfil}
          categorias={categorias}
          activos={activos}
          // Desde Inicio siempre se da de alta; editar es cosa de Movimientos.
          movimiento={null}
        />
      )}
    </SafeAreaView>
  );
}

function suma(movs: Movimiento[]): number {
  return movs.reduce((s, m) => s + m.monto, 0);
}
