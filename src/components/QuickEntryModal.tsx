import {
  Camera,
  Check,
  Delete,
  ImagePlus,
  Loader2,
  PenLine,
  Wallet,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { getCategoryVisual } from '../lib/categories';
import { formatCLP, toLocalDateTimeInput } from '../lib/format';
import { scanReceiptImage, type TipoDocumento } from '../lib/receiptOcr';
import {
  CATEGORIAS_AHORRO,
  CATEGORIAS_GASTO,
  CATEGORIAS_INGRESO,
  type Jornada,
  type Movimiento,
  type TipoMovimiento,
} from '../types/finance';

export type QuickMode = 'manual' | 'scanner' | 'bolsillo';

interface QuickEntryModalProps {
  initialMode: QuickMode;
  activeJornada: Jornada | null;
  onClose: () => void;
  onSaveMovimiento: (mov: Omit<Movimiento, 'id'>) => void;
  onSaveJornada: (nombre: string, presupuesto: number) => void;
  onCloseJornada: (id: string) => void;
}

export function QuickEntryModal({
  initialMode,
  activeJornada,
  onClose,
  onSaveMovimiento,
  onSaveJornada,
  onCloseJornada,
}: QuickEntryModalProps) {
  const [mode, setMode] = useState<QuickMode>(initialMode);

  // --- Estado Anotación Rápida ---
  const [tipo, setTipo] = useState<TipoMovimiento>('gasto');
  const [montoStr, setMontoStr] = useState<string>('');
  const [categoria, setCategoria] = useState<string>('Comida');
  const [nota, setNota] = useState<string>('');
  const [fechaInput, setFechaInput] = useState<string>(() => toLocalDateTimeInput());
  const [usarBolsillo, setUsarBolsillo] = useState<boolean>(Boolean(activeJornada));

  // --- Estado Escáner de Boleta ---
  const [tipoDoc, setTipoDoc] = useState<TipoDocumento>('Boleta de compra');
  const [scanning, setScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [scannedImage, setScannedImage] = useState<string | null>(null);
  const [scanMonto, setScanMonto] = useState<string>('');
  const [scanCategoria, setScanCategoria] = useState<string>('Supermercado');
  const [scanNota, setScanNota] = useState<string>('');
  const [scanFecha, setScanFecha] = useState<string>(() => toLocalDateTimeInput());
  const [scanUsarBolsillo, setScanUsarBolsillo] = useState<boolean>(Boolean(activeJornada));

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // --- Estado Bolsillo del Día ---
  const [jornadaNombre, setJornadaNombre] = useState<string>(
    activeJornada?.nombre ?? 'Presupuesto hoy'
  );
  const [jornadaMontoStr, setJornadaMontoStr] = useState<string>(
    activeJornada ? String(activeJornada.presupuesto_inicial) : '100000'
  );

  const categoriasDisponibles =
    tipo === 'gasto'
      ? CATEGORIAS_GASTO
      : tipo === 'ingreso'
        ? CATEGORIAS_INGRESO
        : CATEGORIAS_AHORRO;

  const handleChangeTipo = (nuevoTipo: TipoMovimiento) => {
    setTipo(nuevoTipo);
    if (nuevoTipo === 'gasto') setCategoria('Comida');
    else if (nuevoTipo === 'ingreso') setCategoria('Sueldo');
    else setCategoria('Alcancía');
  };

  const montoNum = parseInt(montoStr || '0', 10);

  const handleKeyPress = (key: string) => {
    if (key === 'back') {
      setMontoStr((prev) => prev.slice(0, -1));
      return;
    }
    if (montoStr.length >= 9) return;
    if (montoStr === '' && (key === '0' || key === '000')) return;
    setMontoStr((prev) => (prev + key).slice(0, 9));
  };

  const handleAddQuickAmount = (delta: number) => {
    const next = Math.min(999999999, montoNum + delta);
    setMontoStr(String(next));
  };

  const handleSubmitManual = () => {
    if (montoNum <= 0) return;
    const fechaIso = fechaInput ? new Date(fechaInput).toISOString() : new Date().toISOString();
    onSaveMovimiento({
      tipo,
      monto: montoNum,
      moneda: 'CLP',
      categoria,
      nota: nota.trim() || undefined,
      fecha: fechaIso,
      jornada_id: tipo === 'gasto' && usarBolsillo && activeJornada ? activeJornada.id : null,
      boleta_url: null,
    });
    onClose();
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setScanning(true);
    setScanProgress(10);
    const result = await scanReceiptImage(file, tipoDoc, (p) => setScanProgress(p));
    setScannedImage(result.imageDataUrl);
    setScanMonto(result.monto ? String(result.monto) : '');
    setScanCategoria(result.categoria);
    setScanNota(result.nota);
    setScanFecha(toLocalDateTimeInput(result.fechaIso));
    setTipoDoc(result.tipoDocumento);
    setScanning(false);
  };

  const handleConfirmScan = () => {
    const val = parseInt(scanMonto.replace(/[^\d]/g, '') || '0', 10);
    if (val <= 0) return;
    onSaveMovimiento({
      tipo: 'gasto',
      monto: val,
      moneda: 'CLP',
      categoria: scanCategoria,
      nota: scanNota.trim() || tipoDoc,
      fecha: scanFecha ? new Date(scanFecha).toISOString() : new Date().toISOString(),
      jornada_id: scanUsarBolsillo && activeJornada ? activeJornada.id : null,
      boleta_url: scannedImage,
    });
    onClose();
  };

  const handleSaveBolsillo = () => {
    const val = parseInt(jornadaMontoStr.replace(/[^\d]/g, '') || '0', 10);
    if (val <= 0) return;
    onSaveJornada(jornadaNombre.trim() || 'Presupuesto hoy', val);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950/95 backdrop-blur-md">
      {/* Barra superior del modal */}
      <div className="safe-top mx-auto flex w-full max-w-md items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-3">
        {mode === 'bolsillo' ? (
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Wallet className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">Bolsillo del Día</h2>
              <p className="text-[11px] text-zinc-400">Presupuesto diario en CLP</p>
            </div>
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'manual' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <PenLine className="h-4 w-4" strokeWidth={1.75} />
              <span>Rápido</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('scanner')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'scanner' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Camera className="h-4 w-4" strokeWidth={1.75} />
              <span>Boleta</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          aria-label="Cerrar"
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>

      {/* Contenido scrolleable */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto px-4 pb-6 pt-3">
        {mode === 'manual' && (
          <div className="flex flex-1 flex-col justify-between gap-3">
            {/* Selector de 3 pestañas: Gasto / Ingreso / Ahorro */}
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-zinc-900 p-1">
              {(['gasto', 'ingreso', 'ahorro'] as TipoMovimiento[]).map((t) => {
                const active = tipo === t;
                const activeStyle =
                  t === 'gasto'
                    ? 'bg-rose-500 text-white'
                    : t === 'ingreso'
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'bg-sky-500 text-zinc-950';
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleChangeTipo(t)}
                    className={`rounded-xl py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                      active ? activeStyle : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>

            {/* Display de monto + incrementos rápidos */}
            <div className="py-1 text-center">
              <div className="text-4xl font-black tracking-tight text-white tabular-nums">
                {formatCLP(montoNum)}
              </div>
              <div className="mt-2 flex justify-center gap-2">
                {[1000, 5000, 10000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleAddQuickAmount(val)}
                    className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs font-bold text-zinc-300 transition active:scale-95 hover:border-zinc-700"
                  >
                    +{formatCLP(val)}
                  </button>
                ))}
              </div>
            </div>

            {/* Categorías visuales */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto py-1">
              {categoriasDisponibles.map((cat) => {
                const vis = getCategoryVisual(cat);
                const selected = categoria === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoria(cat)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-95 ${
                      selected
                        ? 'border-emerald-400 bg-emerald-500/15 text-white'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    <span className={vis.textClass}>{vis.icon}</span>
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>

            {/* Nota rápida + Fecha */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder="Nota rápida (ej. Agua, Café...)"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="datetime-local"
                value={fechaInput}
                onChange={(e) => setFechaInput(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {tipo === 'gasto' && activeJornada && (
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-3.5 py-2 text-xs">
                <span className="text-zinc-300">
                  Descontar de <strong className="text-emerald-400">{activeJornada.nombre}</strong>
                </span>
                <input
                  type="checkbox"
                  checked={usarBolsillo}
                  onChange={(e) => setUsarBolsillo(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
              </label>
            )}

            {/* Teclado numérico táctil */}
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKeyPress(k)}
                  className="flex h-12 items-center justify-center rounded-2xl bg-zinc-900 text-lg font-bold text-white transition active:scale-95 active:bg-zinc-800"
                >
                  {k === 'back' ? <Delete className="h-5 w-5 text-zinc-400" /> : k}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={montoNum <= 0}
              onClick={handleSubmitManual}
              className="safe-bottom flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-black text-zinc-950 shadow-lg shadow-emerald-500/20 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
            >
              <Check className="h-5 w-5" />
              Guardar {tipo}
            </button>
          </div>
        )}

        {mode === 'scanner' && (
          <div className="space-y-4">
            {/* Tipo de documento */}
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Tipo de documento
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(['Boleta de compra', 'Comprobante'] as TipoDocumento[]).map((doc) => (
                  <button
                    key={doc}
                    type="button"
                    onClick={() => setTipoDoc(doc)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                      tipoDoc === doc
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    {doc}
                  </button>
                ))}
              </div>
            </div>

            {/* Inputs ocultos para cámara y galería */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />

            {!scannedImage && !scanning && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-3xl border border-emerald-500/30 bg-emerald-500/10 py-10 text-emerald-300 transition active:scale-95"
                >
                  <Camera className="h-8 w-8" />
                  <span className="text-sm font-bold">Tomar foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-3xl border border-zinc-800 bg-zinc-900 py-10 text-zinc-200 transition active:scale-95"
                >
                  <ImagePlus className="h-8 w-8 text-zinc-400" />
                  <span className="text-sm font-bold">Subir imagen</span>
                </button>
              </div>
            )}

            {scanning && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-zinc-800 bg-zinc-900/70 py-12">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
                <p className="mt-3 text-sm font-bold text-white">
                  Leyendo boleta con OCR...
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Extrayendo monto, comercio y fecha ({scanProgress}%)
                </p>
              </div>
            )}

            {/* Pre-confirmación editable */}
            {scannedImage && !scanning && (
              <div className="space-y-3 rounded-3xl border border-zinc-800 bg-zinc-900/80 p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={scannedImage}
                    alt="Preview boleta"
                    className="h-20 w-16 rounded-xl border border-zinc-700 object-cover"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Pre-confirmación
                    </p>
                    <p className="text-xs text-zinc-400">
                      Verifica los datos detectados antes de guardar
                    </p>
                    <button
                      type="button"
                      onClick={() => setScannedImage(null)}
                      className="mt-1 text-xs font-semibold text-zinc-300 underline"
                    >
                      Cambiar foto
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-400">
                    Monto total (CLP)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={scanMonto}
                    onChange={(e) => setScanMonto(e.target.value)}
                    placeholder="Ej. 15000"
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xl font-black text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-400">
                    Categoría
                  </label>
                  <div className="no-scrollbar mt-1 flex gap-1.5 overflow-x-auto pb-1">
                    {CATEGORIAS_GASTO.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setScanCategoria(cat)}
                        className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                          scanCategoria === cat
                            ? 'border-emerald-400 bg-emerald-500/15 text-white'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-zinc-400">
                      Comercio / Nota
                    </label>
                    <input
                      type="text"
                      value={scanNota}
                      onChange={(e) => setScanNota(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-400">
                      Fecha
                    </label>
                    <input
                      type="datetime-local"
                      value={scanFecha}
                      onChange={(e) => setScanFecha(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                {activeJornada && (
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                    <span className="text-zinc-300">
                      Descontar de <strong className="text-emerald-400">{activeJornada.nombre}</strong>
                    </span>
                    <input
                      type="checkbox"
                      checked={scanUsarBolsillo}
                      onChange={(e) => setScanUsarBolsillo(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                  </label>
                )}

                <button
                  type="button"
                  disabled={!scanMonto || parseInt(scanMonto, 10) <= 0}
                  onClick={handleConfirmScan}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-black text-zinc-950 transition active:scale-[0.98] disabled:bg-zinc-800 disabled:text-zinc-500"
                >
                  <Check className="h-5 w-5" />
                  Confirmar y Guardar
                </button>
              </div>
            )}
          </div>
        )}

        {mode === 'bolsillo' && (
          <div className="space-y-4 pt-2">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-5">
              <h3 className="text-base font-extrabold text-white">
                {activeJornada ? 'Editar Bolsillo del Día' : 'Iniciar Bolsillo del Día'}
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Fija un presupuesto puntual (ej. &quot;Hoy llevo $100.000&quot;). Cada gasto que registres se descontará de aquí automáticamente.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400">
                    Nombre de la jornada
                  </label>
                  <input
                    type="text"
                    value={jornadaNombre}
                    onChange={(e) => setJornadaNombre(e.target.value)}
                    placeholder="Ej. Salida sábado, Presupuesto hoy"
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-400">
                    Presupuesto inicial (CLP)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={jornadaMontoStr}
                    onChange={(e) => setJornadaMontoStr(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-2xl font-black text-white focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="mt-2 flex gap-2">
                    {[20000, 50000, 100000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setJornadaMontoStr(String(val))}
                        className="rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-200 transition active:scale-95"
                      >
                        {formatCLP(val)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveBolsillo}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-black text-zinc-950 transition active:scale-[0.98]"
              >
                <Check className="h-4 w-4" />
                {activeJornada ? 'Actualizar Bolsillo' : 'Activar Bolsillo'}
              </button>

              {activeJornada && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseJornada(activeJornada.id);
                    onClose();
                  }}
                  className="mt-2.5 w-full rounded-2xl border border-zinc-700 bg-transparent py-3 text-xs font-bold text-zinc-300 transition hover:bg-zinc-800"
                >
                  Cerrar jornada actual
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
