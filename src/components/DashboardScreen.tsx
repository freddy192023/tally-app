import {
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  ChevronRight,
  PiggyBank,
  Receipt,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getCategoryVisual } from '../lib/categories';
import { formatCLP, formatFechaCorta } from '../lib/format';
import type { EstadoBolsillo, Movimiento, ResumenFinanciero } from '../types/finance';

interface DashboardScreenProps {
  resumen: ResumenFinanciero;
  bolsillo: EstadoBolsillo | null;
  movimientos: Movimiento[];
  isDemoMode: boolean;
  onOpenBolsilloConfig: () => void;
  onDeleteMovimiento: (id: string) => void;
  onLoadDemo: () => void;
  onExitDemo: () => void;
  onGoToSummary: () => void;
}

export function DashboardScreen({
  resumen,
  bolsillo,
  movimientos,
  isDemoMode,
  onOpenBolsilloConfig,
  onDeleteMovimiento,
  onLoadDemo,
  onExitDemo,
  onGoToSummary,
}: DashboardScreenProps) {
  const [selectedMov, setSelectedMov] = useState<Movimiento | null>(null);
  const ultimos = movimientos.slice(0, 12);

  useEffect(() => {
    if (!selectedMov) return;
    window.history.pushState({ tallyLayer: 'movDetail' }, '', '#detalle');
    const onPopState = () => {
      setSelectedMov(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [selectedMov]);

  const closeSelectedMov = () => {
    if (window.history.state?.tallyLayer === 'movDetail') {
      window.history.back();
    } else {
      setSelectedMov(null);
    }
  };

  const barColor =
    bolsillo && bolsillo.restante < 0
      ? 'bg-rose-500'
      : bolsillo && bolsillo.porcentajeUsado >= 80
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  return (
    <div className="space-y-4 px-4 pb-28 pt-4">
      {isDemoMode && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Estás viendo datos de ejemplo</span>
          </div>
          <button
            type="button"
            onClick={onExitDemo}
            className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-zinc-950 transition active:scale-95"
          >
            Salir del modo ejemplo
          </button>
        </div>
      )}
      {/* Tarjeta Principal: Dinero Disponible */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Dinero Disponible
          </span>
          <span className="rounded-full bg-zinc-800/90 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
            CLP
          </span>
        </div>

        <div
          className={`mt-2 text-4xl font-black tracking-tight tabular-nums ${
            resumen.dineroDisponible < 0 ? 'text-rose-400' : 'text-white'
          }`}
        >
          {formatCLP(resumen.dineroDisponible)}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-zinc-800/80 pt-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] text-zinc-400">Ingresos</p>
              <p className="text-sm font-bold text-zinc-100 tabular-nums">
                {formatCLP(resumen.totalIngresos)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
              <ArrowUpRight className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] text-zinc-400">Gastos</p>
              <p className="text-sm font-bold text-zinc-100 tabular-nums">
                {formatCLP(resumen.totalGastos)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Indicador Secundario: Total Ahorrado (Alcancía) */}
      <section className="flex items-center justify-between rounded-2xl border border-emerald-500/20 bg-emerald-950/25 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <PiggyBank className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-emerald-300/80">Total Ahorrado (Alcancía)</p>
            <p className="text-xl font-extrabold text-emerald-300 tabular-nums">
              {formatCLP(resumen.totalAhorros)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGoToSummary}
          className="rounded-xl p-2 text-emerald-400/80 transition active:scale-95 hover:bg-emerald-500/10"
          aria-label="Ver estadísticas de ahorro"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </section>

      {/* Widget: Bolsillo del Día */}
      {bolsillo ? (
        <section
          onClick={onOpenBolsilloConfig}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onOpenBolsilloConfig()}
          className="cursor-pointer rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4 transition active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                Bolsillo del Día
              </span>
              <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                {bolsillo.jornada.nombre}
              </span>
            </div>
            <span className="text-xs font-semibold text-emerald-400">Editar</span>
          </div>

          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <p className="text-[11px] text-zinc-400">Saldo restante hoy</p>
              <p
                className={`text-2xl font-black tabular-nums ${
                  bolsillo.restante < 0 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {formatCLP(bolsillo.restante)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-zinc-400">
                Gastado: <span className="font-semibold text-zinc-200">{formatCLP(bolsillo.gastado)}</span>
              </p>
              <p className="text-[11px] text-zinc-500">
                Tope: {formatCLP(bolsillo.jornada.presupuesto_inicial)}
              </p>
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${Math.min(100, Math.max(0, bolsillo.porcentajeUsado))}%` }}
            />
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={onOpenBolsilloConfig}
          className="flex w-full items-center justify-between rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 px-4 py-3.5 text-left transition active:scale-[0.99] hover:border-zinc-600"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-200">Activar Bolsillo del Día</p>
              <p className="text-xs text-zinc-400">Fija un tope para tus gastos de hoy</p>
            </div>
          </div>
          <span className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-emerald-400">
            Configurar
          </span>
        </button>
      )}

      {/* Lista de últimos movimientos */}
      <section className="pt-1">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-wide text-zinc-300">
            Últimos movimientos
          </h2>
          {movimientos.length > 0 && (
            <button
              type="button"
              onClick={onGoToSummary}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Ver todos ({movimientos.length})
            </button>
          )}
        </div>

        {ultimos.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6 text-center">
            <Receipt className="mx-auto h-8 w-8 text-zinc-500" />
            <p className="mt-2 text-sm font-semibold text-zinc-200">
              Sin movimientos todavía
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Toca el botón <span className="font-bold text-emerald-400">+</span> abajo para anotar un gasto, ingreso o escanear una boleta en menos de 5 segundos.
            </p>
            <button
              type="button"
              onClick={onLoadDemo}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition active:scale-95 hover:bg-zinc-700"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              Cargar datos de ejemplo
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {ultimos.map((m) => {
              const vis = getCategoryVisual(m.categoria);
              const sign = m.tipo === 'gasto' ? '-' : '+';
              const amountColor =
                m.tipo === 'ingreso'
                  ? 'text-emerald-400'
                  : m.tipo === 'ahorro'
                    ? 'text-sky-400'
                    : 'text-zinc-100';

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMov(m)}
                  className="flex w-full items-center justify-between rounded-2xl border border-zinc-800/70 bg-zinc-900/70 px-3.5 py-3 text-left transition active:scale-[0.99] hover:border-zinc-700"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${vis.bgClass} ${vis.textClass}`}
                    >
                      {vis.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-zinc-100">
                          {m.nota || m.categoria}
                        </p>
                        {m.boleta_url && (
                          <Camera className="h-3 w-3 shrink-0 text-zinc-400" />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-400">
                        <span>{m.categoria}</span>
                        <span>•</span>
                        <span>{formatFechaCorta(m.fecha)}</span>
                        {m.jornada_id && (
                          <span className="rounded bg-emerald-500/10 px-1.5 py-0.2 text-[10px] font-medium text-emerald-400">
                            Bolsillo
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className={`ml-3 shrink-0 text-sm font-bold tabular-nums ${amountColor}`}>
                    {sign}
                    {formatCLP(m.monto)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal de detalle de movimiento */}
      {selectedMov && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          onClick={closeSelectedMov}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-300">
                {selectedMov.tipo} • {selectedMov.categoria}
              </span>
              <button
                type="button"
                onClick={closeSelectedMov}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 text-3xl font-black text-white tabular-nums">
              {selectedMov.tipo === 'gasto' ? '-' : '+'}
              {formatCLP(selectedMov.monto)}
            </div>
            <p className="mt-1 text-sm text-zinc-300">
              {selectedMov.nota || 'Sin nota'}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {formatFechaCorta(selectedMov.fecha)}
            </p>

            {selectedMov.boleta_url && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
                <img
                  src={selectedMov.boleta_url}
                  alt="Boleta adjunta"
                  className="max-h-64 w-full object-contain"
                />
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  onDeleteMovimiento(selectedMov.id);
                  closeSelectedMov();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-sm font-bold text-rose-400 transition active:scale-95"
              >
                <Trash2 className="h-4 w-4" />
                Eliminar
              </button>
              <button
                type="button"
                onClick={closeSelectedMov}
                className="flex-1 rounded-2xl bg-zinc-800 py-3 text-sm font-bold text-white transition active:scale-95"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
