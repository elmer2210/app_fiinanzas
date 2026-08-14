import { ComponentType } from "react";
import {
  Car,
  CreditCard,
  Gift,
  GraduationCap,
  Home,
  Landmark,
  Package,
  PiggyBank,
  Plane,
  ShieldCheck,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
} from "lucide-react-native";
import { Palette } from "./colors";
import { Activo, Movimiento, TipoActivo } from "../lib/modelos";

// Íconos automáticos por categoría / nombre de activo (iconFor, fondoStyle,
// activoStyle e iconForTransaccion del prototipo). El color sale de la paleta
// activa (C) para respetar el tema claro/oscuro.

export type Icono = ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

export interface EstiloIcono {
  Icon: Icono;
  color: string;
}

/** Ícono por categoría de ingreso/gasto (ICON_MAP del prototipo). */
export function iconoCategoria(categoria: string, C: Palette): EstiloIcono {
  const mapa: Record<string, EstiloIcono> = {
    Sueldo: { Icon: Wallet, color: C.blue },
    "Décimo": { Icon: Gift, color: C.purple },
    "Otro ingreso": { Icon: Tag, color: C.textSecondary },
    "Crédito 36 meses": { Icon: CreditCard, color: C.red },
    "IESS Quirografario": { Icon: Landmark, color: C.orange },
    "Vivienda/Servicios/Comida": { Icon: Home, color: C.blue },
    Almuerzo: { Icon: Utensils, color: C.orange },
    "Recarga celular": { Icon: Smartphone, color: C.green },
    Transporte: { Icon: Car, color: C.teal },
    "Regalo / Gusto": { Icon: Gift, color: C.purple },
    "Otro gasto": { Icon: Tag, color: C.textSecondary },
  };
  return mapa[categoria] ?? { Icon: Tag, color: C.textSecondary };
}

/** Ícono de un fondo por palabra clave del nombre (fondoStyle del prototipo). */
export function estiloFondo(nombre: string, C: Palette): EstiloIcono {
  const n = (nombre || "").toLowerCase();
  if (n.includes("emerg")) return { Icon: ShieldCheck, color: C.red };
  if (n.includes("educ") || n.includes("estudio") || n.includes("universi"))
    return { Icon: GraduationCap, color: C.blue };
  if (n.includes("vacac") || n.includes("viaje"))
    return { Icon: Plane, color: C.teal };
  if (n.includes("navidad") || n.includes("regal"))
    return { Icon: Gift, color: C.purple };
  return { Icon: PiggyBank, color: C.green };
}

/** Ícono de cualquier activo (activoStyle del prototipo). */
export function estiloActivo(
  a: { tipo: TipoActivo; nombre: string; categoria?: string | null } | null,
  C: Palette
): EstiloIcono {
  if (!a) return { Icon: Tag, color: C.textSecondary };
  if (a.tipo === "bien") {
    const cat = (a.categoria || a.nombre || "").toLowerCase();
    if (
      cat.includes("vehic") ||
      cat.includes("moto") ||
      cat.includes("carro") ||
      cat.includes("auto")
    ) {
      return { Icon: Car, color: C.orange };
    }
    if (cat.includes("inmueble") || cat.includes("casa") || cat.includes("depart")) {
      return { Icon: Home, color: C.blue };
    }
    return { Icon: Package, color: C.textSecondary };
  }
  if (a.tipo === "inversion") return { Icon: TrendingUp, color: C.green };
  return estiloFondo(a.nombre, C);
}

/** Ícono de una fila del historial (iconForTransaccion del prototipo). */
export function iconoMovimiento(
  m: Movimiento,
  activos: Activo[],
  C: Palette
): EstiloIcono {
  if (m.tipo === "ahorro") {
    // Si el activo destino ya no existe (activo_id null), se estima por el
    // nombre guardado en la categoría, como hace el prototipo.
    const activo = activos.find((a) => a.id === m.activo_id);
    return estiloActivo(activo ?? { tipo: "fondo", nombre: m.categoria }, C);
  }
  return iconoCategoria(m.categoria, C);
}
