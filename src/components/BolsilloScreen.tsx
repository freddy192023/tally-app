import { Check, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getCategoryVisual } from '../lib/categories';
import { formatCLP, formatFechaCorta } from '../lib/format';
import type { EstadoBolsillo, Movimiento } from '../types/finance';

interface BolsilloScreenProps {
  bolsillo: EstadoBolsillo | null;
  movimientos: Movimiento[];
  onSaveJornada: (nombre: string, presupuesto: number) => void;
  onCloseJornada: (id: string) => void;
}

export function BolsilloScreen({
  bolsillo,
  movimientos,
  onSaveJornada,
  onCloseJornada,
}: BolsilloScreenProps) {
  const activeJornada = bolsillo?.jornada ?? null;
  const [nombre, setNombre] = useState(activeJornada?.nombre ?? 'Presupuesto hoy');
  const [montoStr, setMontoStr] = useState(
    activeJornada ? String(activeJornada.presupuesto_inicial) : '100000'
  );
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setNombre(activeJornada?.nombre ?? 'Presupuesto hoy');
    setMontoStr(activeJornada ? String(activeJornada.presupuesto_inicial) : '100000');
  }, [activeJornada?.id, activeJornada?.nombre, activeJornada?.presupuesto_inicial]);

  const gastosJornada = activeJornada
    ? movimientos.filter((m) => m.tipo === 'gasto' && m.jornada_id === activeJornada.id)
    : [];

  const barColor =
    bolsillo && bolsillo.restante < 0
      ? 'bg-rose-500'
      : bolsillo && bolsillo.porcentajeUsado >= 80
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  const handleSave = () => {
    const val = parseInt(montoStr.replace(/[^\d]/g, '') || '0', 10);
    if (val <= 0) return;
    onSaveJornada(nombre.trim() || 'Presupuesto hoy', val);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <div className="space-y-4 px-4 pb-28 pt-4">
      <div>
        <h2 className="text-xl font-black text-white">Bolsillo del Día</h2>
        <p className="text-xs text-zinc-400">
          Fija un presupuesto puntual para controlar tus gastos de hoy
        </p>
      </div>

      {/* Estado actual si hay bolsillo activo */}
      {bolsillo && (
        <section className="rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                {bolsillo.jornada.nombre}
              </span>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
              Activo
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <p className="text-xs text-zinc-400">Saldo restante hoy</p>
              <p
                className={`text-3xl font-black tabular-nums ${
                  bolsillo.restante < 0 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {formatCLP(bolsillo.restante)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-400">
                Gastado:{' '}
                <span className="font-bold text-zinc-200">
                  {formatCLP(bolsillo.gastado)}
                </span>
              </p>
              <p className="text-xs text-zinc-500">
                Tope: {formatCLP(bolsillo.jornada.presupuesto_inicial)}
              </p>
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{
                width: `${Math.min(100, Math.max(0, bolsillo.porcentajeUsado))}%`,
              }}
            />
          </div>
        </section>
      )}

      {/* Formulario iniciar / editar bolsillo */}
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-5">
        <h3 className="text-base font-extrabold text-white">
          {activeJornada ? 'Editar Bolsillo del Día' : 'Iniciar Bolsillo del Día'}
        </h3>
        <p className="mt-1 text-xs text-zinc-400">
          Cada gasto que registres mientras esté activo se descontará de aquí automáticamente.
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-semibold text-zinc-400">
              Nombre de la jornada
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Salida sábado, Presupuesto hoy"
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-400">
              Presupuesto inicial (CLP)
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={montoStr}
              onChange={(e) => setMontoStr(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-2xl font-black text-white focus:border-emerald-500 focus:outline-none"
            />
            <div className="mt-2 flex gap-2">
              {[20000, 50000, 100000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setMontoStr(String(val))}
                  className="rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-200 transition active:scale-95"
                >
                  {formatCLP(val)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-black text-zinc-950 transition active:scale-[0.98]"
        >
          <Check className="h-4 w-4" />
          {savedFeedback
            ? '¡Guardado!'
            : activeJornada
              ? 'Actualizar Bolsillo'
              : 'Activar Bolsillo'}
        </button>

        {activeJornada && (
          <button
            type="button"
            onClick={() => onCloseJornada(activeJornada.id)}
            className="mt-2.5 w-full rounded-2xl border border-zinc-700 bg-transparent py-3 text-xs font-bold text-zinc-300 transition hover:bg-zinc-800"
          >
            Cerrar jornada actual
          </button>
        )}
      </section>

      {/* Gastos descontados de este bolsillo */}
      {activeJornada && (
        <section className="space-y-2 pt-1">
          <h3 className="text-sm font-bold text-zinc-300">
            Gastos en este bolsillo ({gastosJornada.length})
          </h3>
          {gastosJornada.length === 0 ? (
            <p className="rounded-2xl border border-zinc-800/70 bg-zinc-900/40 p-4 text-center text-xs text-zinc-500">
              Aún no has registrado gastos en este bolsillo.
            </p>
          ) : (
            gastosJornada.map((m) => {
              const vis = getCategoryVisual(m.categoria);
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
                  <span className="text-sm font-bold text-zinc-100 tabular-nums">
                    -{formatCLP(m.monto)}
                  </span>
                </div>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
