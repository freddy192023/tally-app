-- ============================================================================
-- Tally (F&A) - Flujo & Ahorro
-- Esquema completo de Base de Datos para Supabase (PostgreSQL)
-- Privacidad por usuario mediante Supabase Auth (auth.uid() = user_id)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$ BEGIN
  CREATE TYPE tipo_movimiento AS ENUM ('ingreso', 'gasto', 'ahorro');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE estado_jornada AS ENUM ('activa', 'cerrada');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.jornadas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT,
  nombre TEXT NOT NULL DEFAULT 'Presupuesto hoy',
  presupuesto_inicial INTEGER NOT NULL CHECK (presupuesto_inicial > 0),
  estado estado_jornada NOT NULL DEFAULT 'activa',
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.movimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT,
  tipo tipo_movimiento NOT NULL,
  monto INTEGER NOT NULL CHECK (monto > 0),
  moneda TEXT NOT NULL DEFAULT 'CLP',
  categoria TEXT NOT NULL,
  nota TEXT,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  jornada_id UUID REFERENCES public.jornadas(id) ON DELETE SET NULL,
  boleta_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_movimientos_user_fecha
  ON public.movimientos (user_id, fecha DESC);

CREATE INDEX IF NOT EXISTS idx_movimientos_jornada
  ON public.movimientos (jornada_id)
  WHERE jornada_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_jornadas_user_estado
  ON public.jornadas (user_id, estado);

ALTER TABLE public.jornadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos ENABLE ROW LEVEL SECURITY;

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
