import { Cloud, HardDrive } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/storage';

export function Header() {
  const cloud = isSupabaseConfigured();

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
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
        </div>

        <div
          className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-[11px] font-medium text-zinc-400"
          title={cloud ? 'Conectado a Supabase' : 'Modo local sin fricción'}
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
