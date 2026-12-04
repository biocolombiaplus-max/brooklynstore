'use client';

import { useState, type FormEvent } from 'react';
import type { BillingLock } from '@/lib/billingLock';

// Control interno de la agencia: activa o quita el bloqueo del panel por
// pago pendiente. No está enlazado desde ningún menú; pide la clave de
// agencia (AGENCY_SECRET en Vercel), distinta del login de la tienda.
export default function AgenciaPage() {
  const [key, setKey] = useState('');
  const [lock, setLock] = useState<BillingLock | null>(null);
  const [storage, setStorage] = useState<'firestore' | 'env'>('firestore');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function call(method: 'GET' | 'PUT', body?: BillingLock) {
    const res = await fetch('/api/admin/billing-lock', {
      method,
      headers: { 'x-agency-key': key, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || 'Error inesperado.');
    setLock(data.lock);
    setStorage(data.storage);
  }

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await call('GET');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Clave incorrecta.');
    } finally {
      setLoading(false);
    }
  }

  async function save(next: BillingLock) {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await call('PUT', next);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  if (!lock) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-5">
        <form onSubmit={handleUnlock} className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-dark">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-primary">BioMarketing</p>
          <h1 className="mt-1 font-heading text-xl font-black text-ink">Acceso de agencia</h1>
          <p className="mt-1 text-sm text-muted">Ingresa la clave de agencia para continuar.</p>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Clave de agencia"
            autoFocus
            className="input-pro mt-5 text-center"
          />
          <button type="submit" disabled={!key || loading} className="btn-primary mt-3 w-full disabled:opacity-50">
            {loading ? 'Verificando…' : 'Entrar'}
          </button>
          {error && <p className="mt-3 text-sm font-semibold text-urgent">{error}</p>}
        </form>
      </div>
    );
  }

  const envOnly = storage === 'env';

  return (
    <div className="min-h-screen bg-cream px-5 py-14">
      <div className="mx-auto max-w-lg">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-primary">BioMarketing · control interno</p>
        <h1 className="mt-1 font-heading text-2xl font-black text-ink">Bloqueo del panel por pago pendiente</h1>
        <p className="mt-2 text-sm text-muted">
          Con el bloqueo activo, al entrar a /admin solo se ve el aviso de pago. La tienda pública sigue vendiendo normal.
        </p>

        <div className={`mt-6 rounded-3xl p-6 shadow-soft ring-1 ${lock.active ? 'bg-urgent/5 ring-urgent/30' : 'bg-white ring-border'}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Estado</p>
              <p className={`text-lg font-black ${lock.active ? 'text-urgent' : 'text-[#128C4B]'}`}>
                {lock.active ? '🔒 Panel bloqueado' : '✅ Panel activo'}
              </p>
            </div>
            <button
              type="button"
              disabled={saving || envOnly}
              onClick={() => save({ ...lock, active: !lock.active })}
              className={`rounded-xl px-5 py-3 text-sm font-extrabold text-white shadow-soft disabled:opacity-50 ${lock.active ? 'bg-[#128C4B]' : 'bg-urgent'}`}
            >
              {saving ? 'Guardando…' : lock.active ? 'Desbloquear' : 'Bloquear ahora'}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted">Monto (USD)</span>
              <input
                type="number"
                min={1}
                value={lock.amountUsd}
                disabled={envOnly}
                onChange={(e) => setLock({ ...lock, amountUsd: Number(e.target.value) || 0 })}
                className="input-pro"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted">Vencimiento</span>
              <input
                type="date"
                value={lock.dueDate}
                disabled={envOnly}
                onChange={(e) => setLock({ ...lock, dueDate: e.target.value })}
                className="input-pro"
              />
            </label>
          </div>
          <button type="button" onClick={() => save(lock)} disabled={saving || envOnly} className="btn-primary mt-4 w-full disabled:opacity-50">
            {saved ? 'Guardado ✓' : 'Guardar monto y fecha'}
          </button>
          {error && <p className="mt-3 text-sm font-semibold text-urgent">{error}</p>}
        </div>

        {envOnly && (
          <div className="mt-4 rounded-2xl bg-gold-50 p-4 text-xs leading-relaxed text-ink ring-1 ring-primary/30">
            <strong>Modo variables de Vercel:</strong> falta la cuenta de servicio de Firebase (FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL,
            FIREBASE_ADMIN_PRIVATE_KEY), así que el bloqueo se maneja con BILLING_LOCK_ACTIVE (1 = bloqueado), BILLING_LOCK_AMOUNT y
            BILLING_LOCK_DUE en Vercel, y se aplica al hacer Redeploy. Con la cuenta de servicio se controla desde aquí al instante.
          </div>
        )}
      </div>
    </div>
  );
}
