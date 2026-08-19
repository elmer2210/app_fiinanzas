@AGENTS.md

# App de Finanzas Personales

App móvil **personal** de finanzas (un solo usuario: Elmer), para iPhone 15 Pro,
desarrollada 100% en Windows — sin Mac. Fase 1: uso vía **Expo Go**, sin App Store;
EAS Build en la nube solo si hiciera falta un binario. **Idioma de la UI: español.**

Documentos fuente (carpeta `docs/`, leerlos ante cualquier duda):
- `docs/Plan-de-Desarrollo-App-Finanzas.docx` — plan formal (secciones citadas abajo).
- `docs/finanzas-app-prototipo.jsx` — prototipo React web que **ya valida** toda la
  lógica de negocio y el diseño visual. Es la referencia de comportamiento y estilo:
  ante ambigüedad, la app debe comportarse y verse como el prototipo.

## Stack

| Capa | Tecnología |
|---|---|
| Base | Expo SDK 54 (máximo soportado por Expo Go en App Store), React Native 0.81, TypeScript |
| Estilos | NativeWind 4 (Tailwind para RN) — config en `tailwind.config.js`, entrada `global.css` |
| Navegación | React Navigation 7 (bottom tabs + native stack). **No** se usa expo-router |
| Iconos | lucide-react-native |
| Gráficos | victory-native (XL, sobre react-native-skia) + react-native-svg |
| **Datos (fuente de verdad)** | **expo-sqlite local** (`src/lib/db.ts`) — toda lectura/escritura de la app; 100% offline |
| Nube | Supabase SOLO para Auth y respaldo (`src/lib/supabase.ts` + `src/lib/backup.ts`) |
| Seguridad local | expo-local-authentication (Face ID) + expo-secure-store (sesión cifrada) + NSFileProtectionComplete (entitlement en `app.json`; cifra el archivo SQLite con el teléfono bloqueado — aplica en builds reales, Expo Go usa el suyo) |

