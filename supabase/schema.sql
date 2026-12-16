-- ============================================================================
-- Tally (F&A) - Flujo & Ahorro
-- Esquema de Base de Datos para Supabase (PostgreSQL)
-- Acceso inicial sin fricción mediante session_id anónimo
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Tipos enumerados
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

-- Tabla 2: jornadas (Bolsillo del día) - creada antes para FK
CREATE TABLE IF NOT EXISTS public.jornadas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  nombre TEXT NOT NULL DEFAULT 'Presupuesto hoy',
  presupuesto_inicial INTEGER NOT NULL CHECK (presupuesto_inicial > 0),
  estado estado_jornada NOT NULL DEFAULT 'activa',
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla 1: movimientos
CREATE TABLE IF NOT EXISTS public.movimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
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

-- Índices para consultas rápidas
CREATE INDEX IF NOT EXISTS idx_movimientos_session_fecha
  ON public.movimientos (session_id, fecha DESC);

CREATE INDEX IF NOT EXISTS idx_movimientos_jornada
  ON public.movimientos (jornada_id)
  WHERE jornada_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_jornadas_session_estado
  ON public.jornadas (session_id, estado);

-- Row Level Security (RLS) listo para acceso anónimo por session_id o Supabase Auth
ALTER TABLE public.jornadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos ENABLE ROW LEVEL SECURITY;

-- Políticas permisivas para el MVP sin login (filtradas por la app vía session_id)
CREATE POLICY "Acceso anónimo jornadas"
  ON public.jornadas
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Acceso anónimo movimientos"
  ON public.movimientos
  FOR ALL
  USING (true)
  WITH CHECK (true);
