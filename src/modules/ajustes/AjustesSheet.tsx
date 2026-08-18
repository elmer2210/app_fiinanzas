import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { CloudDownload, CloudUpload, LogOut, Plus, User, X } from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../auth/AuthContext";
import { Sheet } from "../../components/Sheet";
import { Section } from "../../components/Section";
import { Row } from "../../components/Row";
import { IOSSwitch } from "../../components/IOSSwitch";
import { Chip } from "../../components/Chip";
import {
  respaldarAhora,
  fechaUltimoRespaldo,
  nubeTieneDatosYLocalVacia,
  restaurarDesdeNube,
} from "../../lib/backup";
import { Categoria } from "../../lib/modelos";
import { mensajeRespaldo } from "../../lib/errores";
import {
  PRESUPUESTO_EXTRA_DEFAULT,
  PRESUPUESTO_SUELDO_DEFAULT,
  PresupuestoExtra,
  PresupuestoSueldo,
} from "../../lib/presupuesto";
import { cargarPerfil, listarCategorias } from "../movimientos/datos";
import {
  crearCategoria,
  eliminarCategoria,
  guardarMoneda,
  guardarPresupuestoExtra,
  guardarPresupuestoSueldo,
  guardarTema,
} from "./datos";

interface Props {
  visible: boolean;
  onClose: () => void;
}

const MONEDAS = ["$", "€", "£", "S/"];

function formatearFecha(f: Date | null): string {
  if (!f) return "Nunca";
  return f.toLocaleString("es-EC", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Fila de porcentaje del presupuesto (PctInput del prototipo). */
function CampoPorcentaje({
  label,
  value,
  onChange,
  onCommit,
  last,
}: {
  label: string;
  value: number;
  /** En vivo, para que la suma de abajo se actualice al teclear. */
  onChange: (v: number) => void;
  /** Al terminar de editar: recién ahí se escribe en la base. */
  onCommit: () => void;
  last?: boolean;
}) {
  const { C } = useTheme();
  return (
    <View
      className="flex-row items-center justify-between px-4 py-3"
      style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: C.separator }}
    >
      <Text className="text-sm" style={{ color: C.text }}>
        {label}
      </Text>
      <View className="flex-row items-center gap-1">
        <TextInput
          value={String(value)}
          onChangeText={(t) => {
            const n = Number(t.replace(/[^0-9]/g, "")) || 0;
            onChange(Math.min(100, n));
          }}
          onEndEditing={onCommit}
          onBlur={onCommit}
          keyboardType="number-pad"
          selectTextOnFocus
          className="w-14 text-sm text-right"
          style={{ color: C.text }}
        />
        <Text className="text-sm" style={{ color: C.textSecondary }}>
          %
        </Text>
      </View>
    </View>
  );
}

/** Sección de categorías con eliminar (X) y alta al final, como el prototipo. */
function SeccionCategorias({
  titulo,
  categorias,
  valorNuevo,
  onCambiarNuevo,
  onAgregar,
  onEliminar,
}: {
  titulo: string;
  categorias: Categoria[];
  valorNuevo: string;
  onCambiarNuevo: (v: string) => void;
  onAgregar: () => void;
  onEliminar: (c: Categoria) => void;
}) {
  const { C } = useTheme();
  return (
    <Section title={titulo}>
      {categorias.map((c) => (
        <Row
          key={c.id}
          label={c.nombre}
          trailing={
            <Pressable
              onPress={() => onEliminar(c)}
              hitSlop={12}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <X size={16} color={C.textSecondary} />
            </Pressable>
          }
        />
      ))}
      <View className="flex-row items-center gap-2 px-4 py-3">
        <TextInput
          value={valorNuevo}
          onChangeText={onCambiarNuevo}
          onSubmitEditing={onAgregar}
          placeholder="Nueva categoría"
          placeholderTextColor={C.textSecondary}
          returnKeyType="done"
          className="flex-1 text-sm"
          style={{ color: C.text }}
        />
        <Pressable
          onPress={onAgregar}
          hitSlop={12}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Plus size={18} color={C.blue} />
        </Pressable>
      </View>
    </Section>
  );
}

