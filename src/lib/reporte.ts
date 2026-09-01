import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Activo, Deuda, Movimiento } from "./modelos";
import { claveMesDeISO, etiquetaMes } from "./periodo";
import { fmt } from "./formato";
import {
  PresupuestoExtra,
  PresupuestoSueldo,
  presupuestoSugerido,
  tipoIngreso,
} from "./presupuesto";
import { LIGHT } from "../theme/colors";

// Reporte mensual en PDF. Se arma como HTML y lo convierte expo-print, que usa
// el motor de impresión de iOS: no hace falta ninguna librería de PDF.
//
// El reporte NO recalcula nada por su cuenta — usa las mismas funciones que las
// pantallas (presupuestoSugerido, tipoIngreso, claveMesDeISO, fmt), para que lo
// impreso cuadre con lo que se ve en Inicio y Movimientos.

export interface DatosReporte {
  /** Clave "AAAA-MM" del mes a exportar. */
  mes: string;
  movimientos: Movimiento[];
  activos: Activo[];
  deudas: Deuda[];
  moneda: string;
  presupuestoSueldo: PresupuestoSueldo;
  presupuestoExtra: PresupuestoExtra;
}

/** Escapa el texto que escribe el usuario antes de meterlo en el HTML. */
function esc(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** "14 ago" — la fecha ISO se guarda en UTC, se muestra en hora local. */
function diaCorto(iso: string): string {
  const d = new Date(iso);
  const meses = [
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic",
  ];
  return `${d.getDate()} ${meses[d.getMonth()]}`;
}

function suma(movs: Movimiento[]): number {
  return movs.reduce((s, m) => s + m.monto, 0);
}

/**
 * Arma el HTML del reporte. Se deja aparte de la impresión para poder probarlo
 * sin depender de los módulos nativos.
 */
export function htmlReporteMensual(d: DatosReporte): string {
  // El PDF se imprime en papel: siempre con la paleta clara, aunque la app esté
  // en modo oscuro. Un fondo #211D28 gastaría tinta y se leería peor.
  const C = LIGHT;
  const { moneda } = d;

  const delMes = d.movimientos.filter((m) => claveMesDeISO(m.fecha) === d.mes);
  const ingresos = delMes.filter((m) => m.tipo === "ingreso");
  const gastos = delMes.filter((m) => m.tipo === "gasto");
  const ahorros = delMes.filter((m) => m.tipo === "ahorro");

  const ingresosTotal = suma(ingresos);
  const gastosTotal = suma(gastos);
  const ahorroTotal = suma(ahorros);
  const comprometido = gastosTotal + ahorroTotal;
  const disponible = ingresosTotal - comprometido;

  // Mismo reparto real que la comparativa de Inicio.
  const gastoFijo = suma(gastos.filter((m) => m.fijo === 1));
  const gastoGusto = suma(gastos.filter((m) => m.fijo !== 1));
  const sugerido = presupuestoSugerido(
    suma(ingresos.filter((m) => tipoIngreso(m.categoria) === "sueldo")),
    suma(ingresos.filter((m) => tipoIngreso(m.categoria) === "extra")),
    d.presupuestoSueldo,
    d.presupuestoExtra
  );

  const totalActivos = d.activos.reduce((s, a) => s + a.valor_actual, 0);
  const pasivosTotal = d.deudas.reduce(
    (s, x) => s + x.cuota * x.meses_restantes,
    0
  );

  const comparativa = [
    { etiqueta: "Necesidades", real: gastoFijo, plan: sugerido.necesidades, color: C.blue },
    { etiqueta: "Ahorro", real: ahorroTotal, plan: sugerido.ahorro, color: C.purple },
    { etiqueta: "Gustos", real: gastoGusto, plan: sugerido.gustos, color: C.orange },
  ];

  const filasComparativa = comparativa
    .map((c) => {
      const dif = c.real - c.plan;
      // Sobre el plan en Necesidades/Gustos es malo; en Ahorro es bueno.
      const bueno = c.etiqueta === "Ahorro" ? dif >= 0 : dif <= 0;
      const pct = c.plan > 0 ? Math.round((c.real / c.plan) * 100) : 0;
      return `<tr>
        <td><span class="punto" style="background:${c.color}"></span>${c.etiqueta}</td>
        <td class="num">${fmt(c.plan, moneda)}</td>
        <td class="num">${fmt(c.real, moneda)}</td>
        <td class="num">${c.plan > 0 ? `${pct}%` : "—"}</td>
        <td class="num" style="color:${bueno ? C.green : C.red}">
          ${dif >= 0 ? "+" : ""}${fmt(dif, moneda)}
        </td>
      </tr>`;
    })
    .join("");

  const filasMovimientos = delMes.length
    ? delMes
        .map((m) => {
          const signo = m.tipo === "ingreso" ? "+" : m.tipo === "ahorro" ? "→" : "−";
          const color =
            m.tipo === "ingreso" ? C.green : m.tipo === "ahorro" ? C.purple : C.text;
          const clase =
            m.tipo === "gasto"
              ? m.fijo === 1
                ? "Fijo"
                : "Gusto"
              : m.tipo === "ahorro"
                ? "Ahorro"
                : "Ingreso";
          return `<tr>
            <td class="tenue">${diaCorto(m.fecha)}</td>
            <td>${esc(m.descripcion || m.categoria)}${
              m.descripcion
                ? `<div class="tenue peq">${esc(m.categoria)}</div>`
                : ""
            }</td>
            <td class="tenue">${clase}</td>
            <td class="num" style="color:${color}">${signo}${fmt(m.monto, moneda)}</td>
          </tr>`;
        })
        .join("")
    : `<tr><td colspan="4" class="tenue centro">Sin movimientos este mes.</td></tr>`;

  const filasDeudas = d.deudas.length
    ? d.deudas
        .map(
          (x) => `<tr>
            <td>${esc(x.nombre)}</td>
            <td class="tenue">${x.meses_restantes} de ${x.plazo_total} meses</td>
            <td class="num">${fmt(x.cuota, moneda)}</td>
            <td class="num">${fmt(x.cuota * x.meses_restantes, moneda)}</td>
          </tr>`
        )
        .join("")
    : `<tr><td colspan="4" class="tenue centro">Sin deudas registradas.</td></tr>`;

  const emitido = new Date().toLocaleString("es-EC");

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, "SF Pro Text", "Helvetica Neue", sans-serif;
    color: ${C.text};
    background: #FFFFFF;
    margin: 0;
    padding: 32px 28px;
    font-size: 12px;
  }
  h1 { font-size: 24px; margin: 0 0 2px; letter-spacing: -0.4px; }
  h2 {
    font-size: 12px; text-transform: uppercase; letter-spacing: 0.6px;
    color: ${C.textSecondary}; margin: 26px 0 8px; font-weight: 600;
  }
  .tenue { color: ${C.textSecondary}; }
  .peq { font-size: 10px; }
  .centro { text-align: center; }
  .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }

  .resumen { display: flex; gap: 10px; margin-top: 14px; }
  .tarjeta {
    flex: 1; border: 1px solid ${C.separator}; border-radius: 12px;
    padding: 10px 12px; background: ${C.card};
  }
  .tarjeta .rotulo {
    font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;
    color: ${C.textSecondary};
  }
  .tarjeta .valor { font-size: 17px; font-weight: 700; margin-top: 3px; }

  table { width: 100%; border-collapse: collapse; }
  th {
    text-align: left; font-size: 9px; text-transform: uppercase;
    letter-spacing: 0.5px; color: ${C.textSecondary}; font-weight: 600;
    padding: 0 8px 6px 0; border-bottom: 1px solid ${C.separator};
  }
  th.num { text-align: right; }
  td { padding: 7px 8px 7px 0; border-bottom: 1px solid ${C.separator}; vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  .punto {
    display: inline-block; width: 7px; height: 7px; border-radius: 50%;
    margin-right: 6px; vertical-align: middle;
  }
  .pie {
    margin-top: 28px; padding-top: 10px; border-top: 1px solid ${C.separator};
    font-size: 9px; color: ${C.textSecondary};
  }
  /* El detalle puede pasar de página; que no parta una fila por la mitad. */
  tr { page-break-inside: avoid; }
</style></head>
<body>
  <h1>${etiquetaMes(d.mes)}</h1>
  <div class="tenue">Reporte mensual · Finanzas personales</div>

  <div class="resumen">
    <div class="tarjeta">
      <div class="rotulo">Ingresos</div>
      <div class="valor" style="color:${C.green}">${fmt(ingresosTotal, moneda)}</div>
    </div>
    <div class="tarjeta">
      <div class="rotulo">Gastos</div>
      <div class="valor" style="color:${C.red}">${fmt(gastosTotal, moneda)}</div>
    </div>
    <div class="tarjeta">
      <div class="rotulo">Ahorros</div>
      <div class="valor" style="color:${C.purple}">${fmt(ahorroTotal, moneda)}</div>
    </div>
    <div class="tarjeta">
      <div class="rotulo">Disponible</div>
      <div class="valor" style="color:${disponible >= 0 ? C.green : C.red}">
        ${fmt(disponible, moneda)}
      </div>
    </div>
  </div>

  <h2>Presupuesto: plan vs. real</h2>
  <table>
    <thead><tr>
      <th>Categoría</th><th class="num">Sugerido</th><th class="num">Real</th>
      <th class="num">Avance</th><th class="num">Diferencia</th>
    </tr></thead>
    <tbody>${filasComparativa}</tbody>
  </table>

  <h2>Movimientos del mes (${delMes.length})</h2>
  <table>
    <thead><tr>
      <th>Fecha</th><th>Concepto</th><th>Clase</th><th class="num">Monto</th>
    </tr></thead>
    <tbody>${filasMovimientos}</tbody>
  </table>

  <h2>Patrimonio y deudas a la fecha</h2>
  <table>
    <thead><tr>
      <th>Crédito</th><th>Restante</th><th class="num">Cuota</th><th class="num">Saldo</th>
    </tr></thead>
    <tbody>${filasDeudas}</tbody>
  </table>
  <div class="resumen">
    <div class="tarjeta">
      <div class="rotulo">Activos</div>
      <div class="valor" style="color:${C.green}">${fmt(totalActivos, moneda)}</div>
    </div>
    <div class="tarjeta">
      <div class="rotulo">Pasivos</div>
      <div class="valor" style="color:${C.red}">${fmt(pasivosTotal, moneda)}</div>
    </div>
    <div class="tarjeta">
      <div class="rotulo">Patrimonio neto</div>
      <div class="valor" style="color:${
        totalActivos - pasivosTotal >= 0 ? C.green : C.red
      }">${fmt(totalActivos - pasivosTotal, moneda)}</div>
    </div>
  </div>

  <div class="pie">
    Patrimonio y deudas son el estado actual, no del período.
    Saldo de una deuda = cuota × meses restantes (sin interés).
    Generado el ${esc(emitido)}.
  </div>
</body></html>`;
}

/**
 * Genera el PDF del mes y abre la hoja de compartir de iOS (Guardar en
 * Archivos, Mail, AirDrop…). Devuelve false si el teléfono no ofrece compartir.
 */
export async function exportarReporteMensual(d: DatosReporte): Promise<boolean> {
  const { uri } = await Print.printToFileAsync({
    html: htmlReporteMensual(d),
    // Carta en puntos (612 × 792), el default de expo-print; explícito para
    // que el reporte no cambie de tamaño si cambia el default.
    width: 612,
    height: 792,
  });
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle: `Reporte de ${etiquetaMes(d.mes)}`,
  });
  return true;
}
