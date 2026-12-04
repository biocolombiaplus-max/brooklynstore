import { adminDb, ADMIN_SDK_DEBUG_REASON } from './firebase-admin';

// Bloqueo del panel por pago pendiente del plan de mantenimiento con la
// agencia (BioMarketing). La tienda pública sigue vendiendo normal: solo se
// bloquea /admin hasta que la agencia lo desactive desde /admin/agencia.
//
// Se guarda en Firestore (colección "internal", que las reglas no dejan leer
// ni escribir desde el navegador) usando la cuenta de servicio. Sin cuenta
// de servicio configurada, se controla con variables de entorno de Vercel:
// BILLING_LOCK_ACTIVE=1, BILLING_LOCK_AMOUNT=25, BILLING_LOCK_DUE=2026-12-01.
const COLLECTION = 'internal';
const DOC_ID = 'billingLock';

export interface BillingLock {
  active: boolean;
  amountUsd: number;
  dueDate: string; // "2026-12-01"
}

function fromEnv(): BillingLock {
  const due = process.env.BILLING_LOCK_DUE?.trim() ?? '';
  return {
    active: ['1', 'true', 'si', 'sí'].includes((process.env.BILLING_LOCK_ACTIVE ?? '').trim().toLowerCase()),
    amountUsd: Number(process.env.BILLING_LOCK_AMOUNT) > 0 ? Number(process.env.BILLING_LOCK_AMOUNT) : 25,
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : new Date().toISOString().slice(0, 10),
  };
}

export const billingLockStorage = (): 'firestore' | 'env' => (adminDb ? 'firestore' : 'env');

export async function getBillingLock(): Promise<BillingLock> {
  const fallback = fromEnv();
  if (!adminDb) return fallback;
  try {
    const data = (await adminDb.collection(COLLECTION).doc(DOC_ID).get()).data();
    if (!data) return fallback;
    return {
      // La variable de Vercel también puede activarlo (bloqueo de emergencia).
      active: fallback.active || data.active === true,
      amountUsd: Number(data.amountUsd) > 0 ? Number(data.amountUsd) : fallback.amountUsd,
      dueDate: typeof data.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.dueDate) ? data.dueDate : fallback.dueDate,
    };
  } catch (error) {
    console.error('[billing-lock] No se pudo leer el estado.', error);
    return fallback;
  }
}

export async function updateBillingLock(partial: Partial<BillingLock>): Promise<void> {
  if (!adminDb) throw new Error(ADMIN_SDK_DEBUG_REASON || 'Firebase admin no está configurado.');
  const fields = Object.keys(partial);
  if (fields.length === 0) return;
  await adminDb.collection(COLLECTION).doc(DOC_ID).set(partial, { mergeFields: fields });
}

// Tasa del dólar en pesos colombianos para mostrar el valor del día.
// 1) TRM oficial (Superfinanciera, datos.gov.co); 2) y 3) servicios públicos
// de tasas de cambio como respaldo. BILLING_LOCK_COP_RATE la fija a mano.
// Se guarda 6 horas en caché.
export interface CopRate {
  rate: number;
  source: string;
}

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, { signal: controller.signal, next: { revalidate: 21600 } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const validRate = (n: unknown) => (typeof n === 'number' || typeof n === 'string') && Number(n) > 1000 && Number(n) < 20000;

export async function getUsdCopRate(): Promise<CopRate | null> {
  const manual = Number(process.env.BILLING_LOCK_COP_RATE);
  if (validRate(manual)) return { rate: manual, source: 'Tasa fijada' };

  const trm = (await fetchJson('https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde%20DESC')) as
    | { valor?: string }[]
    | null;
  if (Array.isArray(trm) && validRate(trm[0]?.valor)) return { rate: Number(trm[0].valor), source: 'TRM oficial' };

  const er = (await fetchJson('https://open.er-api.com/v6/latest/USD')) as { rates?: { COP?: number } } | null;
  if (er?.rates && validRate(er.rates.COP)) return { rate: Number(er.rates.COP), source: 'Tasa del día' };

  const fx = (await fetchJson('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json')) as {
    usd?: { cop?: number };
  } | null;
  if (fx?.usd && validRate(fx.usd.cop)) return { rate: Number(fx.usd.cop), source: 'Tasa del día' };

  return null;
}
