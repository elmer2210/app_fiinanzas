# Finanzas

App móvil **personal** de finanzas para iPhone: registra ingresos, gastos y
ahorros, reparte automáticamente cada ingreso según reglas de presupuesto,
y lleva el patrimonio neto (activos menos deudas) mes a mes.

Está pensada para **un solo usuario**, funciona **100 % sin internet** y la
interfaz está íntegramente en español, siguiendo los patrones de diseño de iOS
(listas agrupadas, hojas modales, anillos de progreso, deslizar para eliminar).

---

## Qué hace

### Inicio

El tablero del mes en curso, con un selector para revisar meses anteriores.

- **Anillo de disponible**: se llena con lo ya comprometido (gastos + ahorros)
  sobre los ingresos del mes. Verde mientras queda margen, rojo si te pasaste.
- **Presupuesto real vs. sugerido**: tres barras que comparan lo que llevas
  gastado contra lo que las reglas recomiendan — Necesidades, Ahorro y Gustos.
- **Patrimonio neto de hoy** y el avance de cada fondo de ahorro.
- Botón para registrar un movimiento sin cambiar de pestaña.

### Movimientos

Historial del mes con los totales de ingresos, gastos y ahorros.

- Alta rápida en una hoja modal: monto, categoría y guardar.
- **Descripción opcional** para acordarte de las compras chicas: en el historial
  se lee "Chicles" en vez de un anónimo "Otro gasto".
- Al escribir el monto de un ingreso, muestra **en vivo** cómo se repartiría
  según su regla, antes de guardar.
- Se elimina deslizando la fila hacia la izquierda, con confirmación. El borrado
  es lógico: nada se pierde de la base.

### Patrimonio

Fondos de ahorro, bienes e inversiones, con el total por tipo.

- Los fondos muestran barra de progreso hacia su meta; al alcanzarla, el
  porcentaje se pinta de verde.
- Las inversiones muestran ganancia o pérdida contra el monto invertido.
- Íconos automáticos según el nombre (emergencia, educación, vacaciones,
  vehículo, inmueble…).
- Aportar a un fondo desde aquí genera su movimiento de ahorro, para que cuente
  en el presupuesto y quede en el historial.

### Deudas

Créditos activos con el saldo pendiente total.

- Barra de progreso por crédito (meses pagados sobre plazo total).
- Saldo simplificado: **cuota × meses restantes**, sin interés — se ingresa la
  cuota fija real del banco, que ya lo incluye.

### Análisis

- **Flujo de caja**: barras de ingresos contra gastos, mes a mes.
- **Patrimonio**: estado actual, desglose por tipo de activo y una proyección a
  seis meses calculada con tu ritmo de ahorro y las cuotas vigentes, para ver
  cuándo el patrimonio neto cruza a positivo.

### Ajustes

Moneda, modo oscuro, categorías de ingreso y gasto, porcentajes de ambas reglas
de presupuesto (avisa en rojo si no suman 100 %), respaldo manual y cuenta.

---

## Reglas de presupuesto

Cada ingreso se clasifica por su categoría y se reparte automáticamente:

| Tipo de ingreso | Reparto por defecto |
|---|---|
| **Sueldo** | 50 % Necesidades · 35 % Ahorro · 15 % Gustos |
| **Cualquier otro** (décimos, bonos, ventas) | 80 % Ahorro · 20 % Gustos |

Los porcentajes son configurables por separado en Ajustes. La comparativa de
Inicio contrasta lo sugerido con lo real: Necesidades contra los gastos marcados
como fijos, Ahorro contra los movimientos de ahorro, y Gustos contra el resto.

---

## Arquitectura

**Local-first.** La base SQLite del teléfono es la fuente de verdad: toda
lectura y escritura pasa por ella y la app funciona completa sin conexión.
Supabase cumple solo dos papeles:

- **Identidad**: se inicia sesión una vez, con internet. Después, la puerta de
  entrada es Face ID y no depende de la red ni del estado del token.
