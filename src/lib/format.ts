import type { Moneda } from '../types/finance';

/**
 * Formatea un monto entero en CLP sin decimales: $15.000, -$4.500
 */
export function formatCLP(monto: number, _moneda: Moneda = 'CLP'): string {
  const entero = Math.round(monto);
  const negativo = entero < 0;
  const absFormatted = Math.abs(entero)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}$${absFormatted}`;
}

/**
 * Formatea fecha ISO a texto corto legible en español (Hoy, Ayer, o 15 dic)
 */
export function formatFechaCorta(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';

  const hoy = new Date();
  const ayer = new Date();
  ayer.setDate(hoy.getDate() - 1);

  const mismaFecha = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const hora = fecha.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (mismaFecha(fecha, hoy)) return `Hoy, ${hora}`;
  if (mismaFecha(fecha, ayer)) return `Ayer, ${hora}`;

  const diaMes = fecha.toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
  });
  return `${diaMes}, ${hora}`;
}

/**
 * Convierte un Date a formato YYYY-MM-DD local
 */
export function toLocalDateInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Convierte un Date a formato YYYY-MM-DDTHH:mm local para <input type="datetime-local">
 */
export function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
