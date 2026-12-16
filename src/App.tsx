import { useEffect, useMemo, useState } from 'react';
import { BottomNav, type ActiveTab } from './components/BottomNav';
import { DashboardScreen } from './components/DashboardScreen';
import { Header } from './components/Header';
import { QuickEntryModal, type QuickMode } from './components/QuickEntryModal';
import { SummaryScreen } from './components/SummaryScreen';
import { toLocalDateInput } from './lib/format';
import {
  calcularEstadoBolsillo,
  calcularResumen,
  crearDatosDemo,
  deleteMovimientoFromSupabase,
  fetchFromSupabase,
  generateId,
  getOrCreateSessionId,
  loadJornadasLocal,
  loadMovimientosLocal,
  saveJornadasLocal,
  saveMovimientosLocal,
  syncJornadaToSupabase,
  syncMovimientoToSupabase,
} from './lib/storage';
import type { Jornada, Movimiento } from './types/finance';

export function App() {
  // Asegurar session_id anónimo desde el inicio
  getOrCreateSessionId();

  const [movimientos, setMovimientos] = useState<Movimiento[]>(() =>
    loadMovimientosLocal()
  );
  const [jornadas, setJornadas] = useState<Jornada[]>(() => loadJornadasLocal());

  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [quickModalMode, setQuickModalMode] = useState<QuickMode | null>(null);

  useEffect(() => {
    let active = true;
    void fetchFromSupabase().then((remote) => {
      if (!active || !remote) return;
      if (remote.movimientos.length > 0 || remote.jornadas.length > 0) {
        setMovimientos(remote.movimientos);
        setJornadas(remote.jornadas);
        saveMovimientosLocal(remote.movimientos);
        saveJornadasLocal(remote.jornadas);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const resumen = useMemo(() => calcularResumen(movimientos), [movimientos]);
  const bolsillo = useMemo(
    () => calcularEstadoBolsillo(jornadas, movimientos),
    [jornadas, movimientos]
  );

  const handleSaveMovimiento = (nuevo: Omit<Movimiento, 'id'>) => {
    const mov: Movimiento = {
      ...nuevo,
      id: generateId(),
    };
    const next = [mov, ...movimientos].sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
    setMovimientos(next);
    saveMovimientosLocal(next);
    void syncMovimientoToSupabase(mov);
  };

  const handleDeleteMovimiento = (id: string) => {
    const next = movimientos.filter((m) => m.id !== id);
    setMovimientos(next);
    saveMovimientosLocal(next);
    void deleteMovimientoFromSupabase(id);
  };

  const handleSaveJornada = (nombre: string, presupuesto: number) => {
    const activa = jornadas.find((j) => j.estado === 'activa');
    let updated: Jornada;
    let nextList: Jornada[];

    if (activa) {
      updated = {
        ...activa,
        nombre,
        presupuesto_inicial: presupuesto,
      };
      nextList = jornadas.map((j) => (j.id === activa.id ? updated : j));
    } else {
      updated = {
        id: generateId(),
        nombre,
        presupuesto_inicial: presupuesto,
        estado: 'activa',
        fecha: toLocalDateInput(),
        created_at: new Date().toISOString(),
      };
      nextList = [updated, ...jornadas];
    }

    setJornadas(nextList);
    saveJornadasLocal(nextList);
    void syncJornadaToSupabase(updated);
  };

  const handleCloseJornada = (id: string) => {
    const target = jornadas.find((j) => j.id === id);
    if (!target) return;
    const closed: Jornada = { ...target, estado: 'cerrada' };
    const nextList = jornadas.map((j) => (j.id === id ? closed : j));
    setJornadas(nextList);
    saveJornadasLocal(nextList);
    void syncJornadaToSupabase(closed);
  };

  const handleLoadDemo = () => {
    const demo = crearDatosDemo();
    setMovimientos(demo.movimientos);
    setJornadas(demo.jornadas);
    saveMovimientosLocal(demo.movimientos);
    saveJornadasLocal(demo.jornadas);
    for (const j of demo.jornadas) void syncJornadaToSupabase(j);
    for (const m of demo.movimientos) void syncMovimientoToSupabase(m);
  };

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-50">
      <Header />

      <main className="mx-auto max-w-md">
        {activeTab === 'inicio' ? (
          <DashboardScreen
            resumen={resumen}
            bolsillo={bolsillo}
            movimientos={movimientos}
            onOpenBolsilloConfig={() => setQuickModalMode('bolsillo')}
            onDeleteMovimiento={handleDeleteMovimiento}
            onLoadDemo={handleLoadDemo}
            onGoToSummary={() => setActiveTab('resumen')}
          />
        ) : (
          <SummaryScreen
            movimientos={movimientos}
            onDeleteMovimiento={handleDeleteMovimiento}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenQuickEntry={() => setQuickModalMode('manual')}
      />

      {quickModalMode && (
        <QuickEntryModal
          initialMode={quickModalMode}
          activeJornada={bolsillo?.jornada ?? null}
          onClose={() => setQuickModalMode(null)}
          onSaveMovimiento={handleSaveMovimiento}
          onSaveJornada={handleSaveJornada}
          onCloseJornada={handleCloseJornada}
        />
      )}
    </div>
  );
}

export default App;
