import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  EstadoBolsillo,
  Jornada,
  Movimiento,
  ResumenFinanciero,
} from '../types/finance';
import { toLocalDateInput } from './format';

const STORAGE_KEYS = {
  MOVIMIENTOS_PREFIX: 'tally_fa_movimientos_v2_',
  JORNADAS_PREFIX: 'tally_fa_jornadas_v2_',
  DEMO_MODE_PREFIX: 'tally_fa_demo_mode_',
  DEMO_BACKUP_PREFIX: 'tally_fa_demo_backup_',
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let supabaseClient: SupabaseClient | null = null;
if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  return supabaseClient;
}

export function isSupabaseConfigured(): boolean {
  return supabaseClient !== null;
}

export function generateId(): string {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ============================================================================
// Persistencia Local aislada por userId + Sync privado en Supabase
// ============================================================================

export function loadMovimientosLocal(userId: string): Movimiento[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEYS.MOVIMIENTOS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Movimiento[];
    return parsed.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  } catch {
    return [];
  }
}

export function saveMovimientosLocal(userId: string, movimientos: Movimiento[]): void {
  localStorage.setItem(
    `${STORAGE_KEYS.MOVIMIENTOS_PREFIX}${userId}`,
    JSON.stringify(movimientos)
  );
}

export function loadJornadasLocal(userId: string): Jornada[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEYS.JORNADAS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Jornada[];
    return parsed.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  } catch {
    return [];
  }
}

export function saveJornadasLocal(userId: string, jornadas: Jornada[]): void {
  localStorage.setItem(
    `${STORAGE_KEYS.JORNADAS_PREFIX}${userId}`,
    JSON.stringify(jornadas)
  );
}

export async function syncMovimientoToSupabase(
  userId: string,
  mov: Movimiento
): Promise<void> {
  if (!supabaseClient) return;
  await supabaseClient.from('movimientos').upsert({
    id: mov.id,
    user_id: userId,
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

export function setDemoModeFlag(userId: string, active: boolean): void {
  if (active) {
    localStorage.setItem(`${STORAGE_KEYS.DEMO_MODE_PREFIX}${userId}`, 'true');
  } else {
    localStorage.removeItem(`${STORAGE_KEYS.DEMO_MODE_PREFIX}${userId}`);
  }
}

export function saveDemoBackup(
  userId: string,
  movimientos: Movimiento[],
  jornadas: Jornada[]
): void {
  localStorage.setItem(
    `${STORAGE_KEYS.DEMO_BACKUP_PREFIX}${userId}`,
    JSON.stringify({ movimientos, jornadas })
  );
}

export function popDemoBackup(userId: string): {
  movimientos: Movimiento[];
  jornadas: Jornada[];
} | null {
  const key = `${STORAGE_KEYS.DEMO_BACKUP_PREFIX}${userId}`;
  const raw = localStorage.getItem(key);
  localStorage.removeItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { movimientos: Movimiento[]; jornadas: Jornada[] };
  } catch {
    return null;
  }
}

export function isDemoDataActive(
  userId: string,
  _movimientos: Movimiento[],
  _jornadas: Jornada[]
): boolean {
  return localStorage.getItem(`${STORAGE_KEYS.DEMO_MODE_PREFIX}${userId}`) === 'true';
}

export async function clearUserData(userId: string): Promise<void> {
  saveMovimientosLocal(userId, []);
  saveJornadasLocal(userId, []);
  setDemoModeFlag(userId, false);
  if (!supabaseClient) return;
  await Promise.all([
    supabaseClient.from('movimientos').delete().eq('user_id', userId),
    supabaseClient.from('jornadas').delete().eq('user_id', userId),
  ]);
}

export async function syncJornadaToSupabase(
  userId: string,
  jornada: Jornada
): Promise<void> {
  if (!supabaseClient) return;
  await supabaseClient.from('jornadas').upsert({
    id: jornada.id,
    user_id: userId,
    nombre: jornada.nombre,
    presupuesto_inicial: Math.round(jornada.presupuesto_inicial),
    estado: jornada.estado,
    fecha: jornada.fecha,
    created_at: jornada.created_at,
  });
}

export async function fetchFromSupabase(userId: string): Promise<{
  movimientos: Movimiento[];
  jornadas: Jornada[];
} | null> {
  if (!supabaseClient) return null;

  const [movRes, jorRes] = await Promise.all([
    supabaseClient
      .from('movimientos')
      .select('id, tipo, monto, moneda, categoria, nota, fecha, jornada_id, boleta_url')
      .eq('user_id', userId)
      .order('fecha', { ascending: false }),
    supabaseClient
      .from('jornadas')
      .select('id, nombre, presupuesto_inicial, estado, fecha, created_at')
      .eq('user_id', userId)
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