Credenciales en `.env` (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`),
nunca en el código. La anon key es pública por diseño; la seguridad del respaldo es RLS.

## Arquitectura local-first (decisión de agosto 2026 — NO revertir a Supabase en vivo)

- **SQLite local es la fuente de verdad.** Ningún módulo de la app lee ni escribe
  datos en Supabase directamente; todo pasa por `src/lib/db.ts`. La app funciona
  completa sin internet.
- **Supabase = identidad + respaldo.** Auth se usa una sola vez con internet
  (crear cuenta / iniciar sesión); después la entrada a la app depende solo de
  Face ID (`useBloqueoApp`), nunca de la red ni del estado del token. El "usuario
  actual" vive en `config_local` (tabla local), no en la sesión de Supabase.
- **Respaldo una vía (local → nube), incremental y nunca bloqueante**
  (`src/lib/backup.ts`): cada tabla local lleva `sin_respaldar` (se enciende en
  cada insert/update); el respaldo sube esas filas por upsert (mismos UUID) y las
  desmarca. Borrados físicos locales (activos/deudas/categorias) se anotan en la
  tabla `lapidas` y se replican como DELETE remoto. Movimientos jamás se borran
  físicamente en ningún lado (soft delete + RLS sin política DELETE).
- **Disparadores**: al abrir la app (tras Face ID, en segundo plano, solo con red)
  y botón "Respaldar ahora" (en el Sheet de Ajustes). Nunca a hora fija.
  Sin red o sin sesión → silencio, la app sigue.
- **Local siempre gana.** Única excepción: restauración inicial (nube → local)
  cuando la base local está vacía y la nube tiene datos (app reinstalada), siempre
  con confirmación del usuario. No es sincronización multi-dispositivo: editar
  datos a mano en Supabase será sobrescrito por el siguiente respaldo.
- Al escribir en tablas locales SIEMPRE: poner `sin_respaldar = 1`, generar ids
  con `nuevoId()` (expo-crypto) y fechas con `ahoraISO()`.

## Distribución: EAS Build ad-hoc (decisión de agosto 2026)

Aprobada la cuenta Apple Developer, la app pasó de Expo Go a un **binario de EAS
Build con distribución interna (ad-hoc)**, instalado en el iPhone de Elmer desde
un enlace. Sin App Store, sin TestFlight, sin revisión de Apple.

- `ios.bundleIdentifier` = `com.elmer2210.finanzas` (permanente en la cuenta Apple).
- `runtimeVersion` en `app.json` es **`{ "policy": "fingerprint" }`**: EAS calcula
  el hash del proyecto en cada build y cada update, así que un update que necesite
  código nativo nuevo lo ignora el binario viejo en vez de romperlo en marcha.
- El perfil ad-hoc de Apple **caduca al año**; para renovarlo basta reconstruir.
- Compilar: `eas build --platform ios --profile preview` (perfil `preview` de
  `eas.json`: `distribution: internal`, canal `production`). Requiere login
  interactivo con el Apple ID la primera vez, para generar certificado y perfil.
- Añadir un dispositivo antes del primer build: `eas device:create` (registra el
  UDID; sin esto el ad-hoc no instala).
- Publicar JS: `eas update --channel production --environment production --message "..."`.
  **Solo llega al binario si el fingerprint coincide**; si tocaste dependencias
  nativas o `app.json`, hay que reconstruir. El `--environment production` no es
  opcional por costumbre: el bundle del update inlinea las `EXPO_PUBLIC_*`, así
  que sin él se publicaría un JS con Supabase en `undefined`.
- **Las credenciales de Supabase NO viajan en el build.** `.env` está en
  `.gitignore` y EAS Build no sube archivos ignorados por git: sin más, el bundle
  saldría con `EXPO_PUBLIC_SUPABASE_URL` en `undefined` y `createClient()`
  reventaría al abrir. Viven como *environment variables* del entorno
  `production` en EAS (`eas env:list --environment production`), y los perfiles
  `preview` y `production` de `eas.json` las reciben vía `"environment": "production"`.
  Al cambiar una credencial hay que actualizar **los dos** sitios: `.env` (local)
  y `eas env:set` (nube).

### Historia: EAS Update sobre Expo Go (superado)

Mientras se esperaba la aprobación de Apple, la app se abría en Expo Go sin dev
server con `runtimeVersion` = `{ "policy": "sdkVersion" }` (resolvía a
`exposdk:54.0.0`, el runtime nativo de Expo Go SDK 54); las demás políticas
generan runtimes que **Expo Go no puede cargar**. Los updates publicados bajo ese
runtime siguen en el canal `production` pero **no se cruzan** con los del binario,
porque el `runtimeVersion` difiere. Si alguna vez hay que volver a Expo Go, hay
que revertir la política — y seguir sin ejecutar **`eas update:configure`**, que
sobrescribe `runtimeVersion` con una política de development build (usar
`eas init`, que solo escribe `extra.eas.projectId`, y poner `updates.url` a mano).

## Estructura

```
src/
  theme/colors.ts        # paleta LIGHT/DARK — única fuente de colores
  theme/ThemeContext.tsx # proveedor del tema (C = paleta activa)
  lib/db.ts              # SQLite local: fuente de verdad, migraciones PRAGMA user_version
  lib/backup.ts          # motor de respaldo local→nube + restauración inicial
  lib/supabase.ts        # cliente Supabase (solo Auth y respaldo), sesión en SecureStore
  components/            # componentes base reutilizables (patrones iOS)
  navigation/            # RootNavigator (bloqueo→auth→tabs) + MainTabs + tipos
  modules/{auth,inicio,movimientos,patrimonio,deudas,presupuesto,analisis,ajustes}/
supabase/migrations/     # SQL del esquema REMOTO (respaldo); se ejecuta a mano en el SQL Editor
```

## Paleta de colores (EXACTA — no inventar colores)

Fuente de verdad: `src/theme/colors.ts`. Roles semánticos:

| Rol | Claro | Oscuro | Uso |
|---|---|---|---|
| bg | `#F8F5FA` | `#211D28` | fondo de pantallas |
| card | `#FFFFFF` | `#2D2735` | tarjetas y listas agrupadas |
| text | `#4A4453` | `#F2EDF6` | texto principal |
| textSecondary | `#A79FB0` | `#A79BB5` | etiquetas y apoyo |
| separator | `#EFE8F3` | `#3D3548` | divisorias y tracks |
| blue | `#8DB4E0` | `#A3C3E8` | acción principal, Sueldo, Necesidades |
| green | `#8FCBA3` | `#A6DAB6` | ingresos, metas alcanzadas, positivo |
| red | `#E59BA3` | `#EFAFB5` | gastos, deudas, emergencia, negativo |
| orange | `#F0BE8B` | `#F5CBA0` | progreso de deuda, Gustos |
| purple | `#BCA3DE` | `#CDB5E8` | ahorro, décimos, ingresos extra |
| teal | `#8FCDD4` | `#A6DEE3` | transporte, vacaciones |

Patrón de estilo: **layout/espaciado/tipografía con clases NativeWind; colores vía
el objeto de paleta del tema activo** (como el prototipo, que usa `C.text`, `C.bg`…).
El tema (claro/oscuro) se guarda en `perfil_configuracion.tema` y se cambia en Ajustes.

> **`userInterfaceStyle` en `app.json` debe seguir en `"automatic"`.** Los `Alert`,
> el teclado y las hojas de acción los pinta iOS, no la paleta: se quedarían en
> claro con la app en oscuro. `ThemeContext` los arrastra al tema elegido con
> `Appearance.setColorScheme()`, y el sistema **ignora esa llamada** si
> `userInterfaceStyle` es `"light"`. Ojo: no es lo mismo que seguir al tema del
> sistema — manda el interruptor de Ajustes.

La **pantalla de arranque** (plugin `expo-splash-screen` en `app.json`) usa la
alcancía de `assets/splash-icon.png` (+ `-dark`) sobre `bg` de la paleta. Esas
imágenes van con transparencia y el icono de la app NO (`assets/icon.png` es RGB
sin alfa: iOS rechaza un icono con canal alfa). Los tres se regeneran con
`tools/generar-iconos.js`, que dibuja por distancias con signo y codifica el PNG
a mano, sin dependencias:

```
node tools/generar-iconos.js assets/icon.png invertido
node tools/generar-iconos.js assets/splash-icon.png transparente "#8FCBA3"
node tools/generar-iconos.js assets/splash-icon-dark.png transparente "#A6DAB6"
```

> **NUNCA pasar `style` como función en un elemento que además lleve `className`.**
> NativeWind (`react-native-css-interop/dist/shared.js`) comprueba
> `typeof target === "object"` al fusionar; una función no lo es, así que
> **descarta el `style` entero** y deja solo los estilos del className. El fallo
> es silencioso: `tsc` pasa, la app arranca, y el elemento simplemente se queda
> sin color (botones sin fondo, chips sin relleno, filas sin separador). Para la
> realimentación de pulsación usar `usePresionado()` de `src/components/`, que
> mantiene `style` como objeto. Los `Pressable` SIN `className` sí pueden usar
> la función (`SelectorMes`, los iconos de `AjustesSheet`).

## Patrones de componentes (iOS / Apple HIG — ver prototipo)

- **LargeTitle** — título grande por pantalla, acción opcional a la derecha (ej. ⚙️ en Inicio).
- **Section / Row** — listas agrupadas iOS: tarjeta redondeada (`rounded-xl`), filas con
  ícono cuadrado redondeado de color + etiqueta + valor, separador de 1px salvo la última.
- **Sheet** — modal deslizable desde abajo con asa, "Cancelar" (izq.) y "Guardar/Listo" (der., en azul).
  TODO formulario (movimiento, activo, deuda, ajustes) se abre como Sheet.
- **SegmentedControl** — selector Gasto/Ingreso/Ahorro, vistas de Análisis y tipos de Patrimonio.
- **ProgressRing** — anillo circular estilo Apple Fitness para el avance de metas de fondos.
- **IOSSwitch** — interruptor iOS (gasto fijo, modo oscuro).
- **Eliminar** (decisión de la Fase 8): en Movimientos se borra **deslizando la fila
  hacia la izquierda** (acción roja con papelera), porque esas filas no se editan;
  en Patrimonio y Deudas se borra con el botón "Eliminar" dentro del Sheet de edición.
  Ambos caminos piden confirmación con `Alert`.
- Barra inferior de 5 pestañas: Inicio, Movimientos, Patrimonio, Deudas, Análisis.
  Ajustes se abre como Sheet desde Inicio.
- Íconos automáticos por palabra clave del nombre del activo (`fondoStyle`/`activoStyle`
  del prototipo): "emerg"→ShieldCheck rojo, "educ"→GraduationCap azul, "vacac/viaje"→Plane teal,
  "navidad/regal"→Gift morado, default fondo→PiggyBank verde; bienes: vehículo→Car naranja,
  inmueble→Home azul, default→Package gris; inversión→TrendingUp verde.

## Modelo de datos (secciones 5 y 6 del plan)

El esquema existe DOS veces y debe mantenerse en paridad (columna a columna,
CHECK a CHECK): local en `src/lib/db.ts` (SQLite, fuente de verdad) y remoto en
`supabase/migrations/` (PostgreSQL, respaldo). Diferencias deliberadas del lado
local: ids TEXT (UUID de expo-crypto), fechas TEXT ISO-8601, `fijo` INTEGER 0/1,
jsonb como TEXT serializado, columna extra `sin_respaldar` en cada tabla, y
tablas solo-locales `lapidas` (cola de borrados remotos) y `config_local`
(usuario_actual, ultimo_respaldo…). Si tocas un esquema, toca el otro y pasa el
supabase-schema-guardian.

Las migraciones ya aplicadas NO se editan nunca (ni `MIGRACION_1` en `db.ts` ni
`0001_...sql`): todo cambio entra como migración nueva en ambos lados, con su
bump de `PRAGMA user_version` local y su archivo `NNNN_*.sql` remoto.

Esquema remoto: `supabase/migrations/0001_esquema_inicial.sql`. Todas las tablas tienen
`user_id uuid NOT NULL → auth.users` con **RLS activado** y políticas
`SELECT/INSERT/UPDATE/DELETE` con `auth.uid() = user_id` — salvo `movimientos`,
que **no tiene política DELETE a propósito**: el borrado es siempre lógico
(`UPDATE ... SET deleted_at = now()`); RLS bloquea el DELETE físico.
Los campos condicionales por tipo también tienen CHECK (`fijo` solo en gastos,
`activo_id` solo en ahorros, `meta` solo en fondos, `monto_invertido` solo en inversiones).

- **movimientos**: `tipo IN ('ingreso','gasto','ahorro')`, `monto > 0` (CHECK),
  `categoria`, `descripcion` (texto libre opcional — nota tipo "Chicles"; **no**
  participa en ningún cálculo, la categoría es la que manda. La escribe el
  usuario en el formulario y, deliberadamente, también la app al aportar a un
  fondo desde Patrimonio: guarda "Aporte desde Patrimonio" para que el historial
  distinga ese origen),
  `fijo boolean` (solo gastos), `activo_id → activos ON DELETE SET NULL`
  (solo ahorros; la UI debe tolerar `activo_id` nulo en ahorros históricos),
  `fecha`, `created_at`, `deleted_at` (**soft delete**: nunca DELETE físico, se marca fecha;
  toda consulta de historial filtra `deleted_at IS NULL`).
- **activos**: generaliza fondos/bienes/inversiones. `tipo IN ('fondo','bien','inversion')`,
  `valor_actual >= 0`, `meta` (solo fondo, `>= 0`), `categoria` libre (bien/inversión),
  `monto_invertido` (solo inversión), `updated_at` (se refresca solo, vía trigger).
- **deudas**: `cuota > 0`, `plazo_total > 0`, `0 <= meses_restantes <= plazo_total` (CHECK).
- **categorias**: `tipo IN ('ingreso','gasto')`, única por `(user_id, tipo, nombre)`.
- **perfil_configuracion**: PK = `user_id` (1:1), `moneda` (default `$`),
  `tema IN ('claro','oscuro')`, `presupuesto_sueldo jsonb` default
  `{necesidades:50, ahorro:35, gustos:15}`, `presupuesto_extra jsonb` default `{ahorro:80, gustos:20}`.

Validación en dos capas: la UI bloquea entradas inválidas (UX), pero la barrera real
son los CHECK + RLS en la base. Confirmación obligatoria antes de eliminar activos o deudas.

## Reglas de negocio del presupuesto automático (sección 7.5)

1. Un ingreso se clasifica por su categoría: **"Sueldo" → regla sueldo; cualquier otra
   (Décimo, bonos, etc.) → regla extra** (`tipoIngreso()` del prototipo).
2. Regla sueldo reparte en **Necesidades / Ahorro / Gustos** (default 50/35/15).
   Regla extra reparte en **Ahorro / Gustos** (default 80/20). Porcentajes configurables
   por separado en Ajustes; **advertir si una regla no suma 100%** (texto en rojo).
3. Al escribir el monto de un ingreso en el formulario, mostrar **en vivo** el desglose
   sugerido según su regla, antes de guardar.
4. Presupuesto sugerido del período: `necesidades = sueldos × %necesidades`;
   `ahorro = sueldos × %ahorro + extras × %ahorroExtra`;
   `gustos = sueldos × %gustos + extras × %gustosExtra`.
5. Comparativa real vs. sugerido (barras en Inicio): Necesidades ↔ gastos con `fijo=true` (azul),
   Ahorro ↔ movimientos tipo ahorro (morado), Gustos ↔ gastos con `fijo=false` (naranja).

## Otras reglas de negocio clave

- **El período es el mes calendario** (decisión de Elmer, 2026-08-14): Inicio y
  Movimientos muestran solo el mes seleccionado, con `SelectorMes` para navegar a
  meses anteriores (nunca al futuro). La clave del mes se calcula SIEMPRE en hora
  local con `src/lib/periodo.ts` (`claveMesDeISO`), nunca cortando el texto ISO:
  las fechas se guardan en UTC y un gasto de la tarde del día 31 caería en el mes
  siguiente. Patrimonio neto, activos y deudas son estado actual, no del período.
- **Aportar a un fondo desde Patrimonio crea su movimiento de ahorro**
  (decisión de Elmer, 2026-08-14), para que cuente en la barra de Ahorro, aparezca
  en el historial y se pueda deshacer. El "Saldo inicial" al CREAR un fondo es
  saldo de apertura y no genera movimiento.

- **Anillo de Inicio (decisión de Elmer, 2026-08-13 — difiere del prototipo):**
  muestra el **disponible del período**, no el fondo principal (que ya tiene barra
  en "Tus fondos"). Se llena con lo comprometido (gastos + ahorros) sobre los
  ingresos; color verde si `disponible >= 0`, rojo si se sobregiró; el centro
  muestra el monto disponible. No existe fila aparte "Disponible este mes".

- Guardar un **Ahorro** exige activo destino (fondo o inversión, no bienes) e
  **incrementa automáticamente** su `valor_actual`.
- **Saldo de deuda** = `cuota × meses_restantes` (simplificado, sin interés).
  Progreso = meses pagados / plazo total.
- **Patrimonio neto** = suma de `valor_actual` de todos los activos − suma de saldos de deudas.
  (Puede ser negativo; la UI lo trata como normal y muestra la tendencia.)
- **Ganancia de inversión** = `valor_actual − monto_invertido` (mostrar monto y %, verde/rojo).
- Signos en historial: ingreso `+` verde, gasto `-` texto normal, ahorro `→` morado.
- Formato de moneda: símbolo configurable + miles con coma y 2 decimales (`fmt()` del prototipo).

## Flujo de trabajo

- Seguir el cronograma de la sección 9 del plan, **una fase a la vez**, esperando
  confirmación del usuario antes de pasar a la siguiente.
- Estado: Fases 0 a 6 completadas y validadas en Expo Go (entorno y esquemas;
  SQLite local + respaldo + Face ID + 5 pestañas; Movimientos; Patrimonio;
  Deudas; Presupuesto y tablero de Inicio; Análisis con victory-native).
  Fase 7 (Ajustes) implementada. Falta la Fase 8 (Pulido).
- Subagentes en `.claude/agents/`: usar **supabase-schema-guardian** tras tocar SQL,
  **ios-style-reviewer** tras crear/editar pantallas o componentes, **qa-tester**
  al cerrar una fase o cuando algo se rompa (funcionamiento, datos, conectividad,
  casos límite, layout y seguridad), y **rn-porter** para portar piezas del
  prototipo web a React Native.
- `npx tsc --noEmit` y `npx expo export` **no detectan errores de layout**: que
  compile no significa que se vea bien. En componentes de geometría (barras,
  anillos, contenedores de gráficos) las medidas van en píxeles explícitos, nunca
  en porcentajes sobre padres sin alto ni dependiendo de una clase de NativeWind.
- Comandos: `npx expo start` (dev server para Expo Go), `npx tsc --noEmit` (typecheck),
  `npx expo-doctor` (diagnóstico).
