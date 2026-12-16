import { Cloud, HardDrive, Lock, User } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/storage';

interface HeaderProps {
  username: string;
  requirePin: boolean;
  onOpenProfile: () => void;
}

export function Header({ username, requirePin, onOpenProfile }: HeaderProps) {
  const cloud = isSupabaseConfigured();

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          {/* Isotipo / Monograma F&A */}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-zinc-900 shadow-inner">
            <span className="text-sm font-black tracking-tighter text-white">
              F<span className="text-emerald-400">&amp;</span>A
            </span>
          </div>
          <div>
            <h1 className="text-lg font-extrabold leading-none tracking-tight text-white">
              Tally
            </h1>
            <p className="mt-0.5 text-[11px] font-medium tracking-wide text-zinc-400">
              Flujo &amp; Ahorro
            </p>
          </div>

          {/* Acceso a Perfil / Cuenta junto al logo F&A */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="ml-1 flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-xs font-semibold text-zinc-200 transition active:scale-95 hover:border-zinc-700"
            aria-label="Abrir perfil y seguridad"
          >
            <User className="h-3.5 w-3.5 text-emerald-400" />
            <span className="max-w-[84px] truncate">@{username}</span>
            {requirePin && <Lock className="h-3 w-3 text-emerald-400" />}
          </button>
        </div>

        <div
          className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-[11px] font-medium text-zinc-400"
          title={cloud ? 'Conectado a Supabase' : 'Modo local'}
        >
          {cloud ? (
            <>
              <Cloud className="h-3 w-3 text-emerald-400" />
              <span>Cloud</span>
            </>
          ) : (
            <>
              <HardDrive className="h-3 w-3 text-emerald-400" />
              <span>CLP</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
