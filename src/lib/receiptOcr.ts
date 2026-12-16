import { createWorker } from 'tesseract.js';
import type { Categoria } from '../types/finance';

export type TipoDocumento = 'Boleta de compra' | 'Comprobante';

export interface ReceiptParseResult {
  monto: number | null;
  categoria: Categoria;
  nota: string;
  fechaIso: string;
  tipoDocumento: TipoDocumento;
  rawText: string;
  imageDataUrl: string;
}

const MERCHANT_RULES: Array<{ keywords: string[]; categoria: Categoria; label: string }> = [
  {
    keywords: ['lider', 'líder', 'jumbo', 'unimarc', 'santa isabel', 'tottus', 'acuenta', 'montserrat', 'mayorista'],
    categoria: 'Supermercado',
    label: 'Supermercado',
  },
  {
    keywords: ['cafe', 'café', 'starbucks', 'juan valdez', 'mcdonald', 'burger', 'kfc', 'pizza', 'sushi', 'restaurant', 'panaderia', 'empanada', 'almuerzo', 'comida'],
    categoria: 'Comida',
    label: 'Comida',
  },
  {
    keywords: ['copec', 'shell', 'petrobras', 'uber', 'cabify', 'didi', 'metro', 'bip', 'estacionamiento', 'peaje', 'bencina'],
    categoria: 'Transporte',
    label: 'Transporte',
  },
  {
    keywords: ['cruz verde', 'salcobrand', 'ahumada', 'simi', 'farmacia', 'clinica', 'clínica', 'hospital', 'consulta', 'dental'],
    categoria: 'Salud',
    label: 'Salud',
  },
  {
    keywords: ['enel', 'aguas andinas', 'metrogas', 'entel', 'movistar', 'wom', 'claro', 'vtr', 'arriendo', 'gastos comunes'],
    categoria: 'Casa/Servicios',
    label: 'Servicios',
  },
  {
    keywords: ['cine', 'hoyts', 'cinemark', 'cinepolis', 'spotify', 'netflix', 'teatro', 'bar', 'pub', 'entrada'],
    categoria: 'Ocio',
    label: 'Ocio',
  },
  {
    keywords: ['falabella', 'paris', 'ripley', 'sodimac', 'easy', 'zara', 'h&m', 'mercado libre', 'amazon', 'casaideas'],
    categoria: 'Compras',
    label: 'Compras',
  },
];

/**
 * Redimensiona una imagen para acelerar OCR y guardar preview liviano
 */
export async function fileToCompressedDataUrl(file: File, maxDim = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function parseAmountFromLine(line: string): number | null {
  // Busca montos estilo chileno: $15.000, 15.000, 15000, $ 4.500
  const matches = line.match(/\$?\s*\d{1,3}(?:[.,]\d{3})+|\$?\s*\d{3,7}/g);
  if (!matches) return null;

  const candidates = matches
    .map((m) => {
      const cleaned = m.replace(/[^\d]/g, '');
      const n = parseInt(cleaned, 10);
      return Number.isFinite(n) ? n : 0;
    })
    // Filtrar años tipo 2024-2026 o RUTs muy largos
    .filter((n) => n >= 100 && n <= 20000000);

  if (candidates.length === 0) return null;
  return Math.max(...candidates);
}

export function parseReceiptText(
  rawText: string,
  imageDataUrl: string,
  tipoDocumentoHint?: TipoDocumento
): ReceiptParseResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const lowerFull = rawText.toLowerCase();

  // 1. Tipo de documento
  const tipoDocumento: TipoDocumento =
    tipoDocumentoHint ??
    (lowerFull.includes('transferencia') || lowerFull.includes('comprobante')
      ? 'Comprobante'
      : 'Boleta de compra');

  // 2. Monto total
  let monto: number | null = null;
  const totalRegex = /(total\s*a\s*pagar|total\s*venta|total\s*boleta|monto\s*total|total|importe|pagado)/i;

  for (let i = lines.length - 1; i >= 0; i--) {
    if (totalRegex.test(lines[i])) {
      const found = parseAmountFromLine(lines[i]);
      if (found) {
        monto = found;
        break;
      }
      if (i + 1 < lines.length) {
        const nextFound = parseAmountFromLine(lines[i + 1]);
        if (nextFound) {
          monto = nextFound;
          break;
        }
      }
    }
  }

  if (!monto) {
    // Fallback: mayor monto válido encontrado en el texto
    let maxVal = 0;
    for (const line of lines) {
      const val = parseAmountFromLine(line);
      if (val && val > maxVal && val < 5000000) {
        maxVal = val;
      }
    }
    monto = maxVal > 0 ? maxVal : null;
  }

  // 3. Categoría y Comercio
  let categoria: Categoria = 'Otros';
  let nota = tipoDocumento === 'Comprobante' ? 'Comprobante' : 'Boleta';

  for (const rule of MERCHANT_RULES) {
    const matchedKw = rule.keywords.find((kw) => lowerFull.includes(kw));
    if (matchedKw) {
      categoria = rule.categoria;
      nota = matchedKw.charAt(0).toUpperCase() + matchedKw.slice(1);
      break;
    }
  }

  if (nota === 'Boleta' && lines.length > 0) {
    const firstClean = lines[0].replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s&.-]/g, '').trim();
    if (firstClean.length >= 3 && firstClean.length <= 28) {
      nota = firstClean;
    }
  }

  // 4. Fecha
  let fechaIso = new Date().toISOString();
  const dateMatch = rawText.match(/(\d{1,2})[/-](\d{1,2})[/-](20\d{2}|\d{2})/);
  if (dateMatch) {
    const day = parseInt(dateMatch[1], 10);
    const month = parseInt(dateMatch[2], 10) - 1;
    let year = parseInt(dateMatch[3], 10);
    if (year < 100) year += 2000;
    const parsed = new Date(year, month, day, new Date().getHours(), new Date().getMinutes());
    if (!Number.isNaN(parsed.getTime()) && month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      fechaIso = parsed.toISOString();
    }
  }

  return {
    monto,
    categoria,
    nota,
    fechaIso,
    tipoDocumento,
    rawText,
    imageDataUrl,
  };
}

/**
 * Ejecuta OCR en el navegador usando Tesseract.js
 */
export async function scanReceiptImage(
  file: File,
  tipoDocumentoHint?: TipoDocumento,
  onProgress?: (progress: number) => void
): Promise<ReceiptParseResult> {
  const imageDataUrl = await fileToCompressedDataUrl(file);

  try {
    const worker = await createWorker('spa', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && onProgress) {
          onProgress(Math.round(m.progress * 100));
        }
      },
    });
    const {
      data: { text },
    } = await worker.recognize(imageDataUrl);
    await worker.terminate();

    return parseReceiptText(text, imageDataUrl, tipoDocumentoHint);
  } catch {
    // Fallback sin bloquear al usuario si el OCR falla (offline sin cache de idioma)
    return {
      monto: null,
      categoria: 'Otros',
      nota: tipoDocumentoHint ?? 'Boleta de compra',
      fechaIso: new Date().toISOString(),
      tipoDocumento: tipoDocumentoHint ?? 'Boleta de compra',
      rawText: '',
      imageDataUrl,
    };
  }
}
