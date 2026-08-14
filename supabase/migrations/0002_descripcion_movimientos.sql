-- ============================================================
-- 0002 — Descripción libre y opcional de los movimientos.
--
-- Espejo de la migración local v2 de src/lib/db.ts (MIGRACION_2).
-- Ejecutar A MANO en el SQL Editor de Supabase.
--
-- Para qué: la categoría decide la matemática del presupuesto (necesidades,
-- ahorro o gustos), pero no alcanza para recordar en qué se fue el dinero en
-- compras pequeñas: cinco líneas de "Otro gasto $1.50" son indistinguibles.
-- La descripción es memoria del usuario, no entra en ningún cálculo.
--
-- Sin CHECK de longitud a propósito: SQLite no permite añadir restricciones a
-- una tabla existente, y el esquema local y el remoto deben mantener paridad.
-- El límite (60 caracteres) lo aplica el formulario.
-- ============================================================

alter table public.movimientos add column if not exists descripcion text;

comment on column public.movimientos.descripcion is
  'Nota libre del usuario (ej. "Chicles"). Opcional; no participa en el presupuesto.';
