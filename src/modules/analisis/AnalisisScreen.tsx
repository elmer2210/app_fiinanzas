import { useCallback, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { DashPathEffect, matchFont } from "@shopify/react-native-skia";
import { BarGroup, CartesianChart, Line } from "victory-native";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../auth/AuthContext";
import { LargeTitle } from "../../components/LargeTitle";
import { Section } from "../../components/Section";
import { Row } from "../../components/Row";
import { SegmentedControl } from "../../components/SegmentedControl";
import { TarjetaHero } from "../../components/TarjetaHero";
import { TarjetaTotal } from "../../components/TarjetaTotal";
import { fmt } from "../../lib/formato";
import {
  Activo,
  Deuda,
  Movimiento,
  TipoActivo,
  TIPO_ACTIVO_LABEL,
} from "../../lib/modelos";
import { cargarPerfil, listarActivos, listarMovimientos } from "../movimientos/datos";
import { listarDeudas } from "../deudas/datos";
import {
  agruparPorMes,
  ahorroMensualPromedio,
  proyectarPatrimonio,
} from "./datos";

type Vista = "flujo" | "patrimonio";

/** Etiqueta compacta para el eje Y: $1.2k en vez de $1,200.00. */
function etiquetaEje(v: number, moneda: string): string {
  const signo = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  if (abs >= 1000) {
    return `${signo}${moneda}${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  }
  return `${signo}${moneda}${Math.round(abs)}`;
}

/** Leyenda de colores: en móvil no hay tooltip al pasar el cursor. */
function Leyenda({ items }: { items: { color: string; etiqueta: string }[] }) {
  const { C } = useTheme();
  return (
    <View className="flex-row flex-wrap justify-center gap-4 pt-2">
      {items.map((it) => (
        <View key={it.etiqueta} className="flex-row items-center gap-1.5">
          <View
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: it.color }}
          />
          <Text className="text-xs" style={{ color: C.textSecondary }}>
            {it.etiqueta}
          </Text>
        </View>
      ))}
    </View>
  );
}

// Pestaña Análisis (Fase 6): flujo de caja mensual real (barras ingresos vs.
// gastos) y patrimonio con proyección calculada del ritmo de ahorro y las
// cuotas vigentes. El prototipo usaba datos de ejemplo; aquí todo es real.
export function AnalisisScreen() {
  const { C } = useTheme();
  const { usuario } = useAuth();

  const [vista, setVista] = useState<Vista>("flujo");
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [deudas, setDeudas] = useState<Deuda[]>([]);
  const [moneda, setMoneda] = useState("$");

  const cargar = useCallback(async () => {
    if (!usuario) return;
    const [movs, acts, deus, perf] = await Promise.all([
      listarMovimientos(usuario.id),
      listarActivos(usuario.id),
      listarDeudas(usuario.id),
      cargarPerfil(usuario.id),
    ]);
    setMovimientos(movs);
    setActivos(acts);
    setDeudas(deus);
    setMoneda(perf.moneda);
  }, [usuario]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  // Fuentes de las etiquetas de los ejes: Skia necesita una SkFont y matchFont
  // sin familia usa "System" (SF Pro en iPhone), la misma tipografía del resto
  // de la app y sin empaquetar ningún .ttf. Tamaños del prototipo: 11 en X, 10 en Y.
  const fuenteX = useMemo(() => matchFont({ fontSize: 11 }), []);
  const fuenteY = useMemo(() => matchFont({ fontSize: 10 }), []);

  const meses = useMemo(() => agruparPorMes(movimientos), [movimientos]);

  // Techo del gráfico de barras. Va explícito porque el piso también lo va
  // (ver el domain de abajo): si se fija uno solo, victory-native deduce el
  // otro de los datos y vuelve el problema.
  const maxFlujo = useMemo(
    () => Math.max(0, ...meses.map((m) => Math.max(m.ingresos, m.gastos))),
    [meses]
  );

  const totalActivos = activos.reduce((s, a) => s + a.valor_actual, 0);
  const pasivosTotal = deudas.reduce((s, d) => s + d.cuota * d.meses_restantes, 0);
  const patrimonioNeto = totalActivos - pasivosTotal;

  const ritmoAhorro = ahorroMensualPromedio(meses);
  const proyeccion = useMemo(
    () => proyectarPatrimonio(totalActivos, deudas, ritmoAhorro),
    [totalActivos, deudas, ritmoAhorro]
  );

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: C.bg }} edges={["top"]}>
      <ScrollView className="flex-1" contentContainerClassName="px-4 pb-24">
        <LargeTitle title="Análisis" />

        <View className="mb-4">
          <SegmentedControl
            value={vista}
            onChange={setVista}
            options={[
              { value: "flujo", label: "Flujo de caja" },
              { value: "patrimonio", label: "Patrimonio" },
            ]}
          />
        </View>

        {vista === "flujo" ? (
          <>
            {meses.length > 0 ? (
              <View className="rounded-xl p-3 mb-4" style={{ backgroundColor: C.card }}>
                {/* Alto en píxeles, no por clase: si la utilidad no resuelve,
                    el gráfico colapsa a cero sin error visible. */}
                <View style={{ height: 190 }}>
                  <CartesianChart
                    data={meses}
                    xKey="indice"
                    yKeys={["ingresos", "gastos"]}
                    // El eje Y DEBE empezar en 0. victory-native dibuja cada
                    // barra desde yScale(0) (useBarGroupPaths) y recorta el
                    // lienzo a chartBounds: si el piso del eje lo pone el dato
                    // más bajo en vez del cero, esa serie queda pegada al borde
                    // inferior con altura ~0 y desaparece — se veían los
                    // ingresos y no los gastos.
                    domain={{
                      x: [-0.5, Math.max(0.5, meses.length - 0.5)],
                      y: [0, Math.max(1, maxFlujo)],
                    }}
                    domainPadding={{ left: 24, right: 24, top: 16 }}
                    frame={{ lineWidth: 0 }}
                    xAxis={{
                      font: fuenteX,
                      labelColor: C.textSecondary,
                      lineWidth: 0,
                      tickValues: meses.map((m) => m.indice),
                      formatXLabel: (i) => meses[Math.round(Number(i))]?.etiqueta ?? "",
                    }}
                    yAxis={[
                      {
                        font: fuenteY,
                        labelColor: C.textSecondary,
                        lineColor: C.separator,
                        tickCount: 4,
                        formatYLabel: (v) => etiquetaEje(Number(v), moneda),
                      },
                    ]}
                  >
                    {({ points, chartBounds }) => (
                      <BarGroup
                        chartBounds={chartBounds}
                        betweenGroupPadding={0.4}
                        withinGroupPadding={0.2}
                        roundedCorners={{ topLeft: 4, topRight: 4 }}
                      >
                        <BarGroup.Bar points={points.ingresos} color={C.green} />
                        <BarGroup.Bar points={points.gastos} color={C.red} />
                      </BarGroup>
                    )}
                  </CartesianChart>
                </View>
                <Leyenda
                  items={[
                    { color: C.green, etiqueta: "Ingresos" },
                    { color: C.red, etiqueta: "Gastos" },
                  ]}
                />
              </View>
            ) : (
              <Section title="Resumen mensual">
                <View className="px-4 py-6">
                  <Text className="text-sm text-center" style={{ color: C.textSecondary }}>
                    Registra movimientos para ver tu flujo mes a mes.
                  </Text>
                </View>
              </Section>
            )}

            {meses.length > 0 && (
              <>
                <Section title="Resumen mensual">
                  {meses
                    .slice()
                    .reverse()
                    .map((m, i, arr) => {
                      const neto = m.ingresos - m.gastos;
                      return (
                        <Row
                          key={m.clave}
                          label={m.etiqueta}
                          sub={`neto ${fmt(neto, moneda)}`}
                          value={`acum. ${fmt(m.acumulado, moneda)}`}
                          valueColor={C.blue}
                          last={i === arr.length - 1}
                        />
                      );
                    })}
                </Section>
                <Text className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
                  Neto = ingresos − gastos del mes. Acumulado = todo lo que has
                  apartado en ahorros hasta ese mes.
                </Text>
              </>
            )}
          </>
        ) : (
          <>
            <TarjetaHero
              etiqueta="Patrimonio neto hoy"
              valor={fmt(patrimonioNeto, moneda)}
              color={patrimonioNeto >= 0 ? C.green : C.red}
            />

            <View className="flex-row gap-3 mb-4">
              <TarjetaTotal
                etiqueta="Activos (total)"
                valor={fmt(totalActivos, moneda)}
                color={C.green}
                tamano="lg"
              />
              <TarjetaTotal
                etiqueta="Pasivos (deudas)"
                valor={fmt(pasivosTotal, moneda)}
                color={C.red}
                tamano="lg"
              />
            </View>

            <Section title="Desglose de activos">
              {(["fondo", "bien", "inversion"] as TipoActivo[]).map((t, i) => (
                <Row
                  key={t}
                  label={TIPO_ACTIVO_LABEL[t]}
                  value={fmt(
                    activos
                      .filter((a) => a.tipo === t)
                      .reduce((s, a) => s + a.valor_actual, 0),
                    moneda
                  )}
                  valueColor={C.text}
                  last={i === 2}
                />
              ))}
            </Section>

            {totalActivos === 0 && pasivosTotal === 0 ? (
              <Section title="Evolución proyectada">
                <View className="px-4 py-6">
                  <Text className="text-sm text-center" style={{ color: C.textSecondary }}>
                    Registra activos o deudas para ver tu proyección.
                  </Text>
                </View>
              </Section>
            ) : (
              <>
                <View className="rounded-xl p-3 mb-4" style={{ backgroundColor: C.card }}>
                  <Text className="text-xs mb-1 px-1" style={{ color: C.textSecondary }}>
                    Evolución proyectada
                  </Text>
                  <View style={{ height: 170 }}>
                    <CartesianChart
                      data={proyeccion}
                      xKey="indice"
                      yKeys={["activos", "pasivos", "neto"]}
                      domainPadding={{ left: 12, right: 12, top: 16, bottom: 8 }}
                      frame={{ lineWidth: 0 }}
                      xAxis={{
                        font: fuenteX,
                        labelColor: C.textSecondary,
                        lineWidth: 0,
                        tickValues: proyeccion.map((p) => p.indice),
                        formatXLabel: (i) =>
                          proyeccion[Math.round(Number(i))]?.etiqueta ?? "",
                      }}
                      yAxis={[
                        {
                          font: fuenteY,
                          labelColor: C.textSecondary,
                          lineColor: C.separator,
                          tickCount: 4,
                          formatYLabel: (v) => etiquetaEje(Number(v), moneda),
                        },
                      ]}
                    >
                      {({ points }) => (
                        <>
                          <Line
                            points={points.activos}
                            color={C.green}
                            strokeWidth={2.5}
                            curveType="natural"
                          />
                          <Line
                            points={points.pasivos}
                            color={C.red}
                            strokeWidth={2.5}
                            curveType="natural"
                          />
                          {/* Discontinua como en el prototipo: distingue la
                              línea derivada de las dos de datos duros. */}
                          <Line
                            points={points.neto}
                            color={C.blue}
                            strokeWidth={2}
                            curveType="natural"
                          >
                            <DashPathEffect intervals={[4, 3]} />
                          </Line>
                        </>
                      )}
                    </CartesianChart>
                  </View>
                  <Leyenda
                    items={[
                      { color: C.green, etiqueta: "Activos" },
                      { color: C.red, etiqueta: "Pasivos" },
                      { color: C.blue, etiqueta: "Patrimonio neto" },
                    ]}
                  />
                </View>

                <Text className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
                  Proyección a 6 meses con tu ritmo de ahorro actual (
                  {fmt(ritmoAhorro, moneda)}/mes) y las cuotas vigentes. Es
                  normal empezar en negativo con préstamos activos: lo que
                  importa es la tendencia.
                </Text>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
