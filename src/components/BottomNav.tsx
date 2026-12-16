import { BarChart3, Home, Plus } from 'lucide-react';

export type ActiveTab = 'inicio' | 'resumen';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onOpenQuickEntry: () => void;
}

export function BottomNav({
  activeTab,
  onChangeTab,
  onOpenQuickEntry,
}: BottomNavProps) {
  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800/80 bg-zinc-950/95 backdrop-blur-lg">
      <div className="mx-auto flex max-w-md items-center justify-around px-6 py-2">
        <button
          type="button"
          onClick={() => onChangeTab('inicio')}
          className={`flex flex-col items-center gap-1 rounded-xl px-4 py-1.5 transition ${
            activeTab === 'inicio' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Home className="h-5 w-5" />
          <span className="text-[11px] font-semibold">Inicio</span>
        </button>

        {/* Botón central grande + para registro rápido */}
        <button
          type="button"
          onClick={onOpenQuickEntry}
          aria-label="Registro rápido"
          className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/30 ring-4 ring-zinc-950 transition active:scale-90 hover:bg-emerald-400"
        >
          <Plus className="h-7 w-7 stroke-[2.75]" />
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('resumen')}
          className={`flex flex-col items-center gap-1 rounded-xl px-4 py-1.5 transition ${
            activeTab === 'resumen' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <BarChart3 className="h-5 w-5" />
          <span className="text-[11px] font-semibold">Resumen</span>
        </button>
      </div>
    </nav>
  );
}
