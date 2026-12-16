-- ============================================================================
-- Migración 002: Perfiles privados con user_id y RLS estricto
-- ============================================================================

-- 1. Agregar columna user_id referenciando auth.users(id)
ALTER TABLE public.jornadas
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.movimientos
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Hacer session_id opcional (legacy) ya que ahora la propiedad es por user_id
ALTER TABLE public.jornadas
  ALTER COLUMN session_id DROP NOT NULL;

ALTER TABLE public.movimientos
  ALTER COLUMN session_id DROP NOT NULL;

-- 2. Índices por user_id para consultas rápidas
CREATE INDEX IF NOT EXISTS idx_jornadas_user_estado
  ON public.jornadas (user_id, estado);

CREATE INDEX IF NOT EXISTS idx_movimientos_user_fecha
  ON public.movimientos (user_id, fecha DESC);

-- 3. Reemplazar políticas anónimas por políticas privadas (auth.uid() = user_id)
DROP POLICY IF EXISTS "Acceso anónimo jornadas" ON public.jornadas;
DROP POLICY IF EXISTS "Acceso anónimo movimientos" ON public.movimientos;

DROP POLICY IF EXISTS "Usuarios ven sus propias jornadas" ON public.jornadas;
CREATE POLICY "Usuarios ven sus propias jornadas"
  ON public.jornadas
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuarios ven sus propios movimientos" ON public.movimientos;
CREATE POLICY "Usuarios ven sus propios movimientos"
  ON public.movimientos
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
