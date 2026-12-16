import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { BolsilloScreen } from './components/BolsilloScreen';
import { BottomNav, type ActiveTab } from './components/BottomNav';
import { DashboardScreen } from './components/DashboardScreen';
import { Header } from './components/Header';
import { PinLockScreen } from './components/PinLockScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { QuickEntryModal, type QuickMode } from './components/QuickEntryModal';
import { SummaryScreen } from './components/SummaryScreen';
import {
  getInitialAuthUser,
  getRequirePinOnOpen,
  setRequirePinOnOpen,
  signOutUser,
  type AuthUserProfile,
} from './lib/auth';
import { toLocalDateInput } from './lib/format';
import {
  calcularEstadoBolsillo,
  calcularResumen,
  clearUserData,
  crearDatosDemo,
  deleteMovimientoFromSupabase,
  fetchFromSupabase,
  generateId,
  isDemoDataActive,
  loadJornadasLocal,
  loadMovimientosLocal,
  popDemoBackup,
  saveDemoBackup,
  saveJornadasLocal,
  saveMovimientosLocal,
  setDemoModeFlag,
  syncJornadaToSupabase,
  syncMovimientoToSupabase,
} from './lib/storage';
import type { Jornada, Movimiento } from './types/finance';

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(null);
  const [requirePin, setRequirePin] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [jornadas, setJornadas] = useState<Jornada[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [quickModalMode, setQuickModalMode] = useState<QuickMode | null>(null);

  const activeTabRef = useRef<ActiveTab>(activeTab);
  const quickModalRef = useRef<QuickMode | null>(quickModalMode);
  activeTabRef.current = activeTab;
  quickModalRef.current = quickModalMode;

  const openQuickModal = useCallback((mode: QuickMode) => {
    if (quickModalRef.current === null) {
      window.history.pushState({ tallyLayer: 'quickModal' }, '', '#registro');
    }
    setQuickModalMode(mode);
  }, []);

  const closeQuickModal = useCallback(() => {
    if (window.history.state?.tallyLayer === 'quickModal') {
      window.history.back();
    } else {
      setQuickModalMode(null);
    }
  }, []);

  const navigateTab = useCallback((tab: ActiveTab) => {
    if (tab === activeTabRef.current) return;
    if (tab === 'inicio') {
      if (window.history.state?.tallyLayer === 'tab') {
        window.history.back();
        return;
      }
      setActiveTab('inicio');
      return;
    }
    if (window.history.state?.tallyLayer !== 'tab') {
      window.history.pushState({ tallyLayer: 'tab', tab }, '', `#${tab}`);
    } else {
      window.history.replaceState({ tallyLayer: 'tab', tab }, '', `#${tab}`);
    }
    setActiveTab(tab);
  }, []);

  // Soporte infalible para botón físico/gesto "Atrás" del celular
  useEffect(() => {
    const onPopState = () => {
      if (quickModalRef.current !== null) {
        setQuickModalMode(null);
        return;
      }
      if (activeTabRef.current !== 'inicio') {
        setActiveTab('inicio');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const isDemoMode = authUser
    ? isDemoDataActive(authUser.id, movimientos, jornadas)
    : false;

  const hydrateUserData = useCallback(async (user: AuthUserProfile) => {
    if (isDemoDataActive(user.id, [], [])) {
      setMovimientos(loadMovimientosLocal(user.id));
      setJornadas(loadJornadasLocal(user.id));
      return;
    }
    const localMovs = loadMovimientosLocal(user.id);
    const localJor = loadJornadasLocal(user.id);
    setMovimientos(localMovs);
    setJornadas(localJor);

    const remote = await fetchFromSupabase(user.id);
    if (remote) {
      setMovimientos(remote.movimientos);
      setJornadas(remote.jornadas);
      saveMovimientosLocal(user.id, remote.movimientos);
      saveJornadasLocal(user.id, remote.jornadas);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getInitialAuthUser().then((user) => {
      if (!active) return;
      if (user) {
        const pinRequired = getRequirePinOnOpen(user.id);
        setAuthUser(user);
        setRequirePin(pinRequired);
        setIsLocked(pinRequired);
        void hydrateUserData(user);
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, [hydrateUserData]);

  // Bloquear al volver a abrir la app si "Pedir PIN cada vez que abro la app" está activo
  useEffect(() => {
    if (!authUser || !requirePin) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setIsLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [authUser, requirePin]);

  const resumen = useMemo(() => calcularResumen(movimientos), [movimientos]);
  const bolsillo = useMemo(
    () => calcularEstadoBolsillo(jornadas, movimientos),
    [jornadas, movimientos]
  );

  const handleAuthenticated = (user: AuthUserProfile) => {
    const pinRequired = getRequirePinOnOpen(user.id);
    setAuthUser(user);
    setRequirePin(pinRequired);
    setIsLocked(false);
    void hydrateUserData(user);
  };

  const handleToggleRequirePin = (enabled: boolean) => {
    if (!authUser) return;
    setRequirePin(enabled);
    setRequirePinOnOpen(authUser.id, enabled);
  };

  const handleSignOut = async () => {
    await signOutUser();
    setActiveTab('inicio');
    setAuthUser(null);
    setIsLocked(false);
    setMovimientos([]);
    setJornadas([]);
  };

  const handleSaveMovimiento = (nuevo: Omit<Movimiento, 'id'>) => {
    if (!authUser) return;
    const mov: Movimiento = {
      ...nuevo,
      id: generateId(),
    };
    const next = [mov, ...movimientos].sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
    setMovimientos(next);
    saveMovimientosLocal(authUser.id, next);
    if (!isDemoMode) {
      void syncMovimientoToSupabase(authUser.id, mov);
    }
  };

  const handleDeleteMovimiento = (id: string) => {
    if (!authUser) return;
    const next = movimientos.filter((m) => m.id !== id);
    setMovimientos(next);
    saveMovimientosLocal(authUser.id, next);
    if (!isDemoMode) {
      void deleteMovimientoFromSupabase(id);
    }
  };

  const handleSaveJornada = (nombre: string, presupuesto: number) => {
    if (!authUser) return;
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
    saveJornadasLocal(authUser.id, nextList);
    if (!isDemoMode) {
      void syncJornadaToSupabase(authUser.id, updated);
    }
  };

  const handleCloseJornada = (id: string) => {
    if (!authUser) return;
    const target = jornadas.find((j) => j.id === id);
    if (!target) return;
    const closed: Jornada = { ...target, estado: 'cerrada' };
    const nextList = jornadas.map((j) => (j.id === id ? closed : j));
    setJornadas(nextList);
    saveJornadasLocal(authUser.id, nextList);
    if (!isDemoMode) {
      void syncJornadaToSupabase(authUser.id, closed);
    }
  };

  const handleLoadDemo = () => {
    if (!authUser || isDemoMode) return;
    saveDemoBackup(authUser.id, movimientos, jornadas);
    const demo = crearDatosDemo();
    setMovimientos(demo.movimientos);
    setJornadas(demo.jornadas);
    saveMovimientosLocal(authUser.id, demo.movimientos);
    saveJornadasLocal(authUser.id, demo.jornadas);
    setDemoModeFlag(authUser.id, true);
    navigateTab('inicio');
  };

  const handleExitDemo = () => {
    if (!authUser) return;
    setDemoModeFlag(authUser.id, false);
    const backup = popDemoBackup(authUser.id);
    if (backup) {
      setMovimientos(backup.movimientos);
      setJornadas(backup.jornadas);
      saveMovimientosLocal(authUser.id, backup.movimientos);
      saveJornadasLocal(authUser.id, backup.jornadas);
    } else {
      void hydrateUserData(authUser);
    }
  };

  const handleResetAccount = () => {
    if (!authUser) return;
    setMovimientos([]);
    setJornadas([]);
    void clearUserData(authUser.id);
  };

  if (!authReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-zinc-950">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl border border-emerald-500/30 bg-zinc-900">
          <span className="text-xl font-black tracking-tighter text-white">
            F<span className="text-emerald-400">&amp;</span>A
          </span>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  if (isLocked) {
    return (
      <PinLockScreen
        user={authUser}
        onUnlock={() => setIsLocked(false)}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-50">
      <Header />

      <main className="mx-auto max-w-md">
        {activeTab === 'inicio' && (
          <DashboardScreen
            resumen={resumen}
            bolsillo={bolsillo}
            movimientos={movimientos}
            isDemoMode={isDemoMode}
            onOpenBolsilloConfig={() => navigateTab('bolsillo')}
            onDeleteMovimiento={handleDeleteMovimiento}
            onExitDemo={handleExitDemo}
            onGoToSummary={() => navigateTab('resumen')}
          />
        )}
        {activeTab === 'bolsillo' && (
          <BolsilloScreen
            bolsillo={bolsillo}
            movimientos={movimientos}
            onSaveJornada={handleSaveJornada}
            onCloseJornada={handleCloseJornada}
          />
        )}
        {activeTab === 'resumen' && (
          <SummaryScreen
            movimientos={movimientos}
            onDeleteMovimiento={handleDeleteMovimiento}
          />
        )}
        {activeTab === 'perfil' && (
          <ProfileScreen
            user={authUser}
            requirePin={requirePin}
            isDemoMode={isDemoMode}
            totalMovimientos={movimientos.length}
            onToggleRequirePin={handleToggleRequirePin}
            onEnterDemo={handleLoadDemo}
            onExitDemo={handleExitDemo}
            onResetAccount={() => {
              handleResetAccount();
              navigateTab('inicio');
            }}
            onSignOut={() => void handleSignOut()}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        requirePin={requirePin}
        onChangeTab={navigateTab}
        onOpenQuickEntry={() => openQuickModal('manual')}
      />

      {quickModalMode && (
        <QuickEntryModal
          initialMode={quickModalMode}
          activeJornada={bolsillo?.jornada ?? null}
          onClose={closeQuickModal}
          onSaveMovimiento={handleSaveMovimiento}
          onSaveJornada={handleSaveJornada}
          onCloseJornada={handleCloseJornada}
        />
      )}
    </div>
  );
}

export default App;
