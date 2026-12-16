import { ArrowRight, KeyRound, Loader2, ShieldCheck, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  normalizeUsername,
  signInWithUsernamePin,
  signUpWithUsernamePin,
  type AuthUserProfile,
} from '../lib/auth';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUserProfile) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePinChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setPin(digits);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res =
      mode === 'login'
        ? await signInWithUsernamePin(username, pin, rememberSession)
        : await signUpWithUsernamePin(username, pin, rememberSession);

    setLoading(false);

    if (res.error || !res.user) {
      setError(res.error ?? 'No se pudo iniciar sesión.');
      return;
    }

    onAuthenticated(res.user);
  };

  const cleanPreview = normalizeUsername(username);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-950 px-5 py-8 text-zinc-50">
      <div className="w-full max-w-sm space-y-6">
        {/* Logo F&A */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/35 bg-zinc-900 shadow-lg shadow-emerald-500/10">
            <span className="text-2xl font-black tracking-tighter text-white">
              F<span className="text-emerald-400">&amp;</span>A
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-white">Tally</h1>
          <p className="text-xs font-medium tracking-wide text-zinc-400">
            Flujo &amp; Ahorro • Perfil privado
          </p>
        </div>

        {/* Selector Entrar / Crear perfil */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-zinc-800/80 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-xs font-bold transition ${
              mode === 'login'
                ? 'bg-zinc-800 text-white shadow'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Entrar a mi cuenta
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-xs font-bold transition ${
              mode === 'register'
                ? 'bg-zinc-800 text-white shadow'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Crear perfil nuevo
          </button>
        </div>

        {/* Formulario */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5"
        >
          <div>
            <label className="text-xs font-semibold text-zinc-400">
              Nombre de usuario
            </label>
            <div className="relative mt-1.5">
              <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError(null);
                }}
                placeholder="ej. freddy"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-10 pr-3 text-sm font-semibold text-white placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            {username && cleanPreview !== username.trim().toLowerCase() && (
              <p className="mt-1 text-[11px] text-zinc-500">
                Se guardará como <span className="text-zinc-300">@{cleanPreview}</span>
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-400">
              PIN numérico (4 dígitos)
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                value={pin}
                onChange={(e) => handlePinChange(e.target.value)}
                placeholder="••••"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-10 pr-3 text-lg font-black tracking-[0.5em] text-white placeholder:tracking-normal placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Switch mantener sesión iniciada */}
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-3">
            <div className="pr-3">
              <p className="text-xs font-semibold text-zinc-200">
                Mantener sesión iniciada
              </p>
              <p className="text-[11px] text-zinc-500">
                En este dispositivo
              </p>
            </div>
            <input
              type="checkbox"
              checked={rememberSession}
              onChange={(e) => setRememberSession(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || cleanPreview.length < 2 || pin.length !== 4}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-500/20 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>{mode === 'login' ? 'Entrar' : 'Crear perfil y entrar'}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/70" />
          <span>Tus datos son privados y se sincronizan en tu cuenta.</span>
        </div>
      </div>
    </div>
  );
}
