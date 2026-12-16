import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  EstadoBolsillo,
  Jornada,
  Movimiento,
  ResumenFinanciero,
} from '../types/finance';
import { toLocalDateInput } from './format';

const STORAGE_KEYS = {
  SESSION_ID: 'tally_fa_session_id',
  MOVIMIENTOS: 'tally_fa_movimientos_v1',
  JORNADAS: 'tally_fa_jornadas_v1',
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let supabaseClient: SupabaseClient | null = null;
if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

export function isSupabaseConfigured(): boolean {
  return supabaseClient !== null;
}

export function getOrCreateSessionId(): string {
  let id = localStorage.getItem(STORAGE_KEYS.SESSION_ID);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(STORAGE_KEYS.SESSION_ID, id);
  }
  return id;
}

export function generateId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ============================================================================
// Persistencia Local (siempre disponible, 0 fricción) + Sync opcional Supabase
// ============================================================================

export function loadMovimientosLocal(): Movimiento[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MOVIMIENTOS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Movimiento[];
    return parsed.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  } catch {
    return [];
  }
}

export function saveMovimientosLocal(movimientos: Movimiento[]): void {
  localStorage.setItem(STORAGE_KEYS.MOVIMIENTOS, JSON.stringify(movimientos));
}

export function loadJornadasLocal(): Jornada[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.JORNADAS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Jornada[];
    return parsed.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch {
    return [];
  }
}

export function saveJornadasLocal(jornadas: Jornada[]): void {
  localStorage.setItem(STORAGE_KEYS.JORNADAS, JSON.stringify(jornadas));
}

export async function syncMovimientoToSupabase(mov: Movimiento): Promise<void> {
  if (!supabaseClient) return;
  const session_id = getOrCreateSessionId();
  await supabaseClient.from('movimientos').upsert({
    id: mov.id,
    session_id,
    tipo: mov.tipo,
    monto: Math.round(mov.monto),
    moneda: mov.moneda,
    categoria: mov.categoria,
    nota: mov.nota || null,
    fecha: mov.fecha,
    jornada_id: mov.jornada_id || null,
    boleta_url: mov.boleta_url || null,
  });
}

export async function deleteMovimientoFromSupabase(id: string): Promise<void> {
  if (!supabaseClient) return;
  await supabaseClient.from('movimientos').delete().eq('id', id);
}

export async function syncJornadaToSupabase(jornada: Jornada): Promise<void> {
  if (!supabaseClient) return;
  const session_id = getOrCreateSessionId();
  await supabaseClient.from('jornadas').upsert({
    id: jornada.id,
    session_id,
    nombre: jornada.nombre,
    presupuesto_inicial: Math.round(jornada.presupuesto_inicial),
    estado: jornada.estado,
    fecha: jornada.fecha,
    created_at: jornada.created_at,
  });
}

export async function fetchFromSupabase(): Promise<{
  movimientos: Movimiento[];
  jornadas: Jornada[];
} | null> {
  if (!supabaseClient) return null;
  const session_id = getOrCreateSessionId();

  const [movRes, jorRes] = await Promise.all([
    supabaseClient
      .from('movimientos')
      .select('id, tipo, monto, moneda, categoria, nota, fecha, jornada_id, boleta_url')
      .eq('session_id', session_id)
      .order('fecha', { ascending: false }),
    supabaseClient
      .from('jornadas')
      .select('id, nombre, presupuesto_inicial, estado, fecha, created_at')
      .eq('session_id', session_id)
      .order('created_at', { ascending: false }),
  ]);

  if (movRes.error || jorRes.error) {
    return null;
  }

  return {
    movimientos: (movRes.data ?? []) as Movimiento[],
    jornadas: (jorRes.data ?? []) as Jornada[],
  };
}

// ============================================================================
// Lógica de Negocio
// ============================================================================

/**
 * 1. Dinero Disponible General: Total Ingresos - Total Gastos - Total Ahorros
 * 2. Total Ahorrado (Alcancía): Suma acumulada de movimientos con tipo = 'ahorro'
 */
