import { Lock, LogOut, ShieldCheck, User, X } from 'lucide-react';
import type { AuthUserProfile } from '../lib/auth';

interface ProfileModalProps {
  user: AuthUserProfile;
  requirePin: boolean;
  onToggleRequirePin: (enabled: boolean) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function ProfileModal({
  user,
  requirePin,
  onToggleRequirePin,
  onSignOut,
  onClose,
}: ProfileModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">Perfil y Seguridad</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Usuario activo */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">@{user.username}</p>
            <p className="flex items-center gap-1 text-[11px] text-emerald-400">
              <ShieldCheck className="h-3 w-3" />
              Cuenta privada sincronizada
            </p>
          </div>
        </div>

        {/* Toggle Pedir PIN al abrir */}
        <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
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
        </div>

        {/* Cerrar sesión */}
        <button
          type="button"
          onClick={onSignOut}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-400 transition active:scale-[0.98]"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
