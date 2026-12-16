import { BarChart3, Home, Plus, User, Wallet } from 'lucide-react';

export type ActiveTab = 'inicio' | 'resumen' | 'perfil';

interface BottomNavProps {
  activeTab: ActiveTab;
  requirePin: boolean;
  onChangeTab: (tab: ActiveTab) => void;
  onOpenQuickEntry: () => void;
  onOpenBolsillo: () => void;
}

export function BottomNav({
  activeTab,
  requirePin,
  onChangeTab,
  onOpenQuickEntry,
  onOpenBolsillo,
}: BottomNavProps) {
  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800/80 bg-zinc-950/95 backdrop-blur-lg">
      <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-2">
        <button
          type="button"
          onClick={() => onChangeTab('inicio')}
          className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition ${
            activeTab === 'inicio' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={1.75} />
          <span className="text-[10px] font-semibold leading-none">Inicio</span>
        </button>

        <button
          type="button"
          onClick={onOpenBolsillo}
          className="flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-zinc-500 transition hover:text-zinc-300"
        >
          <Wallet className="h-5 w-5" strokeWidth={1.75} />
          <span className="text-[10px] font-semibold leading-none">Bolsillo</span>
        </button>

        {/* Botón central grande + para registro rápido */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenQuickEntry}
            aria-label="Registro rápido"
            className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/30 ring-4 ring-zinc-950 transition active:scale-90 hover:bg-emerald-400"
          >
            <Plus className="h-7 w-7" strokeWidth={2.5} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onChangeTab('resumen')}
          className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition ${
            activeTab === 'resumen' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <BarChart3 className="h-5 w-5" strokeWidth={1.75} />
          <span className="text-[10px] font-semibold leading-none">Resumen</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('perfil')}
          className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition ${
            activeTab === 'perfil' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          aria-label="Ir a perfil"
        >
          <div className="relative flex items-center justify-center">
            <User className="h-5 w-5" strokeWidth={1.75} />
            {requirePin && (
              <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-zinc-950" />
            )}
          </div>
          <span className="text-[10px] font-semibold leading-none">Perfil</span>
        </button>
      </div>
    </nav>
  );
}