// Ajustes (Fase 7): moneda, modo oscuro, porcentajes del presupuesto y
// categorías, además del respaldo y la cuenta que ya existían. Todo se
// guarda al instante en la base local (no hay botón de confirmar).
export function AjustesSheet({ visible, onClose }: Props) {
  const { C, oscuro, setOscuro } = useTheme();
  const { usuario, cerrarSesion } = useAuth();

  const [moneda, setMoneda] = useState("$");
  const [presupuestoSueldo, setPresupuestoSueldo] = useState<PresupuestoSueldo>(
    PRESUPUESTO_SUELDO_DEFAULT
  );
  const [presupuestoExtra, setPresupuestoExtra] = useState<PresupuestoExtra>(
    PRESUPUESTO_EXTRA_DEFAULT
  );
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [nuevaIngreso, setNuevaIngreso] = useState("");
  const [nuevaGasto, setNuevaGasto] = useState("");
  const [ultimoRespaldo, setUltimoRespaldo] = useState<Date | null>(null);
  const [respaldando, setRespaldando] = useState(false);
  // La restauración solo tiene sentido con la base local vacía y respaldo en la
  // nube (teléfono nuevo o app reinstalada); en cualquier otro caso la fila ni
  // siquiera aparece, porque "local siempre gana".
  const [puedeRestaurar, setPuedeRestaurar] = useState(false);
  const [restaurando, setRestaurando] = useState(false);
  // Los porcentajes se escriben en la base al terminar de editar (o al cerrar
  // la hoja), no en cada tecla; estas banderas evitan UPDATE innecesarios.
  const sueldoSucio = useRef(false);
  const extraSucio = useRef(false);

  const cargar = useCallback(async () => {
    if (!usuario) return;
    const [perf, cats] = await Promise.all([
      cargarPerfil(usuario.id),
      listarCategorias(usuario.id),
    ]);
    setMoneda(perf.moneda);
    setPresupuestoSueldo(perf.presupuestoSueldo);
    setPresupuestoExtra(perf.presupuestoExtra);
    setCategorias(cats);
    sueldoSucio.current = false;
    extraSucio.current = false;
    setUltimoRespaldo(await fechaUltimoRespaldo());
  }, [usuario]);

  useEffect(() => {
    if (visible) void cargar();
  }, [visible, cargar]);

  // Consulta a la nube aparte de cargar(): tarda y necesita red, y la hoja no
  // debe esperarla. Si no hay internet o no hay respaldo, la fila no aparece.
  useEffect(() => {
    if (!visible) return;
    let vigente = true;
    (async () => {
      try {
        const hay = await nubeTieneDatosYLocalVacia();
        if (vigente) setPuedeRestaurar(hay);
      } catch {
        if (vigente) setPuedeRestaurar(false);
      }
    })();
    return () => {
      vigente = false;
    };
  }, [visible]);

  async function cambiarMoneda(nueva: string) {
    if (!usuario) return;
    setMoneda(nueva);
    await guardarMoneda(usuario.id, nueva);
  }

  async function cambiarTema() {
    if (!usuario) return;
    const nuevo = !oscuro;
    setOscuro(nuevo);
    await guardarTema(usuario.id, nuevo ? "oscuro" : "claro");
  }

  function cambiarSueldo(campo: keyof PresupuestoSueldo, v: number) {
    setPresupuestoSueldo((p) => ({ ...p, [campo]: v }));
    sueldoSucio.current = true;
  }

  function cambiarExtra(campo: keyof PresupuestoExtra, v: number) {
    setPresupuestoExtra((p) => ({ ...p, [campo]: v }));
    extraSucio.current = true;
  }

  async function persistirPresupuestos() {
    if (!usuario) return;
    if (sueldoSucio.current) {
      sueldoSucio.current = false;
      await guardarPresupuestoSueldo(usuario.id, presupuestoSueldo);
    }
    if (extraSucio.current) {
      extraSucio.current = false;
      await guardarPresupuestoExtra(usuario.id, presupuestoExtra);
    }
  }

  /** Cerrar guarda lo que quedara pendiente (ej. sin salir del campo). */
  async function cerrar() {
    await persistirPresupuestos();
    onClose();
  }

  async function agregarCategoria(tipo: "ingreso" | "gasto") {
    if (!usuario) return;
    const valor = (tipo === "ingreso" ? nuevaIngreso : nuevaGasto).trim();
    if (!valor) return;
    const creada = await crearCategoria(usuario.id, tipo, valor);
    if (!creada) {
      Alert.alert("Categoría repetida", `Ya tienes una categoría "${valor}".`);
      return;
    }
    if (tipo === "ingreso") setNuevaIngreso("");
    else setNuevaGasto("");
    setCategorias(await listarCategorias(usuario.id));
  }

  function confirmarBorrarCategoria(c: Categoria) {
    Alert.alert(
      "Eliminar categoría",
      `¿Eliminar "${c.nombre}"? Los movimientos que ya la usan no cambian.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            if (!usuario) return;
            await eliminarCategoria(c.id);
            setCategorias(await listarCategorias(usuario.id));
          },
        },
      ]
    );
  }

  async function respaldar() {
    if (respaldando) return;
    setRespaldando(true);
    const resultado = await respaldarAhora();
    setRespaldando(false);
    setUltimoRespaldo(await fechaUltimoRespaldo());
    if (resultado.ok) {
      Alert.alert(
        "Respaldo completo",
        resultado.filasRespaldadas === 0
          ? "Todo estaba ya respaldado."
          : `Se respaldaron ${resultado.filasRespaldadas} cambios.`
      );
    } else if (resultado.motivo === "sin_red") {
      Alert.alert("Sin conexión", "El respaldo se hará solo cuando haya internet.");
    } else if (resultado.motivo === "sin_sesion") {
      Alert.alert(
        "Sesión vencida",
        "Para respaldar hace falta iniciar sesión de nuevo (requiere internet). Tus datos siguen guardados en el teléfono."
      );
    } else {
      Alert.alert("Error al respaldar", mensajeRespaldo(resultado.detalle));
    }
  }

  function confirmarRestauracion() {
    if (restaurando) return;
    Alert.alert(
      "Restaurar respaldo",
      "Este teléfono no tiene datos y tu cuenta sí tiene un respaldo en la nube. " +
        "Se descargará todo: movimientos, activos, deudas, categorías y tus porcentajes.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restaurar",
          onPress: async () => {
            setRestaurando(true);
            try {
              await restaurarDesdeNube();
              setPuedeRestaurar(false);
              await cargar();
              Alert.alert(
                "Restauración completa",
                "Tus datos ya están en este teléfono. El tema guardado se aplicará al volver a abrir la app."
              );
            } catch (e) {
              Alert.alert(
                "No se pudo restaurar",
                e instanceof Error ? e.message : "Inténtalo de nuevo con mejor conexión."
              );
            } finally {
              setRestaurando(false);
            }
          },
        },
      ]
    );
  }

  function confirmarCierre() {
    Alert.alert(
      "Cerrar sesión",
      "Tus datos quedan guardados en este teléfono. Para volver a entrar necesitarás internet una vez.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Cerrar sesión",
          style: "destructive",
          onPress: async () => {
            await cerrar();
            void cerrarSesion();
          },
        },
      ]
    );
  }

  const sumaSueldo =
    presupuestoSueldo.necesidades + presupuestoSueldo.ahorro + presupuestoSueldo.gustos;
  const sumaExtra = presupuestoExtra.ahorro + presupuestoExtra.gustos;

  return (
    <Sheet visible={visible} title="Ajustes" onClose={() => void cerrar()}>
      <Section title="Preferencias">
        <View
          className="px-4 py-3"
          style={{ borderBottomWidth: 1, borderBottomColor: C.separator }}
        >
          <Text className="text-sm mb-2" style={{ color: C.text }}>
            Moneda
          </Text>
          <View className="flex-row gap-2">
            {MONEDAS.map((sim) => (
              <Chip
                key={sim}
                etiqueta={sim}
                activo={moneda === sim}
                colorActivo={C.blue}
                variante="plano"
                onPress={() => void cambiarMoneda(sim)}
              />
            ))}
          </View>
        </View>

        <Row
          label="Modo oscuro"
          trailing={
            <IOSSwitch on={oscuro} onToggle={() => void cambiarTema()} color={C.green} />
          }
          last
        />
      </Section>

      <Section title="Presupuesto: sueldo">
        <CampoPorcentaje
          label="Necesidades"
          value={presupuestoSueldo.necesidades}
          onChange={(v) => cambiarSueldo("necesidades", v)}
          onCommit={() => void persistirPresupuestos()}
        />
        <CampoPorcentaje
          label="Ahorro"
          value={presupuestoSueldo.ahorro}
          onChange={(v) => cambiarSueldo("ahorro", v)}
          onCommit={() => void persistirPresupuestos()}
        />
        <CampoPorcentaje
          label="Gustos"
          value={presupuestoSueldo.gustos}
          onChange={(v) => cambiarSueldo("gustos", v)}
          onCommit={() => void persistirPresupuestos()}
          last
        />
      </Section>
      <Text
        className="text-xs px-1 -mt-4 mb-6"
        style={{ color: sumaSueldo === 100 ? C.textSecondary : C.red }}
      >
        Suma: {sumaSueldo}%{sumaSueldo !== 100 ? " · debería sumar 100%" : ""}
      </Text>

      <Section title="Presupuesto: décimos / ingreso extra">
        <CampoPorcentaje
          label="Ahorro"
          value={presupuestoExtra.ahorro}
          onChange={(v) => cambiarExtra("ahorro", v)}
          onCommit={() => void persistirPresupuestos()}
        />
        <CampoPorcentaje
          label="Gustos"
          value={presupuestoExtra.gustos}
          onChange={(v) => cambiarExtra("gustos", v)}
          onCommit={() => void persistirPresupuestos()}
          last
        />
      </Section>
      <Text
        className="text-xs px-1 -mt-4 mb-6"
        style={{ color: sumaExtra === 100 ? C.textSecondary : C.red }}
      >
        Suma: {sumaExtra}%{sumaExtra !== 100 ? " · debería sumar 100%" : ""}
      </Text>

      <SeccionCategorias
        titulo="Categorías de ingreso"
        categorias={categorias.filter((c) => c.tipo === "ingreso")}
        valorNuevo={nuevaIngreso}
        onCambiarNuevo={setNuevaIngreso}
        onAgregar={() => void agregarCategoria("ingreso")}
        onEliminar={confirmarBorrarCategoria}
      />

      <SeccionCategorias
        titulo="Categorías de gasto"
        categorias={categorias.filter((c) => c.tipo === "gasto")}
        valorNuevo={nuevaGasto}
        onCambiarNuevo={setNuevaGasto}
        onAgregar={() => void agregarCategoria("gasto")}
        onEliminar={confirmarBorrarCategoria}
      />

      <Section title="Respaldo en la nube">
        <Row
          icon={<CloudUpload size={15} color="#FFFFFF" />}
          iconBg={C.blue}
          label={respaldando ? "Respaldando…" : "Respaldar ahora"}
          sub={`Último respaldo: ${formatearFecha(ultimoRespaldo)}`}
          trailing={
            respaldando ? (
              <ActivityIndicator size="small" color={C.textSecondary} />
            ) : undefined
          }
          onPress={respaldar}
          last={!puedeRestaurar}
        />
        {puedeRestaurar && (
          <Row
            icon={<CloudDownload size={15} color="#FFFFFF" />}
            iconBg={C.green}
            label={restaurando ? "Restaurando…" : "Restaurar respaldo"}
            sub="Este teléfono está vacío y hay respaldo en la nube"
            trailing={
              restaurando ? (
                <ActivityIndicator size="small" color={C.textSecondary} />
              ) : undefined
            }
            onPress={confirmarRestauracion}
            last
          />
        )}
      </Section>

      <Section title="Cuenta">
        <Row
          icon={<User size={15} color="#FFFFFF" />}
          iconBg={C.purple}
          label={usuario?.email || "Sin correo"}
        />
        <Row
          icon={<LogOut size={15} color="#FFFFFF" />}
          iconBg={C.red}
          label="Cerrar sesión"
          onPress={confirmarCierre}
          last
        />
      </Section>
    </Sheet>
  );
}
