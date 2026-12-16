import { Camera, Lock, LogOut, ShieldCheck, User } from 'lucide-react';
import type { AuthUserProfile } from '../lib/auth';

interface ProfileScreenProps {
  user: AuthUserProfile;
  requirePin: boolean;
  totalMovimientos: number;
  onToggleRequirePin: (enabled: boolean) => void;
  onSignOut: () => void;
}

export function ProfileScreen({
  user,
  requirePin,
  totalMovimientos,
  onToggleRequirePin,
  onSignOut,
}: ProfileScreenProps) {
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