- **Respaldo**: una sola vía, local → nube, incremental y nunca bloqueante. Cada
  fila lleva una marca de pendiente; el respaldo sube solo lo que cambió y los
  borrados se replican mediante una tabla de lápidas. Se dispara al abrir la app
  (en segundo plano, si hay red) y con el botón de Ajustes.

Lo local siempre gana. La única vez que la nube escribe sobre el teléfono es la
restauración inicial, cuando la base local está vacía y hay respaldo — y siempre
con confirmación.

### Seguridad

- Entrada con **Face ID** en cada apertura.
- Sesión cifrada en el llavero del sistema (`expo-secure-store`).
- El archivo de la base se cifra con el teléfono bloqueado
  (`NSFileProtectionComplete`; aplica en builds reales, no en Expo Go).
- Credenciales solo en `.env`, nunca en el código.
- **RLS** activo en todas las tablas remotas. La tabla de movimientos no tiene
  política de borrado a propósito: el borrado siempre es lógico.

---

## Stack

| Capa | Tecnología |
|---|---|
| Base | Expo SDK 54 · React Native 0.81 · TypeScript |
| Estilos | NativeWind 4 (Tailwind para RN) |
| Navegación | React Navigation 7 (bottom tabs + native stack) |
| Datos | expo-sqlite (fuente de verdad) |
| Nube | Supabase (Auth + respaldo) |
| Gráficos | victory-native XL sobre react-native-skia |
| Íconos | lucide-react-native |
| Seguridad | expo-local-authentication · expo-secure-store |

---

## Puesta en marcha

Requiere Node.js y la app **Expo Go** en el iPhone. No hace falta Mac ni Xcode:
el proyecto se desarrolla íntegramente en Windows.

```bash
npm install                      # dependencias
cp .env.example .env             # y rellena las credenciales de Supabase
npx expo start                   # servidor de desarrollo
```

Escanea el QR con la cámara del iPhone para abrir la app en Expo Go.

En Supabase, ejecuta a mano los archivos de `supabase/migrations/` **en orden**
desde el SQL Editor. El esquema local se migra solo al abrir la app.

Las credenciales van en `.env`:

```
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key
```

La clave anónima es pública por diseño; la seguridad real la dan las políticas
RLS del proyecto.

### Comandos útiles

```bash
npx tsc --noEmit                 # comprobar tipos
npx expo export --platform ios   # verificar que el bundle se arma
npx expo-doctor                  # diagnóstico del SDK
```

Ninguno de los tres detecta errores de diseño: que compile no significa que se
vea bien. Lo visual se prueba en el teléfono.

---

## Estructura

```
src/
  theme/         paleta de colores y proveedor de tema (claro/oscuro)
  lib/           base local, respaldo, formato, período y reglas de presupuesto
  components/    piezas reutilizables (Sheet, Row, Chip, anillo, barras…)
  navigation/    bloqueo → autenticación → pestañas
  modules/       una carpeta por módulo: inicio, movimientos, patrimonio,
                 deudas, análisis, ajustes y auth
supabase/
  migrations/    esquema remoto, se ejecuta a mano en el SQL Editor
docs/            plan de desarrollo y prototipo web de referencia
```

Cada módulo separa su pantalla (`*Screen.tsx`), sus formularios (`*Sheet.tsx`) y
su acceso a datos (`datos.ts`).

---

## Estado

Las ocho fases del plan de desarrollo están completas: entorno y esquemas, base
local con respaldo y Face ID, los cinco módulos, ajustes y pulido.

Pendiente de decisión: un widget de captura rápida para la pantalla de inicio o
el Centro de Control. Requiere salir de Expo Go, compilar con EAS Build y una
cuenta de desarrollador de Apple.

---

Proyecto personal. El código incluye subagentes de revisión en `.claude/agents/`
(estilo iOS, paridad de esquemas y pruebas) usados durante el desarrollo.
