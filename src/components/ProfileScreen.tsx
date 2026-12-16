import { Camera, Lock, LogOut, RotateCcw, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useState } from 'react';
import type { AuthUserProfile } from '../lib/auth';

interface ProfileScreenProps {
  user: AuthUserProfile;
  requirePin: boolean;
  isDemoMode: boolean;
  totalMovimientos: number;
  onToggleRequirePin: (enabled: boolean) => void;
  onEnterDemo: () => void;
  onExitDemo: () => void;
  onResetAccount: () => void;
  onSignOut: () => void;
}

export function ProfileScreen({
  user,
  requirePin,
  isDemoMode,
  totalMovimientos,
  onToggleRequirePin,
  onEnterDemo,
  onExitDemo,
  onResetAccount,
  onSignOut,
}: ProfileScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="space-y-4 px-4 pb-28 pt-4">
      <div>
        <h2 className="text-xl font-black text-white">Mi Perfil</h2>
        <p className="text-xs text-zinc-400">Cuenta privada, seguridad y preferencias</p>
      </div>

      {/* Tarjeta de perfil con espacio para foto de perfil */}
      <section className="flex flex-col items-center rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 p-6 text-center">
        <div className="relative">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-emerald-500/40 bg-zinc-800 text-emerald-400 shadow-lg">
            <User className="h-9 w-9" />
          </div>
          <span
            title="Próximamente: foto de perfil"
            className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-400"
          >
            <Camera className="h-3.5 w-3.5" />
          </span>
        </div>

        <h3 className="mt-3 text-lg font-extrabold text-white">@{user.username}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          Cuenta privada sincronizada
        </p>

        <div className="mt-4 grid w-full grid-cols-2 gap-2 border-t border-zinc-800/80 pt-4">
          <div className="rounded-2xl bg-zinc-950/70 p-2.5">
            <p className="text-[11px] text-zinc-400">Movimientos</p>
            <p className="mt-0.5 text-base font-black text-white tabular-nums">
              {totalMovimientos}
            </p>
          </div>
          <div className="rounded-2xl bg-zinc-950/70 p-2.5">
            <p className="text-[11px] text-zinc-400">Moneda base</p>
            <p className="mt-0.5 text-base font-black text-emerald-400">CLP</p>
          </div>
        </div>
      </section>

      {/* Seguridad y PIN */}
      <section className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Seguridad de acceso
        </h3>

        <label className="flex cursor-pointer items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-emerald-400">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-100">
                Pedir PIN cada vez que abro la app
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                {requirePin
                  ? 'Activado: se pedirá tu PIN de 4 dígitos al abrir o volver a Tally.'
                  : 'Desactivado: entras directo al dashboard en menos de 1 segundo.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={requirePin}
            onClick={() => onToggleRequirePin(!requirePin)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              requirePin ? 'bg-emerald-500' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                requirePin ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </label>
      </section>

      {/* Modo ejemplo y reinicio */}
      <section className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Datos de la cuenta
        </h3>

        <button
          type="button"
          onClick={isDemoMode ? onExitDemo : onEnterDemo}
          className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-3 text-left transition active:scale-[0.99] hover:border-zinc-700"
        >
          <div className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-zinc-100">
                {isDemoMode ? 'Salir del modo ejemplo' : 'Probar modo ejemplo'}
              </p>
              <p className="text-[11px] text-zinc-400">
                {isDemoMode
                  ? 'Restaura tus movimientos y bolsillo reales sin perder nada'
                  : 'Explora Tally con datos ficticios sin afectar tu cuenta real'}
              </p>
            </div>
          </div>
        </button>

        {!isDemoMode && (!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-3 text-left transition active:scale-[0.99] hover:border-zinc-700"
          >
            <div className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-amber-400" />
              <div>
                <p className="text-sm font-semibold text-zinc-100">
                  Reiniciar datos en cero
                </p>
                <p className="text-[11px] text-zinc-400">
                  Borra los movimientos y bolsillos actuales (ideal para salir del modo ejemplo)
                </p>
              </div>
            </div>
          </button>
        ) : (
          <div className="space-y-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
            <p className="text-xs font-semibold text-amber-200">
              ¿Seguro que quieres borrar todos los movimientos y bolsillos de @{user.username} para empezar en $0?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAccount();
                  setConfirmReset(false);
                }}
                className="flex-1 rounded-xl bg-amber-400 py-2.5 text-xs font-black text-zinc-950 transition active:scale-95"
              >
                Sí, reiniciar en $0
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-xl bg-zinc-800 py-2.5 text-xs font-bold text-zinc-200 transition active:scale-95"
              >
                Cancelar
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Cerrar sesión */}
      <section className="pt-1">
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-400 transition active:scale-[0.98]"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </section>
    </div>
  );
}
