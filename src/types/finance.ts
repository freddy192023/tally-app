export type TipoMovimiento = 'ingreso' | 'gasto' | 'ahorro';

export type Moneda = 'CLP' | 'USD' | 'ARS' | 'MXN';

export type EstadoJornada = 'activa' | 'cerrada';

export const CATEGORIAS_GASTO = [
  'Comida',
  'Supermercado',
  'Transporte',
  'Casa/Servicios',
  'Ocio',
  'Salud',
  'Compras',
  'Otros',
] as const;

export const CATEGORIAS_INGRESO = [
  'Sueldo',
  'Freelance',
  'Transferencia',
  'Venta',
  'Reembolso',
  'Otros',
] as const;

export const CATEGORIAS_AHORRO = [
  'Alcancía',
  'Fondo Emergencia',
  'Meta',
  'Inversión',
  'Otros',
] as const;

export type Categoria = string;

export interface Movimiento {
  id: string;
  tipo: TipoMovimiento;
  monto: number; // Entero en CLP
  moneda: Moneda;
  categoria: Categoria;
  nota?: string;
  fecha: string; // ISO string
  jornada_id?: string | null;
  boleta_url?: string | null;
}

export interface Jornada {
  id: string;
  nombre: string;
  presupuesto_inicial: number; // Entero en CLP
  estado: EstadoJornada;
  fecha: string; // YYYY-MM-DD
  created_at: string;
}

export interface ResumenFinanciero {
  totalIngresos: number;
  totalGastos: number;
  totalAhorros: number;
  dineroDisponible: number;
}

export interface EstadoBolsillo {
  jornada: Jornada;
  gastado: number;
  restante: number;
  porcentajeUsado: number;
}
