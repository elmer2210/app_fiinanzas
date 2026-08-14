-- ============================================================
-- Migración 0001: esquema inicial
-- App de Finanzas Personales — secciones 5 (Modelo de Datos) y
-- 6 (Seguridad y Validación) del Plan de Desarrollo.
-- Ejecutar en el SQL Editor del proyecto Supabase.
-- ============================================================

-- ---------- 5.2 Tabla: activos ----------
-- Generaliza fondos de ahorro, bienes (ej. vehículo) e inversiones.
create table public.activos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('fondo', 'bien', 'inversion')),
  nombre text not null check (char_length(trim(nombre)) > 0),
  categoria text,                -- subcategoría libre; aplica a bien/inversion
  meta numeric check (meta is null or meta >= 0),          -- solo tipo = fondo
  valor_actual numeric not null default 0 check (valor_actual >= 0),
  monto_invertido numeric check (monto_invertido is null or monto_invertido >= 0), -- solo tipo = inversion
  updated_at timestamptz not null default now(),
  -- Campos condicionales por tipo, exigidos también en la base (sección 6.1):
  constraint activos_meta_solo_fondo check (tipo = 'fondo' or meta is null),
  constraint activos_invertido_solo_inversion check (tipo = 'inversion' or monto_invertido is null),
  constraint activos_categoria_no_fondo check (tipo <> 'fondo' or categoria is null)
);

-- updated_at se mantiene solo (guardar un Ahorro actualiza valor_actual vía UPDATE).
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger activos_touch_updated_at
  before update on public.activos
  for each row execute function public.touch_updated_at();

-- ---------- 5.1 Tabla: movimientos ----------
create table public.movimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('ingreso', 'gasto', 'ahorro')),
  categoria text not null,       -- nombre de categoría, o del activo destino si tipo = ahorro
  monto numeric not null check (monto > 0),
  fijo boolean,                  -- solo gastos: fijo/necesario (true) o gusto (false)
  activo_id uuid references public.activos (id) on delete set null, -- solo tipo = ahorro
  fecha timestamptz not null default now(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,        -- borrado lógico (soft delete), sección 6.4
  -- Campos condicionales por tipo, exigidos también en la base (sección 6.1):
  constraint movimientos_fijo_solo_gasto check (tipo = 'gasto' or fijo is null),
  constraint movimientos_activo_solo_ahorro check (tipo = 'ahorro' or activo_id is null)
);

-- ---------- 5.3 Tabla: deudas ----------
create table public.deudas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null check (char_length(trim(nombre)) > 0),
  cuota numeric not null check (cuota > 0),
  plazo_total integer not null check (plazo_total > 0),
  meses_restantes integer not null
    check (meses_restantes >= 0 and meses_restantes <= plazo_total)
);

-- ---------- 5.4 Tabla: categorias ----------
create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null check (char_length(trim(nombre)) > 0),
  tipo text not null check (tipo in ('ingreso', 'gasto')),
  unique (user_id, tipo, nombre)
);

-- ---------- 5.5 Tabla: perfil_configuracion ----------
create table public.perfil_configuracion (
  user_id uuid primary key references auth.users (id) on delete cascade,
  moneda text not null default '$',
  tema text not null default 'claro' check (tema in ('claro', 'oscuro')),
  presupuesto_sueldo jsonb not null
    default '{"necesidades": 50, "ahorro": 35, "gustos": 15}'::jsonb,
  presupuesto_extra jsonb not null
    default '{"ahorro": 80, "gustos": 20}'::jsonb
);

-- ---------- Índices para consultas frecuentes ----------
create index movimientos_user_fecha_idx on public.movimientos (user_id, fecha desc)
  where deleted_at is null; -- el historial siempre filtra los borrados lógicamente
create index movimientos_activo_idx on public.movimientos (activo_id);
create index activos_user_idx on public.activos (user_id);
create index deudas_user_idx on public.deudas (user_id);
create index categorias_user_idx on public.categorias (user_id);

-- ============================================================
-- 6.3 Row Level Security: cada usuario solo lee/escribe sus filas
-- ============================================================

alter table public.movimientos enable row level security;
alter table public.activos enable row level security;
alter table public.deudas enable row level security;
alter table public.categorias enable row level security;
alter table public.perfil_configuracion enable row level security;

-- movimientos: SIN política DELETE a propósito — el plan exige borrado lógico
-- (sección 6.4). "Eliminar" un movimiento = UPDATE ... SET deleted_at = now().
-- Al no existir política, el DELETE físico queda bloqueado por RLS.
create policy "movimientos_select" on public.movimientos
  for select using (auth.uid() = user_id);
create policy "movimientos_insert" on public.movimientos
  for insert with check (auth.uid() = user_id);
create policy "movimientos_update" on public.movimientos
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- activos
create policy "activos_select" on public.activos
  for select using (auth.uid() = user_id);
create policy "activos_insert" on public.activos
  for insert with check (auth.uid() = user_id);
create policy "activos_update" on public.activos
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "activos_delete" on public.activos
  for delete using (auth.uid() = user_id);

-- deudas
create policy "deudas_select" on public.deudas
  for select using (auth.uid() = user_id);
create policy "deudas_insert" on public.deudas
  for insert with check (auth.uid() = user_id);
create policy "deudas_update" on public.deudas
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "deudas_delete" on public.deudas
  for delete using (auth.uid() = user_id);

-- categorias
create policy "categorias_select" on public.categorias
  for select using (auth.uid() = user_id);
create policy "categorias_insert" on public.categorias
  for insert with check (auth.uid() = user_id);
create policy "categorias_update" on public.categorias
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "categorias_delete" on public.categorias
  for delete using (auth.uid() = user_id);

-- perfil_configuracion
create policy "perfil_select" on public.perfil_configuracion
  for select using (auth.uid() = user_id);
create policy "perfil_insert" on public.perfil_configuracion
  for insert with check (auth.uid() = user_id);
create policy "perfil_update" on public.perfil_configuracion
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "perfil_delete" on public.perfil_configuracion
  for delete using (auth.uid() = user_id);
