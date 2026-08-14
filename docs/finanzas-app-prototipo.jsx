import { useState } from "react";
import {
  Home,
  List,
  CreditCard,
  TrendingUp,
  Plus,
  X,
  Settings,
  Wallet,
  Gift,
  Landmark,
  Utensils,
  Smartphone,
  Car,
  Tag,
  ShieldCheck,
  GraduationCap,
  Plane,
  PiggyBank,
  Package,
} from "lucide-react";
import {
  ComposedChart,
  LineChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

/* ---------- Paletas pastel ---------- */
const LIGHT = {
  bg: "#F8F5FA",
  card: "#FFFFFF",
  text: "#4A4453",
  textSecondary: "#A79FB0",
  separator: "#EFE8F3",
  blue: "#8DB4E0",
  green: "#8FCBA3",
  red: "#E59BA3",
  orange: "#F0BE8B",
  purple: "#BCA3DE",
  teal: "#8FCDD4",
};

const DARK = {
  bg: "#211D28",
  card: "#2D2735",
  text: "#F2EDF6",
  textSecondary: "#A79BB5",
  separator: "#3D3548",
  blue: "#A3C3E8",
  green: "#A6DAB6",
  red: "#EFAFB5",
  orange: "#F5CBA0",
  purple: "#CDB5E8",
  teal: "#A6DEE3",
};

const ICON_MAP = {
  Sueldo: { Icon: Wallet, bg: "#8DB4E0" },
  "Décimo": { Icon: Gift, bg: "#BCA3DE" },
  "Otro ingreso": { Icon: Tag, bg: "#A79FB0" },
  "Crédito 36 meses": { Icon: CreditCard, bg: "#E59BA3" },
  "IESS Quirografario": { Icon: Landmark, bg: "#F0BE8B" },
  "Vivienda/Servicios/Comida": { Icon: Home, bg: "#8DB4E0" },
  "Almuerzo": { Icon: Utensils, bg: "#F0BE8B" },
  "Recarga celular": { Icon: Smartphone, bg: "#8FCBA3" },
  "Transporte": { Icon: Car, bg: "#8FCDD4" },
  "Regalo / Gusto": { Icon: Gift, bg: "#BCA3DE" },
  "Otro gasto": { Icon: Tag, bg: "#A79FB0" },
};
function iconFor(categoria) {
  return ICON_MAP[categoria] || { Icon: Tag, bg: "#A79FB0" };
}

function fondoStyle(nombre) {
  const n = (nombre || "").toLowerCase();
  if (n.includes("emerg")) return { Icon: ShieldCheck, color: "#E59BA3" };
  if (n.includes("educ") || n.includes("estudio") || n.includes("universi")) return { Icon: GraduationCap, color: "#8DB4E0" };
  if (n.includes("vacac") || n.includes("viaje")) return { Icon: Plane, color: "#8FCDD4" };
  if (n.includes("navidad") || n.includes("regal")) return { Icon: Gift, color: "#BCA3DE" };
  return { Icon: PiggyBank, color: "#8FCBA3" };
}

function activoStyle(a) {
  if (!a) return { Icon: Tag, color: "#A79FB0" };
  if (a.tipo === "bien") {
    const cat = (a.categoria || a.nombre || "").toLowerCase();
    if (cat.includes("vehic") || cat.includes("moto") || cat.includes("carro") || cat.includes("auto")) {
      return { Icon: Car, color: "#F0BE8B" };
    }
    if (cat.includes("inmueble") || cat.includes("casa") || cat.includes("depart")) {
      return { Icon: Home, color: "#8DB4E0" };
    }
    return { Icon: Package, color: "#A79FB0" };
  }
  if (a.tipo === "inversion") {
    return { Icon: TrendingUp, color: "#8FCBA3" };
  }
  return fondoStyle(a.nombre);
}

function iconForTransaccion(t, activos) {
  if (t.tipo === "ahorro") {
    const activo = activos.find((a) => a.id === t.activoId);
    const st = activoStyle(activo || { tipo: "fondo", nombre: t.categoria });
    return { Icon: st.Icon, bg: st.color };
  }
  return iconFor(t.categoria);
}

function tipoIngreso(categoria) {
  return categoria === "Sueldo" ? "sueldo" : "extra";
}

const DEFAULT_CATEGORIES = {
  ingreso: ["Sueldo", "Décimo", "Otro ingreso"],
  gasto: [
    "Crédito 36 meses",
    "IESS Quirografario",
    "Vivienda/Servicios/Comida",
    "Almuerzo",
    "Recarga celular",
    "Transporte",
    "Regalo / Gusto",
    "Otro gasto",
  ],
};

const INITIAL_TRANSACTIONS = [
  { id: 1, tipo: "ingreso", categoria: "Sueldo", monto: 700, fijo: true },
  { id: 2, tipo: "ingreso", categoria: "Décimo", monto: 482, fijo: false },
  { id: 3, tipo: "gasto", categoria: "Crédito 36 meses", monto: 190, fijo: true },
  { id: 4, tipo: "gasto", categoria: "IESS Quirografario", monto: 45, fijo: true },
  { id: 5, tipo: "gasto", categoria: "IESS Quirografario", monto: 45, fijo: true },
  { id: 6, tipo: "gasto", categoria: "Vivienda/Servicios/Comida", monto: 150, fijo: true },
  { id: 7, tipo: "gasto", categoria: "Almuerzo", monto: 70, fijo: true },
  { id: 8, tipo: "gasto", categoria: "Recarga celular", monto: 13, fijo: true },
  { id: 9, tipo: "gasto", categoria: "Transporte", monto: 20, fijo: true },
  { id: 10, tipo: "gasto", categoria: "Regalo / Gusto", monto: 40, fijo: false },
];

const INITIAL_DEBTS = [
  { id: 1, nombre: "Crédito personal", plazoTotal: 36, cuota: 190, mesesRestantes: 36 },
  { id: 2, nombre: "IESS Quirografario 1", plazoTotal: 12, cuota: 45, mesesRestantes: 6 },
  { id: 3, nombre: "IESS Quirografario 2", plazoTotal: 36, cuota: 45, mesesRestantes: 36 },
];

// "activos" generaliza fondos de ahorro, bienes (ej. tu moto) e inversiones
const INITIAL_ACTIVOS = [
  { id: 1, tipo: "fondo", nombre: "Fondo de Emergencia", meta: 1800, valorActual: 609 },
  { id: 2, tipo: "fondo", nombre: "Fondo Educativo", meta: 500, valorActual: 0 },
  { id: 3, tipo: "fondo", nombre: "Fondo Vacaciones", meta: 300, valorActual: 0 },
  { id: 4, tipo: "fondo", nombre: "Fondo Navidad", meta: 150, valorActual: 0 },
  { id: 5, tipo: "bien", nombre: "Moto", categoria: "Vehículo", valorActual: 1500 },
];

const PROJECTION = [
  { mes: "Ago", ingresos: 1182, gastos: 573, activosAcum: 609, pasivosAcum: 8730, patrimonioNeto: -8121 },
  { mes: "Sep", ingresos: 700, gastos: 533, activosAcum: 776, pasivosAcum: 8450, patrimonioNeto: -7674 },
  { mes: "Oct", ingresos: 700, gastos: 533, activosAcum: 943, pasivosAcum: 8170, patrimonioNeto: -7227 },
  { mes: "Nov", ingresos: 700, gastos: 533, activosAcum: 1110, pasivosAcum: 7890, patrimonioNeto: -6780 },
  { mes: "Dic", ingresos: 1400, gastos: 593, activosAcum: 1917, pasivosAcum: 7610, patrimonioNeto: -5693 },
];

const TABS = [
  { key: "inicio", label: "Inicio", Icon: Home },
  { key: "movimientos", label: "Movtos.", Icon: List },
  { key: "patrimonio", label: "Patrim.", Icon: PiggyBank },
  { key: "deudas", label: "Deudas", Icon: CreditCard },
  { key: "analisis", label: "Análisis", Icon: TrendingUp },
];

const TIPO_ACTIVO_LABEL = { fondo: "Fondos", bien: "Bienes", inversion: "Inversiones" };

/* ---------- Piezas reutilizables ---------- */

function LargeTitle({ title, C, trailing }) {
  return (
    <div className="flex items-center justify-between pt-1 pb-4">
      <h1 className="text-3xl font-bold" style={{ color: C.text }}>
        {title}
      </h1>
      {trailing}
    </div>
  );
}

function Section({ title, C, children }) {
  return (
    <div className="mb-6">
      {title && (
        <div
          className="text-xs font-semibold uppercase px-4 mb-2"
          style={{ color: C.textSecondary, letterSpacing: "0.04em" }}
        >
          {title}
        </div>
      )}
      <div className="rounded-xl overflow-hidden" style={{ background: C.card }}>
        {children}
      </div>
    </div>
  );
}

function Row({ icon, iconBg, label, sub, value, valueColor, onClick, last, trailing, C }) {
  return (
    <div
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-3"
      style={{
        borderBottom: last ? "none" : `1px solid ${C.separator}`,
        cursor: onClick ? "pointer" : "default",
      }}
    >
      {icon && (
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-sm truncate" style={{ color: C.text }}>
          {label}
        </div>
        {sub && (
          <div className="text-xs" style={{ color: C.textSecondary }}>
            {sub}
          </div>
        )}
      </div>
      {value !== undefined && (
        <div className="text-sm font-medium" style={{ color: valueColor || C.textSecondary }}>
          {value}
        </div>
      )}
      {trailing}
    </div>
  );
}

function ProgressRing({ value, max, color, track, size = 148, stroke = 14 }) {
  const pct = Math.min(1, Math.max(0, max ? value / max : 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct);
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={color}
        strokeWidth={stroke}
        fill="none"
        strokeDasharray={c}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
    </svg>
  );
}

function IOSSwitch({ on, onToggle, color }) {
  return (
    <button
      onClick={onToggle}
      className="w-11 h-6 rounded-full relative flex-shrink-0"
      style={{ background: on ? color : "#D7D2DC", transition: "background 0.2s", border: "none" }}
    >
      <div
        className="w-5 h-5 rounded-full absolute"
        style={{
          background: "#FFFFFF",
          top: 2,
          left: on ? 22 : 2,
          transition: "left 0.2s",
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }}
      />
    </button>
  );
}

function SegmentedControl({ options, value, onChange, C }) {
  return (
    <div className="flex rounded-lg p-1 gap-1" style={{ background: C.bg }}>
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className="flex-1 rounded-md py-1.5 text-sm font-medium"
          style={{
            background: value === opt.value ? C.card : "transparent",
            color: value === opt.value ? C.text : C.textSecondary,
            boxShadow: value === opt.value ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            transition: "all 0.15s",
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function Sheet({ title, onClose, onDone, doneLabel, C, children }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-end" style={{ zIndex: 30 }}>
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.35)" }} onClick={onClose} />
      <div
        className="relative rounded-t-2xl flex flex-col"
        style={{ background: C.bg, maxHeight: "90%", animation: "slideUp 0.25s ease" }}
      >
        <div className="flex justify-center pt-2 pb-1">
          <div className="w-9 h-1 rounded-full" style={{ background: C.separator }} />
        </div>
        <div
          className="flex items-center justify-between px-4 py-2"
          style={{ borderBottom: `1px solid ${C.separator}` }}
        >
          <button onClick={onClose} className="text-base" style={{ color: C.blue }}>
            Cancelar
          </button>
          <span className="text-sm font-semibold" style={{ color: C.text }}>
            {title}
          </span>
          <button onClick={onDone} className="text-base font-semibold" style={{ color: C.blue }}>
            {doneLabel || "Listo"}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
      </div>
    </div>
  );
}

function PctInput({ label, value, onChange, C, last }) {
  return (
    <div
      className="flex items-center justify-between px-4 py-3"
      style={{ borderBottom: last ? "none" : `1px solid ${C.separator}` }}
    >
      <span className="text-sm" style={{ color: C.text }}>
        {label}
      </span>
      <div className="flex items-center gap-1">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          className="w-14 text-sm text-right bg-transparent outline-none"
          style={{ color: C.text }}
        />
        <span className="text-sm" style={{ color: C.textSecondary }}>
          %
        </span>
      </div>
    </div>
  );
}

function FieldBox({ label, C, children }) {
  return (
    <div className="mb-4">
      <div
        className="text-xs font-semibold uppercase mb-2"
        style={{ color: C.textSecondary, letterSpacing: "0.04em" }}
      >
        {label}
      </div>
      {children}
    </div>
  );
}

/* ---------- App principal ---------- */

export default function FinanzasApp() {
  const [dark, setDark] = useState(false);
  const C = dark ? DARK : LIGHT;

  const [moneda, setMoneda] = useState("$");
  const [categorias, setCategorias] = useState(DEFAULT_CATEGORIES);

  const [tab, setTab] = useState("inicio");
  const [analisisView, setAnalisisView] = useState("flujo");
  const [patrimonioView, setPatrimonioView] = useState("fondo");

  const [transacciones, setTransacciones] = useState(INITIAL_TRANSACTIONS);
  const [deudas, setDeudas] = useState(INITIAL_DEBTS);
  const [activos, setActivos] = useState(INITIAL_ACTIVOS);

  const [presupuestoSueldo, setPresupuestoSueldo] = useState({ necesidades: 50, ahorro: 35, gustos: 15 });
  const [presupuestoExtra, setPresupuestoExtra] = useState({ ahorro: 80, gustos: 20 });

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    tipo: "gasto",
    categoria: DEFAULT_CATEGORIES.gasto[0],
    activoId: null,
    monto: "",
    fijo: true,
  });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newCatIngreso, setNewCatIngreso] = useState("");
  const [newCatGasto, setNewCatGasto] = useState("");

  const [activoSheetOpen, setActivoSheetOpen] = useState(false);
  const [editingActivoId, setEditingActivoId] = useState(null);
  const [activoForm, setActivoForm] = useState({ tipo: "fondo", nombre: "", categoria: "", meta: "", valorActual: "", montoInvertido: "" });
  const [aporteActivoMonto, setAporteActivoMonto] = useState("");

  const [deudaSheetOpen, setDeudaSheetOpen] = useState(false);
  const [editingDeudaId, setEditingDeudaId] = useState(null);
  const [deudaForm, setDeudaForm] = useState({ nombre: "", cuota: "", plazoTotal: "", mesesRestantes: "" });

  function fmt(n) {
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n);
    const parts = abs.toFixed(2).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${sign}${moneda}${parts.join(".")}`;
  }

  const ingresosTotal = transacciones.filter((t) => t.tipo === "ingreso").reduce((s, t) => s + t.monto, 0);
  const gastosTotal = transacciones.filter((t) => t.tipo === "gasto").reduce((s, t) => s + t.monto, 0);
  const ahorroTotal = transacciones.filter((t) => t.tipo === "ahorro").reduce((s, t) => s + t.monto, 0);
  const disponible = ingresosTotal - gastosTotal - ahorroTotal;

  const gastoFijoTotal = transacciones.filter((t) => t.tipo === "gasto" && t.fijo).reduce((s, t) => s + t.monto, 0);
  const gastoGustoTotal = transacciones.filter((t) => t.tipo === "gasto" && !t.fijo).reduce((s, t) => s + t.monto, 0);

  const sueldoIngresos = transacciones
    .filter((t) => t.tipo === "ingreso" && tipoIngreso(t.categoria) === "sueldo")
    .reduce((s, t) => s + t.monto, 0);
  const extraIngresos = transacciones
    .filter((t) => t.tipo === "ingreso" && tipoIngreso(t.categoria) === "extra")
    .reduce((s, t) => s + t.monto, 0);

  const sugerido = {
    necesidades: (sueldoIngresos * presupuestoSueldo.necesidades) / 100,
    ahorro: (sueldoIngresos * presupuestoSueldo.ahorro) / 100 + (extraIngresos * presupuestoExtra.ahorro) / 100,
    gustos: (sueldoIngresos * presupuestoSueldo.gustos) / 100 + (extraIngresos * presupuestoExtra.gustos) / 100,
  };

  const sumaSueldo = presupuestoSueldo.necesidades + presupuestoSueldo.ahorro + presupuestoSueldo.gustos;
  const sumaExtra = presupuestoExtra.ahorro + presupuestoExtra.gustos;

  const pasivosTotal = deudas.reduce((s, d) => s + d.cuota * d.mesesRestantes, 0);
  const totalActivos = activos.reduce((s, a) => s + a.valorActual, 0);
  const fondos = activos.filter((a) => a.tipo === "fondo");
  const totalFondos = fondos.reduce((s, a) => s + a.valorActual, 0);
  const patrimonioNeto = totalActivos - pasivosTotal;
  const fondoPrincipal = fondos[0];
  const activosParaAhorro = activos.filter((a) => a.tipo === "fondo" || a.tipo === "inversion");

  const montoNum = Number(form.monto) || 0;
  const reglaActual = form.tipo === "ingreso" ? tipoIngreso(form.categoria) : null;
  const splitActual =
    reglaActual === "sueldo"
      ? {
          Necesidades: (montoNum * presupuestoSueldo.necesidades) / 100,
          Ahorro: (montoNum * presupuestoSueldo.ahorro) / 100,
          Gustos: (montoNum * presupuestoSueldo.gustos) / 100,
        }
      : reglaActual === "extra"
      ? {
          Ahorro: (montoNum * presupuestoExtra.ahorro) / 100,
          Gustos: (montoNum * presupuestoExtra.gustos) / 100,
        }
      : null;

  function openNuevoMovimiento() {
    setForm({
      tipo: "gasto",
      categoria: categorias.gasto[0] || "",
      activoId: activosParaAhorro[0] ? activosParaAhorro[0].id : null,
      monto: "",
      fijo: true,
    });
    setShowForm(true);
  }

  function addTransaccion() {
    if (!form.monto || Number(form.monto) <= 0) return;
    const monto = Number(form.monto);
    if (form.tipo === "ahorro") {
      if (!form.activoId) return;
      const activo = activos.find((a) => a.id === form.activoId);
      if (!activo) return;
      setTransacciones((prev) => [
        ...prev,
        { id: Date.now(), tipo: "ahorro", categoria: activo.nombre, activoId: activo.id, monto },
      ]);
      setActivos((prev) => prev.map((a) => (a.id === form.activoId ? { ...a, valorActual: a.valorActual + monto } : a)));
    } else {
      if (!form.categoria) return;
      setTransacciones((prev) => [
        ...prev,
        { id: Date.now(), tipo: form.tipo, categoria: form.categoria, monto, fijo: form.fijo },
      ]);
    }
    setShowForm(false);
  }

  function openNuevaDeuda() {
    setEditingDeudaId(null);
    setDeudaForm({ nombre: "", cuota: "", plazoTotal: "", mesesRestantes: "" });
    setDeudaSheetOpen(true);
  }

  function openEditarDeuda(d) {
    setEditingDeudaId(d.id);
    setDeudaForm({
      nombre: d.nombre,
      cuota: String(d.cuota),
      plazoTotal: String(d.plazoTotal),
      mesesRestantes: String(d.mesesRestantes),
    });
    setDeudaSheetOpen(true);
  }

  function guardarDeuda() {
    const nombre = deudaForm.nombre.trim();
    const cuota = Number(deudaForm.cuota) || 0;
    const plazoTotal = Number(deudaForm.plazoTotal) || 0;
    let mesesRestantes = Number(deudaForm.mesesRestantes) || 0;
    if (!nombre || cuota <= 0 || plazoTotal <= 0) return;
    if (mesesRestantes > plazoTotal) mesesRestantes = plazoTotal;
    if (mesesRestantes < 0) mesesRestantes = 0;
    if (editingDeudaId === null) {
      setDeudas((prev) => [...prev, { id: Date.now(), nombre, cuota, plazoTotal, mesesRestantes }]);
    } else {
      setDeudas((prev) =>
        prev.map((d) => (d.id === editingDeudaId ? { ...d, nombre, cuota, plazoTotal, mesesRestantes } : d))
      );
    }
    setDeudaSheetOpen(false);
  }

  function eliminarDeuda() {
    setDeudas((prev) => prev.filter((d) => d.id !== editingDeudaId));
    setDeudaSheetOpen(false);
  }

  function addCategoria(tipo) {
    const value = tipo === "ingreso" ? newCatIngreso : newCatGasto;
    const clean = value.trim();
    if (!clean || categorias[tipo].includes(clean)) return;
    setCategorias((prev) => ({ ...prev, [tipo]: [...prev[tipo], clean] }));
    if (tipo === "ingreso") setNewCatIngreso("");
    else setNewCatGasto("");
  }

  function removeCategoria(tipo, cat) {
    setCategorias((prev) => ({ ...prev, [tipo]: prev[tipo].filter((c) => c !== cat) }));
  }

  function openNuevoActivo() {
    setEditingActivoId(null);
    setActivoForm({ tipo: patrimonioView, nombre: "", categoria: "", meta: "", valorActual: "", montoInvertido: "" });
    setAporteActivoMonto("");
    setActivoSheetOpen(true);
  }

  function openEditarActivo(a) {
    setEditingActivoId(a.id);
    setActivoForm({
      tipo: a.tipo,
      nombre: a.nombre,
      categoria: a.categoria || "",
      meta: a.meta != null ? String(a.meta) : "",
      valorActual: String(a.valorActual),
      montoInvertido: a.montoInvertido != null ? String(a.montoInvertido) : "",
    });
    setAporteActivoMonto("");
    setActivoSheetOpen(true);
  }

  function guardarActivo() {
    const nombre = activoForm.nombre.trim();
    if (!nombre) return;
    const tipo = activoForm.tipo;
    const meta = tipo === "fondo" ? Number(activoForm.meta) || 0 : undefined;
    const categoria = tipo !== "fondo" ? activoForm.categoria.trim() : undefined;
    const montoInvertido = tipo === "inversion" ? Number(activoForm.montoInvertido) || 0 : undefined;

    if (editingActivoId === null) {
      const inicial = tipo === "fondo" ? Number(aporteActivoMonto) || 0 : Number(activoForm.valorActual) || 0;
      setActivos((prev) => [
        ...prev,
        { id: Date.now(), tipo, nombre, categoria, meta, valorActual: inicial, montoInvertido },
      ]);
    } else {
      setActivos((prev) =>
        prev.map((a) => {
          if (a.id !== editingActivoId) return a;
          if (tipo === "fondo") {
            const add = Number(aporteActivoMonto) || 0;
            return { ...a, nombre, meta, valorActual: a.valorActual + add };
          }
          return { ...a, nombre, categoria, valorActual: Number(activoForm.valorActual) || 0, montoInvertido };
        })
      );
    }
    setActivoSheetOpen(false);
  }

  function eliminarActivo() {
    setActivos((prev) => prev.filter((a) => a.id !== editingActivoId));
    setActivoSheetOpen(false);
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: "linear-gradient(180deg, #F1EEF6, #E3DEEA)" }}
    >
      <div
        className="flex flex-col p-2"
        style={{ width: 390, height: 800, background: "#2B2731", borderRadius: 54, boxShadow: "0 30px 60px rgba(0,0,0,0.3)" }}
      >
        <div
          className="relative flex-1 flex flex-col overflow-hidden"
          style={{ background: C.bg, borderRadius: 44 }}
        >
          <div className="flex justify-center pt-2">
            <div style={{ width: 100, height: 26, background: "#2B2731", borderRadius: 20 }} />
          </div>

          <div
            className="flex items-center justify-between px-7 pt-1 pb-2 text-xs font-semibold"
            style={{ color: C.text }}
          >
            <span>9:41</span>
            <span> </span>
          </div>

          <div className="flex-1 overflow-y-auto px-4" key={tab} style={{ animation: "fadeIn 0.2s ease" }}>
            {tab === "inicio" && (
              <>
                <LargeTitle
                  title="Inicio"
                  C={C}
                  trailing={
                    <button onClick={() => setSettingsOpen(true)}>
                      <Settings size={22} color={C.textSecondary} />
                    </button>
                  }
                />

                {fondoPrincipal ? (
                  <div className="flex flex-col items-center py-2">
                    <div className="relative" style={{ width: 148, height: 148 }}>
                      <ProgressRing
                        value={fondoPrincipal.valorActual}
                        max={fondoPrincipal.meta}
                        color={activoStyle(fondoPrincipal).color}
                        track={C.separator}
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold" style={{ color: C.text }}>
                          {fondoPrincipal.meta ? Math.round((fondoPrincipal.valorActual / fondoPrincipal.meta) * 100) : 0}%
                        </span>
                        <span className="text-xs text-center px-6" style={{ color: C.textSecondary }}>
                          {fondoPrincipal.nombre}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm mt-3" style={{ color: C.textSecondary }}>
                      {fmt(fondoPrincipal.valorActual)} de {fmt(fondoPrincipal.meta)}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-center py-6" style={{ color: C.textSecondary }}>
                    Crea tu primer fondo en la pestaña Patrimonio.
                  </div>
                )}

                <Section C={C}>
                  <Row
                    C={C}
                    label="Disponible este mes"
                    value={fmt(disponible)}
                    valueColor={disponible >= 0 ? C.green : C.red}
                    last
                  />
                </Section>

                <Section C={C} title="Presupuesto sugerido">
                  {[
                    { label: "Necesidades", sugerido: sugerido.necesidades, real: gastoFijoTotal, color: C.blue },
                    { label: "Ahorro", sugerido: sugerido.ahorro, real: ahorroTotal, color: C.purple },
                    { label: "Gustos", sugerido: sugerido.gustos, real: gastoGustoTotal, color: C.orange },
                  ].map((row, i, arr) => {
                    const pct = row.sugerido ? Math.min(100, (row.real / row.sugerido) * 100) : 0;
                    return (
                      <div
                        key={row.label}
                        className="px-4 py-3"
                        style={{ borderBottom: i === arr.length - 1 ? "none" : `1px solid ${C.separator}` }}
                      >
                        <div className="flex justify-between items-baseline mb-1">
                          <span className="text-sm" style={{ color: C.text }}>
                            {row.label}
                          </span>
                          <span className="text-xs" style={{ color: C.textSecondary }}>
                            {fmt(row.real)} de {fmt(row.sugerido)}
                          </span>
                        </div>
                        <div className="rounded-full overflow-hidden" style={{ background: C.separator, height: 6 }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: "100%",
                              background: row.color,
                              borderRadius: 999,
                              transition: "width 0.5s",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </Section>

                <Section C={C} title="Patrimonio neto">
                  <Row
                    C={C}
                    label="Hoy"
                    value={fmt(patrimonioNeto)}
                    valueColor={patrimonioNeto >= 0 ? C.green : C.red}
                    last
                  />
                </Section>

                <Section C={C} title="Tus fondos">
                  {fondos.map((f, i) => {
                    const { Icon, color } = activoStyle(f);
                    const pct = f.meta ? Math.round((f.valorActual / f.meta) * 100) : 0;
                    return (
                      <Row
                        key={f.id}
                        C={C}
                        icon={<Icon size={15} color="#FFFFFF" />}
                        iconBg={color}
                        label={f.nombre}
                        value={`${pct}%`}
                        valueColor={color}
                        last={i === fondos.length - 1}
                        onClick={() => setTab("patrimonio")}
                      />
                    );
                  })}
                  {!fondos.length && (
                    <div className="px-4 py-4 text-center text-sm" style={{ color: C.textSecondary }}>
                      Aún no tienes fondos creados.
                    </div>
                  )}
                </Section>

                <button
                  onClick={openNuevoMovimiento}
                  className="w-full mb-4 rounded-xl py-3 flex items-center justify-center gap-2 font-semibold"
                  style={{ background: C.blue, color: C.text }}
                >
                  <Plus size={18} /> Nuevo movimiento
                </button>
              </>
            )}

            {tab === "movimientos" && (
              <>
                <LargeTitle
                  title="Movimientos"
                  C={C}
                  trailing={
                    <button onClick={openNuevoMovimiento}>
                      <Plus size={22} color={C.blue} />
                    </button>
                  }
                />

                <div className="flex gap-2 mb-4">
                  <div className="flex-1 rounded-xl p-3" style={{ background: C.card }}>
                    <div className="text-xs" style={{ color: C.textSecondary }}>
                      Ingresos
                    </div>
                    <div className="text-base font-bold" style={{ color: C.green }}>
                      {fmt(ingresosTotal)}
                    </div>
                  </div>
                  <div className="flex-1 rounded-xl p-3" style={{ background: C.card }}>
                    <div className="text-xs" style={{ color: C.textSecondary }}>
                      Gastos
                    </div>
                    <div className="text-base font-bold" style={{ color: C.red }}>
                      {fmt(gastosTotal)}
                    </div>
                  </div>
                  <div className="flex-1 rounded-xl p-3" style={{ background: C.card }}>
                    <div className="text-xs" style={{ color: C.textSecondary }}>
                      Ahorros
                    </div>
                    <div className="text-base font-bold" style={{ color: C.purple }}>
                      {fmt(ahorroTotal)}
                    </div>
                  </div>
                </div>

                <Section C={C} title={`${transacciones.length} movimientos`}>
                  {transacciones
                    .slice()
                    .reverse()
                    .map((t, i, arr) => {
                      const { Icon, bg } = iconForTransaccion(t, activos);
                      const sign = t.tipo === "ingreso" ? "+" : t.tipo === "ahorro" ? "→" : "-";
                      const valueColor = t.tipo === "ingreso" ? C.green : t.tipo === "ahorro" ? C.purple : C.text;
                      const sub = t.tipo === "gasto" ? (t.fijo ? "Fijo" : "Gusto") : t.tipo === "ahorro" ? "Ahorro" : "Ingreso";
                      return (
                        <Row
                          key={t.id}
                          C={C}
                          icon={<Icon size={15} color="#FFFFFF" />}
                          iconBg={bg}
                          label={t.categoria}
                          sub={sub}
                          value={`${sign}${fmt(t.monto)}`}
                          valueColor={valueColor}
                          last={i === arr.length - 1}
                        />
                      );
                    })}
                </Section>
              </>
            )}

            {tab === "patrimonio" && (
              <>
                <LargeTitle
                  title="Patrimonio"
                  C={C}
                  trailing={
                    <button onClick={openNuevoActivo}>
                      <Plus size={22} color={C.blue} />
                    </button>
                  }
                />

                <div className="mb-4">
                  <SegmentedControl
                    C={C}
                    value={patrimonioView}
                    onChange={setPatrimonioView}
                    options={[
                      { value: "fondo", label: "Fondos" },
                      { value: "bien", label: "Bienes" },
                      { value: "inversion", label: "Inversiones" },
                    ]}
                  />
                </div>

                <div className="rounded-xl p-4 mb-4 text-center" style={{ background: C.card }}>
                  <div
                    className="text-xs uppercase font-semibold"
                    style={{ color: C.textSecondary, letterSpacing: "0.04em" }}
                  >
                    Total en {TIPO_ACTIVO_LABEL[patrimonioView].toLowerCase()}
                  </div>
                  <div className="text-3xl font-bold mt-1" style={{ color: C.green }}>
                    {fmt(activos.filter((a) => a.tipo === patrimonioView).reduce((s, a) => s + a.valorActual, 0))}
                  </div>
                </div>

                <Section C={C} title={TIPO_ACTIVO_LABEL[patrimonioView]}>
                  {activos
                    .filter((a) => a.tipo === patrimonioView)
                    .map((a, i, arr) => {
                      const { Icon, color } = activoStyle(a);
                      const esFondo = a.tipo === "fondo";
                      const esInversion = a.tipo === "inversion";
                      const pct = esFondo && a.meta ? Math.min(100, (a.valorActual / a.meta) * 100) : null;
                      const ganancia = esInversion ? a.valorActual - (a.montoInvertido || 0) : null;
                      const gananciaPct = esInversion && a.montoInvertido ? (ganancia / a.montoInvertido) * 100 : null;
                      return (
                        <div
                          key={a.id}
                          onClick={() => openEditarActivo(a)}
                          className="px-4 py-3"
                          style={{
                            borderBottom: i === arr.length - 1 ? "none" : `1px solid ${C.separator}`,
                            cursor: "pointer",
                          }}
                        >
                          <div className="flex items-center gap-3 mb-1">
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                              style={{ background: color }}
                            >
                              <Icon size={17} color="#FFFFFF" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium" style={{ color: C.text }}>
                                {a.nombre}
                              </div>
                              <div className="text-xs" style={{ color: C.textSecondary }}>
                                {esFondo ? `${fmt(a.valorActual)} de ${fmt(a.meta)}` : a.categoria || fmt(a.valorActual)}
                              </div>
                            </div>
                            <div className="text-right">
                              {esFondo && pct !== null && (
                                <span className="text-sm font-semibold" style={{ color }}>
                                  {Math.round(pct)}%
                                </span>
                              )}
                              {!esFondo && (
                                <span className="text-sm font-semibold" style={{ color: C.text }}>
                                  {fmt(a.valorActual)}
                                </span>
                              )}
                            </div>
                          </div>
                          {esFondo && pct !== null && (
                            <div className="rounded-full overflow-hidden" style={{ background: C.separator, height: 6 }}>
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: "100%",
                                  background: color,
                                  borderRadius: 999,
                                  transition: "width 0.5s",
                                }}
                              />
                            </div>
                          )}
                          {esInversion && a.montoInvertido ? (
                            <div className="text-xs font-medium" style={{ color: ganancia >= 0 ? C.green : C.red }}>
                              {ganancia >= 0 ? "+" : ""}
                              {fmt(ganancia)} ({gananciaPct >= 0 ? "+" : ""}
                              {gananciaPct.toFixed(1)}%) vs. {fmt(a.montoInvertido)} invertido
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  {!activos.filter((a) => a.tipo === patrimonioView).length && (
                    <div className="px-4 py-6 text-center text-sm" style={{ color: C.textSecondary }}>
                      {patrimonioView === "fondo" && "Aún no tienes fondos. Toca + para crear el primero."}
                      {patrimonioView === "bien" && "Aún no tienes bienes registrados. Toca + para agregar uno."}
                      {patrimonioView === "inversion" &&
                        "Aún no tienes inversiones registradas. Toca + cuando empieces a invertir."}
                    </div>
                  )}
                </Section>
                <div className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
                  Toca un elemento para editarlo, actualizar su valor o eliminarlo.
                </div>
              </>
            )}

            {tab === "deudas" && (
              <>
                <LargeTitle
                  title="Deudas"
                  C={C}
                  trailing={
                    <button onClick={openNuevaDeuda}>
                      <Plus size={22} color={C.blue} />
                    </button>
                  }
                />

                <div className="rounded-xl p-4 mb-4 text-center" style={{ background: C.card }}>
                  <div
                    className="text-xs uppercase font-semibold"
                    style={{ color: C.textSecondary, letterSpacing: "0.04em" }}
                  >
                    Saldo pendiente total (lo que debo)
                  </div>
                  <div className="text-3xl font-bold mt-1" style={{ color: C.red }}>
                    {fmt(pasivosTotal)}
                  </div>
                </div>

                <Section C={C} title="Créditos activos">
                  {deudas.map((d, i) => {
                    const pagados = d.plazoTotal - d.mesesRestantes;
                    return (
                      <div
                        key={d.id}
                        onClick={() => openEditarDeuda(d)}
                        className="px-4 py-3"
                        style={{
                          borderBottom: i === deudas.length - 1 ? "none" : `1px solid ${C.separator}`,
                          cursor: "pointer",
                        }}
                      >
                        <div className="flex justify-between items-baseline mb-1">
                          <span className="text-sm font-medium" style={{ color: C.text }}>
                            {d.nombre}
                          </span>
                          <span className="text-xs" style={{ color: C.textSecondary }}>
                            {fmt(d.cuota)}/mes
                          </span>
                        </div>
                        <div
                          className="rounded-full overflow-hidden mb-2"
                          style={{ background: C.separator, height: 6 }}
                        >
                          <div
                            style={{
                              width: `${(pagados / d.plazoTotal) * 100}%`,
                              height: "100%",
                              background: C.orange,
                              borderRadius: 999,
                              transition: "width 0.5s",
                            }}
                          />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs" style={{ color: C.textSecondary }}>
                            {pagados} de {d.plazoTotal} meses pagados ({d.mesesRestantes} restantes)
                          </span>
                        </div>
                        <div className="text-xs font-semibold mt-1" style={{ color: C.red }}>
                          Saldo: {fmt(d.cuota * d.mesesRestantes)}
                        </div>
                      </div>
                    );
                  })}
                  {!deudas.length && (
                    <div className="px-4 py-6 text-center text-sm" style={{ color: C.textSecondary }}>
                      Aún no tienes créditos registrados. Toca + para agregar el primero.
                    </div>
                  )}
                </Section>

                <div className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
                  Saldo simplificado (cuota × meses restantes, sin interés). Toca un crédito para editarlo o eliminarlo.
                </div>
              </>
            )}

            {tab === "analisis" && (
              <>
                <LargeTitle title="Análisis" C={C} />

                <div className="mb-4">
                  <SegmentedControl
                    C={C}
                    value={analisisView}
                    onChange={setAnalisisView}
                    options={[
                      { value: "flujo", label: "Flujo de caja" },
                      { value: "patrimonio", label: "Patrimonio" },
                    ]}
                  />
                </div>

                {analisisView === "flujo" && (
                  <>
                    <div className="rounded-xl p-3 mb-4" style={{ background: C.card }}>
                      <ResponsiveContainer width="100%" height={190}>
                        <ComposedChart data={PROJECTION}>
                          <CartesianGrid stroke={C.separator} vertical={false} />
                          <XAxis dataKey="mes" stroke={C.textSecondary} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis stroke={C.textSecondary} tick={{ fontSize: 10 }} width={38} axisLine={false} tickLine={false} />
                          <Tooltip
                            formatter={(v) => fmt(v)}
                            contentStyle={{ background: C.card, border: `1px solid ${C.separator}`, borderRadius: 8 }}
                          />
                          <Bar dataKey="ingresos" fill={C.green} radius={[4, 4, 0, 0]} />
                          <Bar dataKey="gastos" fill={C.red} radius={[4, 4, 0, 0]} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>

                    <Section C={C} title="Proyección mensual">
                      {PROJECTION.map((p, i) => (
                        <Row
                          key={p.mes}
                          C={C}
                          label={p.mes}
                          sub={`neto ${fmt(p.ingresos - p.gastos)}`}
                          value={`acum. ${fmt(p.activosAcum)}`}
                          valueColor={C.blue}
                          last={i === PROJECTION.length - 1}
                        />
                      ))}
                    </Section>
                    <div className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
                      Proyección de ejemplo según tu ritmo actual de ahorro + décimos.
                    </div>
                  </>
                )}

                {analisisView === "patrimonio" && (
                  <>
                    <div className="rounded-xl p-4 mb-4 text-center" style={{ background: C.card }}>
                      <div
                        className="text-xs uppercase font-semibold"
                        style={{ color: C.textSecondary, letterSpacing: "0.04em" }}
                      >
                        Patrimonio neto hoy
                      </div>
                      <div className="text-3xl font-bold mt-1" style={{ color: patrimonioNeto >= 0 ? C.green : C.red }}>
                        {fmt(patrimonioNeto)}
                      </div>
                    </div>

                    <div className="flex gap-3 mb-4">
                      <div className="flex-1 rounded-xl p-3" style={{ background: C.card }}>
                        <div className="text-xs" style={{ color: C.textSecondary }}>
                          Activos (total)
                        </div>
                        <div className="text-lg font-bold" style={{ color: C.green }}>
                          {fmt(totalActivos)}
                        </div>
                      </div>
                      <div className="flex-1 rounded-xl p-3" style={{ background: C.card }}>
                        <div className="text-xs" style={{ color: C.textSecondary }}>
                          Pasivos (deudas)
                        </div>
                        <div className="text-lg font-bold" style={{ color: C.red }}>
                          {fmt(pasivosTotal)}
                        </div>
                      </div>
                    </div>

                    <Section C={C} title="Desglose de activos">
                      {["fondo", "bien", "inversion"].map((t, i) => (
                        <Row
                          key={t}
                          C={C}
                          label={TIPO_ACTIVO_LABEL[t]}
                          value={fmt(activos.filter((a) => a.tipo === t).reduce((s, a) => s + a.valorActual, 0))}
                          valueColor={C.text}
                          last={i === 2}
                        />
                      ))}
                    </Section>

                    <div className="rounded-xl p-3 mb-4" style={{ background: C.card }}>
                      <div className="text-xs mb-1 px-1" style={{ color: C.textSecondary }}>
                        Evolución proyectada
                      </div>
                      <ResponsiveContainer width="100%" height={170}>
                        <LineChart data={PROJECTION}>
                          <CartesianGrid stroke={C.separator} vertical={false} />
                          <XAxis dataKey="mes" stroke={C.textSecondary} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis stroke={C.textSecondary} tick={{ fontSize: 10 }} width={42} axisLine={false} tickLine={false} />
                          <Tooltip
                            formatter={(v) => fmt(v)}
                            contentStyle={{ background: C.card, border: `1px solid ${C.separator}`, borderRadius: 8 }}
                          />
                          <Line type="monotone" dataKey="activosAcum" stroke={C.green} strokeWidth={2.5} dot={false} />
                          <Line type="monotone" dataKey="pasivosAcum" stroke={C.red} strokeWidth={2.5} dot={false} />
                          <Line
                            type="monotone"
                            dataKey="patrimonioNeto"
                            stroke={C.blue}
                            strokeWidth={2}
                            strokeDasharray="4 3"
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="text-xs px-1 mb-4" style={{ color: C.textSecondary }}>
                      Es normal empezar en negativo con préstamos activos. Lo que importa es la tendencia.
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          <div
            className="flex justify-around items-center pt-2 pb-2"
            style={{ background: C.card, borderTop: `1px solid ${C.separator}` }}
          >
            {TABS.map(({ key, label, Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className="flex flex-col items-center gap-0.5 px-2 py-1"
              >
                <Icon size={21} strokeWidth={tab === key ? 2.4 : 1.8} color={tab === key ? C.blue : C.textSecondary} />
                <span
                  className="text-xs"
                  style={{ color: tab === key ? C.blue : C.textSecondary, fontWeight: tab === key ? 600 : 400 }}
                >
                  {label}
                </span>
              </button>
            ))}
          </div>

          {showForm && (
            <Sheet
              title="Nuevo movimiento"
              C={C}
              onClose={() => setShowForm(false)}
              onDone={addTransaccion}
              doneLabel="Guardar"
            >
              <SegmentedControl
                C={C}
                value={form.tipo}
                onChange={(v) =>
                  setForm({
                    tipo: v,
                    categoria: v !== "ahorro" ? categorias[v][0] || "" : "",
                    activoId: v === "ahorro" ? (activosParaAhorro[0] ? activosParaAhorro[0].id : null) : null,
                    monto: form.monto,
                    fijo: true,
                  })
                }
                options={[
                  { value: "gasto", label: "Gasto" },
                  { value: "ingreso", label: "Ingreso" },
                  { value: "ahorro", label: "Ahorro" },
                ]}
              />

              <div className="flex items-center justify-center py-5">
                <span className="text-3xl font-semibold mr-1" style={{ color: C.textSecondary }}>
                  {moneda}
                </span>
                <input
                  type="number"
                  value={form.monto}
                  onChange={(e) => setForm({ ...form, monto: e.target.value })}
                  placeholder="0.00"
                  autoFocus
                  className="text-4xl font-bold bg-transparent outline-none text-center"
                  style={{ color: C.text, width: 160 }}
                />
              </div>

              <div
                className="text-xs font-semibold uppercase mb-2"
                style={{ color: C.textSecondary, letterSpacing: "0.04em" }}
              >
                {form.tipo === "ahorro" ? "Fondo o inversión destino" : "Categoría"}
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {form.tipo === "ahorro"
                  ? activosParaAhorro.length
                    ? activosParaAhorro.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => setForm({ ...form, activoId: a.id })}
                          className="px-3 py-1.5 rounded-full text-sm font-medium"
                          style={{
                            background: form.activoId === a.id ? C.purple : C.card,
                            color: C.text,
                            border: `1px solid ${form.activoId === a.id ? C.purple : C.separator}`,
                          }}
                        >
                          {a.nombre}
                        </button>
                      ))
                    : (
                        <span className="text-sm" style={{ color: C.textSecondary }}>
                          Crea un fondo o inversión primero en la pestaña Patrimonio
                        </span>
                      )
                  : categorias[form.tipo].length
                  ? categorias[form.tipo].map((c) => (
                      <button
                        key={c}
                        onClick={() => setForm({ ...form, categoria: c })}
                        className="px-3 py-1.5 rounded-full text-sm font-medium"
                        style={{
                          background: form.categoria === c ? C.blue : C.card,
                          color: C.text,
                          border: `1px solid ${form.categoria === c ? C.blue : C.separator}`,
                        }}
                      >
                        {c}
                      </button>
                    ))
                  : (
                      <span className="text-sm" style={{ color: C.textSecondary }}>
                        Agrega categorías en Ajustes
                      </span>
                    )}
              </div>

              {form.tipo === "ingreso" && montoNum > 0 && splitActual && (
                <div className="rounded-xl p-4 mb-4" style={{ background: C.card }}>
                  <div
                    className="text-xs font-semibold uppercase mb-2"
                    style={{ color: C.textSecondary, letterSpacing: "0.04em" }}
                  >
                    Tu plan para este ingreso ({reglaActual === "sueldo" ? "regla sueldo" : "regla ingreso extra"})
                  </div>
                  {Object.entries(splitActual).map(([label, val]) => (
                    <div key={label} className="flex justify-between text-sm py-1">
                      <span style={{ color: C.textSecondary }}>{label}</span>
                      <span style={{ color: C.text, fontWeight: 600 }}>{fmt(val)}</span>
                    </div>
                  ))}
                </div>
              )}

              {form.tipo === "gasto" && (
                <div className="flex items-center justify-between rounded-xl px-4 py-3" style={{ background: C.card }}>
                  <span className="text-sm" style={{ color: C.text }}>
                    Es un gasto fijo / necesario
                  </span>
                  <IOSSwitch on={form.fijo} onToggle={() => setForm({ ...form, fijo: !form.fijo })} color={C.green} />
                </div>
              )}
            </Sheet>
          )}

          {activoSheetOpen && (
            <Sheet
              title={editingActivoId === null ? "Nuevo activo" : "Editar activo"}
              C={C}
              onClose={() => setActivoSheetOpen(false)}
              onDone={guardarActivo}
              doneLabel="Guardar"
            >
              {editingActivoId === null && (
                <div className="mb-4">
                  <SegmentedControl
                    C={C}
                    value={activoForm.tipo}
                    onChange={(v) => setActivoForm({ ...activoForm, tipo: v })}
                    options={[
                      { value: "fondo", label: "Fondo" },
                      { value: "bien", label: "Bien" },
                      { value: "inversion", label: "Inversión" },
                    ]}
                  />
                </div>
              )}

              <FieldBox label="Nombre" C={C}>
                <input
                  value={activoForm.nombre}
                  onChange={(e) => setActivoForm({ ...activoForm, nombre: e.target.value })}
                  placeholder={activoForm.tipo === "fondo" ? "Ej. Fondo Vacaciones" : activoForm.tipo === "bien" ? "Ej. Moto" : "Ej. Acciones Apple"}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: C.card, color: C.text }}
                />
              </FieldBox>

              {activoForm.tipo !== "fondo" && (
                <FieldBox label="Categoría (opcional)" C={C}>
                  <input
                    value={activoForm.categoria}
                    onChange={(e) => setActivoForm({ ...activoForm, categoria: e.target.value })}
                    placeholder={activoForm.tipo === "bien" ? "Ej. Vehículo, Inmueble" : "Ej. Acciones, Fondo indexado"}
                    className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                    style={{ background: C.card, color: C.text }}
                  />
                </FieldBox>
              )}

              {activoForm.tipo === "fondo" && (
                <FieldBox label="Meta" C={C}>
                  <div className="flex items-center rounded-xl px-4 py-3" style={{ background: C.card }}>
                    <span className="mr-1" style={{ color: C.textSecondary }}>
                      {moneda}
                    </span>
                    <input
                      type="number"
                      value={activoForm.meta}
                      onChange={(e) => setActivoForm({ ...activoForm, meta: e.target.value })}
                      placeholder="0"
                      className="flex-1 bg-transparent outline-none text-sm"
                      style={{ color: C.text }}
                    />
                  </div>
                </FieldBox>
              )}

              {activoForm.tipo === "fondo" ? (
                <FieldBox label={editingActivoId === null ? "Monto inicial (opcional)" : "Aportar ahora (opcional)"} C={C}>
                  <div className="flex items-center rounded-xl px-4 py-3" style={{ background: C.card }}>
                    <span className="mr-1" style={{ color: C.textSecondary }}>
                      {moneda}
                    </span>
                    <input
                      type="number"
                      value={aporteActivoMonto}
                      onChange={(e) => setAporteActivoMonto(e.target.value)}
                      placeholder="0.00"
                      className="flex-1 bg-transparent outline-none text-sm"
                      style={{ color: C.text }}
                    />
                  </div>
                </FieldBox>
              ) : (
                <FieldBox label="Valor actual" C={C}>
                  <div className="flex items-center rounded-xl px-4 py-3" style={{ background: C.card }}>
                    <span className="mr-1" style={{ color: C.textSecondary }}>
                      {moneda}
                    </span>
                    <input
                      type="number"
                      value={activoForm.valorActual}
                      onChange={(e) => setActivoForm({ ...activoForm, valorActual: e.target.value })}
                      placeholder="0.00"
                      className="flex-1 bg-transparent outline-none text-sm"
                      style={{ color: C.text }}
                    />
                  </div>
                </FieldBox>
              )}

              {activoForm.tipo === "inversion" && (
                <FieldBox label="Monto invertido (para calcular ganancia/pérdida)" C={C}>
                  <div className="flex items-center rounded-xl px-4 py-3" style={{ background: C.card }}>
                    <span className="mr-1" style={{ color: C.textSecondary }}>
                      {moneda}
                    </span>
                    <input
                      type="number"
                      value={activoForm.montoInvertido}
                      onChange={(e) => setActivoForm({ ...activoForm, montoInvertido: e.target.value })}
                      placeholder="0.00"
                      className="flex-1 bg-transparent outline-none text-sm"
                      style={{ color: C.text }}
                    />
                  </div>
                </FieldBox>
              )}

              {editingActivoId !== null && (
                <button
                  onClick={eliminarActivo}
                  className="w-full mt-2 rounded-xl py-3 text-sm font-semibold"
                  style={{ background: C.card, color: C.red }}
                >
                  Eliminar
                </button>
              )}
            </Sheet>
          )}

          {deudaSheetOpen && (
            <Sheet
              title={editingDeudaId === null ? "Nuevo crédito" : "Editar crédito"}
              C={C}
              onClose={() => setDeudaSheetOpen(false)}
              onDone={guardarDeuda}
              doneLabel="Guardar"
            >
              <FieldBox label="Nombre" C={C}>
                <input
                  value={deudaForm.nombre}
                  onChange={(e) => setDeudaForm({ ...deudaForm, nombre: e.target.value })}
                  placeholder="Ej. Crédito personal, IESS Quirografario"
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: C.card, color: C.text }}
                />
              </FieldBox>

              <FieldBox label="Cuota mensual" C={C}>
                <div className="flex items-center rounded-xl px-4 py-3" style={{ background: C.card }}>
                  <span className="mr-1" style={{ color: C.textSecondary }}>
                    {moneda}
                  </span>
                  <input
                    type="number"
                    value={deudaForm.cuota}
                    onChange={(e) => setDeudaForm({ ...deudaForm, cuota: e.target.value })}
                    placeholder="0.00"
                    className="flex-1 bg-transparent outline-none text-sm"
                    style={{ color: C.text }}
                  />
                </div>
              </FieldBox>

              <FieldBox label="Plazo total (meses)" C={C}>
                <input
                  type="number"
                  value={deudaForm.plazoTotal}
                  onChange={(e) => setDeudaForm({ ...deudaForm, plazoTotal: e.target.value })}
                  placeholder="Ej. 36"
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: C.card, color: C.text }}
                />
              </FieldBox>

              <FieldBox label="Meses restantes" C={C}>
                <input
                  type="number"
                  value={deudaForm.mesesRestantes}
                  onChange={(e) => setDeudaForm({ ...deudaForm, mesesRestantes: e.target.value })}
                  placeholder="Ej. 30"
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: C.card, color: C.text }}
                />
              </FieldBox>

              {editingDeudaId !== null && (
                <button
                  onClick={eliminarDeuda}
                  className="w-full mt-2 rounded-xl py-3 text-sm font-semibold"
                  style={{ background: C.card, color: C.red }}
                >
                  Eliminar
                </button>
              )}
            </Sheet>
          )}

          {settingsOpen && (
            <Sheet
              title="Ajustes"
              C={C}
              onClose={() => setSettingsOpen(false)}
              onDone={() => setSettingsOpen(false)}
              doneLabel="Listo"
            >
              <Section C={C} title="Preferencias">
                <div className="px-4 py-3" style={{ borderBottom: `1px solid ${C.separator}` }}>
                  <div className="text-sm mb-2" style={{ color: C.text }}>
                    Moneda
                  </div>
                  <div className="flex gap-2">
                    {["$", "€", "£", "S/"].map((sym) => (
                      <button
                        key={sym}
                        onClick={() => setMoneda(sym)}
                        className="px-3 py-1.5 rounded-full text-sm font-medium"
                        style={{ background: moneda === sym ? C.blue : C.bg, color: C.text }}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm" style={{ color: C.text }}>
                    Modo oscuro
                  </span>
                  <IOSSwitch on={dark} onToggle={() => setDark(!dark)} color={C.green} />
                </div>
              </Section>

              <Section C={C} title="Presupuesto: sueldo">
                <PctInput
                  C={C}
                  label="Necesidades"
                  value={presupuestoSueldo.necesidades}
                  onChange={(v) => setPresupuestoSueldo({ ...presupuestoSueldo, necesidades: v })}
                />
                <PctInput
                  C={C}
                  label="Ahorro"
                  value={presupuestoSueldo.ahorro}
                  onChange={(v) => setPresupuestoSueldo({ ...presupuestoSueldo, ahorro: v })}
                />
                <PctInput
                  C={C}
                  label="Gustos"
                  value={presupuestoSueldo.gustos}
                  onChange={(v) => setPresupuestoSueldo({ ...presupuestoSueldo, gustos: v })}
                  last
                />
              </Section>
              <div className="text-xs px-1 -mt-4 mb-6" style={{ color: sumaSueldo === 100 ? C.textSecondary : C.red }}>
                Suma: {sumaSueldo}% {sumaSueldo !== 100 && "· debería sumar 100%"}
              </div>

              <Section C={C} title="Presupuesto: décimos / ingreso extra">
                <PctInput
                  C={C}
                  label="Ahorro"
                  value={presupuestoExtra.ahorro}
                  onChange={(v) => setPresupuestoExtra({ ...presupuestoExtra, ahorro: v })}
                />
                <PctInput
                  C={C}
                  label="Gustos"
                  value={presupuestoExtra.gustos}
                  onChange={(v) => setPresupuestoExtra({ ...presupuestoExtra, gustos: v })}
                  last
                />
              </Section>
              <div className="text-xs px-1 -mt-4 mb-6" style={{ color: sumaExtra === 100 ? C.textSecondary : C.red }}>
                Suma: {sumaExtra}% {sumaExtra !== 100 && "· debería sumar 100%"}
              </div>

              <Section C={C} title="Categorías de ingreso">
                {categorias.ingreso.map((c) => (
                  <Row
                    key={c}
                    C={C}
                    label={c}
                    trailing={
                      <button onClick={() => removeCategoria("ingreso", c)}>
                        <X size={16} color={C.textSecondary} />
                      </button>
                    }
                  />
                ))}
                <div className="flex items-center gap-2 px-4 py-3">
                  <input
                    value={newCatIngreso}
                    onChange={(e) => setNewCatIngreso(e.target.value)}
                    placeholder="Nueva categoría"
                    className="flex-1 text-sm bg-transparent outline-none"
                    style={{ color: C.text }}
                  />
                  <button onClick={() => addCategoria("ingreso")}>
                    <Plus size={18} color={C.blue} />
                  </button>
                </div>
              </Section>

              <Section C={C} title="Categorías de gasto">
                {categorias.gasto.map((c) => (
                  <Row
                    key={c}
                    C={C}
                    label={c}
                    trailing={
                      <button onClick={() => removeCategoria("gasto", c)}>
                        <X size={16} color={C.textSecondary} />
                      </button>
                    }
                  />
                ))}
                <div className="flex items-center gap-2 px-4 py-3">
                  <input
                    value={newCatGasto}
                    onChange={(e) => setNewCatGasto(e.target.value)}
                    placeholder="Nueva categoría"
                    className="flex-1 text-sm bg-transparent outline-none"
                    style={{ color: C.text }}
                  />
                  <button onClick={() => addCategoria("gasto")}>
                    <Plus size={18} color={C.blue} />
                  </button>
                </div>
              </Section>
            </Sheet>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
      `}</style>
    </div>
  );
}
