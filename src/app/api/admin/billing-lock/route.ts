import { NextResponse, type NextRequest } from 'next/server';
import { createHash, timingSafeEqual } from 'node:crypto';
import { billingLockStorage, getBillingLock, updateBillingLock, type BillingLock } from '@/lib/billingLock';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Protegido con su propia clave (AGENCY_SECRET), separada del login del
// administrador de la tienda: solo la agencia puede ver o cambiar el bloqueo.
function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.AGENCY_SECRET;
  const given = request.headers.get('x-agency-key') ?? '';
  if (!secret || !given) return false;
  const a = createHash('sha256').update(secret).digest();
  const b = createHash('sha256').update(given).digest();
  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: 'Clave incorrecta.' }, { status: 401 });
  return NextResponse.json({ lock: await getBillingLock(), storage: billingLockStorage() });
}

export async function PUT(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: 'Clave incorrecta.' }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Partial<BillingLock> | null;
  if (!body) return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });

  const update: Partial<BillingLock> = {};
  if (typeof body.active === 'boolean') update.active = body.active;
  if (Number(body.amountUsd) > 0) update.amountUsd = Number(body.amountUsd);
  if (typeof body.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) update.dueDate = body.dueDate;

  try {
    await updateBillingLock(update);
    return NextResponse.json({ lock: await getBillingLock(), storage: billingLockStorage() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'No se pudo guardar.' }, { status: 500 });
  }
}
