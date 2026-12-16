import { Delete, LogOut } from 'lucide-react';
import { useState } from 'react';
import { verifyUserPin, type AuthUserProfile } from '../lib/auth';

interface PinLockScreenProps {
  user: AuthUserProfile;
  onUnlock: () => void;
  onSignOut: () => void;
}

export function PinLockScreen({ user, onUnlock, onSignOut }: PinLockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleDigit = async (digit: string) => {
    if (checking || pin.length >= 4) return;
    setError(false);
    const next = pin + digit;
    setPin(next);

    if (next.length === 4) {
      setChecking(true);
      const ok = await verifyUserPin(user, next);
      setChecking(false);
      if (ok) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setPin('');
        }, 350);
      }
    }
  };

  const handleDelete = () => {
    if (checking) return;
    setError(false);
    setPin((prev) => prev.slice(0, -1));
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-between bg-zinc-950 px-6 py-10 text-zinc-50">
      <div className="flex flex-col items-center pt-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/35 bg-zinc-900">
          <span className="text-xl font-black tracking-tighter text-white">
            F<span className="text-emerald-400">&amp;</span>A
          </span>
        </div>
        <p className="mt-3 text-sm font-bold text-white">@{user.username}</p>
        <p className="mt-0.5 text-xs text-zinc-400">
          Ingresa tu PIN de 4 dígitos para desbloquear
        </p>

        {/* Indicador de 4 dígitos */}
        <div className="mt-6 flex gap-4">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`h-4 w-4 rounded-full border transition-all ${
                  error
                    ? 'border-rose-500 bg-rose-500'
                    : filled
                      ? 'scale-110 border-emerald-400 bg-emerald-400'
                      : 'border-zinc-700 bg-zinc-900'
                }`}
              />
            );
          })}
        </div>

        <p className="mt-3 h-4 text-xs font-semibold text-rose-400">
          {error ? 'PIN incorrecto, intenta de nuevo' : ''}
        </p>
      </div>

      {/* Teclado numérico rápido */}
      <div className="w-full max-w-xs space-y-6">
        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'].map((k, idx) => {
            if (k === '') return <div key={idx} />;
            if (k === 'back') {
              return (
                <button
                  key={k}
                  type="button"
                  onClick={handleDelete}
                  className="flex h-16 items-center justify-center rounded-2xl bg-zinc-900/70 text-zinc-400 transition active:scale-95 active:bg-zinc-800"
                  aria-label="Borrar"
                >
                  <Delete className="h-6 w-6" />
                </button>
              );
            }
            return (
              <button
                key={k}
                type="button"
                onClick={() => void handleDigit(k)}
                className="flex h-16 items-center justify-center rounded-2xl bg-zinc-900 text-2xl font-bold text-white transition active:scale-95 active:bg-zinc-800"
              >
                {k}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-center gap-2 py-2 text-xs font-semibold text-zinc-400 transition hover:text-zinc-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Cerrar sesión / Cambiar de cuenta
        </button>
      </div>
    </div>
  );
}