export function calcularResumen(movimientos: Movimiento[]): ResumenFinanciero {
  let totalIngresos = 0;
  let totalGastos = 0;
  let totalAhorros = 0;

  for (const m of movimientos) {
    if (m.tipo === 'ingreso') totalIngresos += m.monto;
    else if (m.tipo === 'gasto') totalGastos += m.monto;
    else if (m.tipo === 'ahorro') totalAhorros += m.monto;
  }

  return {
    totalIngresos,
    totalGastos,
    totalAhorros,
    dineroDisponible: totalIngresos - totalGastos - totalAhorros,
  };
}

/**
 * 3. Bolsillo del Día: Jornada activa y cálculo en tiempo real de lo gastado
 */
export function calcularEstadoBolsillo(
  jornadas: Jornada[],
  movimientos: Movimiento[]
): EstadoBolsillo | null {
  const activa = jornadas.find((j) => j.estado === 'activa');
  if (!activa) return null;

  const gastado = movimientos
    .filter((m) => m.tipo === 'gasto' && m.jornada_id === activa.id)
    .reduce((sum, m) => sum + m.monto, 0);

  const restante = activa.presupuesto_inicial - gastado;
  const porcentajeUsado =
    activa.presupuesto_inicial > 0
      ? Math.min(100, Math.round((gastado / activa.presupuesto_inicial) * 100))
      : 0;

  return {
    jornada: activa,
    gastado,
    restante,
    porcentajeUsado,
  };
}

/**
 * Genera datos de demostración realistas en CLP para probar la app al instante
 */
export function crearDatosDemo(): { movimientos: Movimiento[]; jornadas: Jornada[] } {
  const now = Date.now();
  const h = (horasAtras: number) => new Date(now - horasAtras * 3600 * 1000).toISOString();
  const jornadaId = generateId();

  const jornadas: Jornada[] = [
    {
      id: jornadaId,
      nombre: 'Presupuesto hoy',
      presupuesto_inicial: 45000,
      estado: 'activa',
      fecha: toLocalDateInput(),
      created_at: h(8),
    },
  ];

  const movimientos: Movimiento[] = [
    {
      id: generateId(),
      tipo: 'gasto',
      monto: 1200,
      moneda: 'CLP',
      categoria: 'Comida',
      nota: 'Botella de agua',
      fecha: h(1),
      jornada_id: jornadaId,
    },
    {
      id: generateId(),
      tipo: 'gasto',
      monto: 18500,
      moneda: 'CLP',
      categoria: 'Supermercado',
      nota: 'Supermercado Líder',
      fecha: h(3),
      jornada_id: jornadaId,
    },
    {
      id: generateId(),
      tipo: 'gasto',
      monto: 3400,
      moneda: 'CLP',
      categoria: 'Comida',
      nota: 'Café y medialuna',
      fecha: h(5),
      jornada_id: jornadaId,
    },
    {
      id: generateId(),
      tipo: 'ahorro',
      monto: 120000,
      moneda: 'CLP',
      categoria: 'Alcancía',
      nota: 'Ahorro mensual',
      fecha: h(48),
      jornada_id: null,
    },
    {
      id: generateId(),
      tipo: 'gasto',
      monto: 42000,
      moneda: 'CLP',
      categoria: 'Casa/Servicios',
      nota: 'Cuenta luz e internet',
      fecha: h(72),
      jornada_id: null,
    },
    {
      id: generateId(),
      tipo: 'gasto',
      monto: 14900,
      moneda: 'CLP',
      categoria: 'Transporte',
      nota: 'Carga Bip! y Uber',
      fecha: h(96),
      jornada_id: null,
    },
    {
      id: generateId(),
      tipo: 'ingreso',
      monto: 850000,
      moneda: 'CLP',
      categoria: 'Sueldo',
      nota: 'Sueldo mensual',
      fecha: h(120),
      jornada_id: null,
    },
  ];

  return { movimientos, jornadas };
}
