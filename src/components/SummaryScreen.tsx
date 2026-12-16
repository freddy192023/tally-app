import { PiggyBank, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getCategoryVisual } from '../lib/categories';
import { formatCLP, formatFechaCorta } from '../lib/format';
import type { Movimiento, TipoMovimiento } from '../types/finance';

interface SummaryScreenProps {
  movimientos: Movimiento[];
  onDeleteMovimiento: (id: string) => void;
}

export function SummaryScreen({ movimientos, onDeleteMovimiento }: SummaryScreenProps) {
  const [filtroTipo, setFiltroTipo] = useState<'todos' | TipoMovimiento>('todos');
  const [busqueda, setBusqueda] = useState('');

  const now = new Date();
  const mesActual = now.getMonth();
  const anioActual = now.getFullYear();

  const nombreMes = now.toLocaleDateString('es-CL', {
    month: 'long',
    year: 'numeric',
  });

  const statsMes = useMemo(() => {
    const delMes = movimientos.filter((m) => {
      const d = new Date(m.fecha);
      return d.getMonth() === mesActual && d.getFullYear() === anioActual;
    });

    let ingresos = 0;
    let gastos = 0;
    let ahorros = 0;
    const porCategoria: Record<string, number> = {};

    for (const m of delMes) {
      if (m.tipo === 'ingreso') ingresos += m.monto;
      else if (m.tipo === 'ahorro') ahorros += m.monto;
      else if (m.tipo === 'gasto') {
        gastos += m.monto;
        porCategoria[m.categoria] = (porCategoria[m.categoria] || 0) + m.monto;
      }
    }

    const categoriasOrdenadas = Object.entries(porCategoria)
      .sort((a, b) => b[1] - a[1])
      .map(([categoria, total]) => ({
        categoria,
        total,
        porcentaje: gastos > 0 ? Math.round((total / gastos) * 100) : 0,
      }));

    return { ingresos, gastos, ahorros, categoriasOrdenadas };
  }, [movimientos, mesActual, anioActual]);

  const historialFiltrado = useMemo(() => {
    return movimientos.filter((m) => {
      if (filtroTipo !== 'todos' && m.tipo !== filtroTipo) return false;
      if (busqueda.trim()) {
        const q = busqueda.toLowerCase();
        const matchNota = (m.nota || '').toLowerCase().includes(q);
        const matchCat = m.categoria.toLowerCase().includes(q);
        return matchNota || matchCat;
      }
      return true;
    });
  }, [movimientos, filtroTipo, busqueda]);

  const tasaAhorro =
    statsMes.ingresos > 0
      ? Math.round((statsMes.ahorros / statsMes.ingresos) * 100)
      : 0;

  return (
    <div className="space-y-4 px-4 pb-28 pt-4">
      <div>
        <h2 className="text-xl font-black capitalize text-white">{nombreMes}</h2>
        <p className="text-xs text-zinc-400">Resumen mensual de flujo y ahorro</p>
      </div>

      {/* Tarjetas resumen del mes */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3">
          <p className="text-[11px] text-zinc-400">Ingresos</p>
          <p className="mt-1 text-sm font-black text-emerald-400 tabular-nums">
            {formatCLP(statsMes.ingresos)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3">
          <p className="text-[11px] text-zinc-400">Gastos</p>
          <p className="mt-1 text-sm font-black text-rose-400 tabular-nums">
            {formatCLP(statsMes.gastos)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3">
          <p className="text-[11px] text-zinc-400">Ahorro</p>
          <p className="mt-1 text-sm font-black text-sky-400 tabular-nums">
            {formatCLP(statsMes.ahorros)}
          </p>
        </div>
      </div>

      {/* Evolución del ahorro */}
      <section className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Ahorro del mes
            </span>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
            {tasaAhorro}% de ingresos
          </span>
        </div>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all"
            style={{ width: `${Math.min(100, Math.max(4, tasaAhorro))}%` }}
          />
        </div>
      </section>

      {/* Desglose por categoría */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <h3 className="text-sm font-bold text-white">Gastos por categoría</h3>

        {statsMes.categoriasOrdenadas.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-400">
            No hay gastos registrados este mes.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {statsMes.categoriasOrdenadas.map(({ categoria, total, porcentaje }) => {
              const vis = getCategoryVisual(categoria);
              return (
                <div key={categoria}>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={vis.textClass}>{vis.icon}</span>
                      <span className="font-semibold text-zinc-200">{categoria}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="text-zinc-400">{porcentaje}%</span>
                      <span className="font-bold text-white">{formatCLP(total)}</span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`h-full rounded-full ${vis.barColor}`}
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Historial completo filtrable */}
      <section className="space-y-3 pt-1">
        <h3 className="text-sm font-bold text-white">Historial completo</h3>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nota o categoría..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(['todos', 'gasto', 'ingreso', 'ahorro'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFiltroTipo(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                filtroTipo === f
                  ? 'bg-white text-zinc-950'
                  : 'border border-zinc-800 bg-zinc-900 text-zinc-400'
              }`}
            >
              {f === 'todos' ? 'Todos' : `${f}s`}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {historialFiltrado.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              No se encontraron movimientos.
            </p>
          ) : (
            historialFiltrado.map((m) => {
              const vis = getCategoryVisual(m.categoria);
              const sign = m.tipo === 'gasto' ? '-' : '+';
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-2xl border border-zinc-800/70 bg-zinc-900/60 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${vis.bgClass} ${vis.textClass}`}
                    >
                      {vis.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-100">
                        {m.nota || m.categoria}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {m.categoria} • {formatFechaCorta(m.fecha)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        m.tipo === 'ingreso'
                          ? 'text-emerald-400'
                          : m.tipo === 'ahorro'
                            ? 'text-sky-400'
                            : 'text-zinc-100'
                      }`}
                    >
                      {sign}
                      {formatCLP(m.monto)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteMovimiento(m.id)}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                      aria-label="Eliminar movimiento"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
