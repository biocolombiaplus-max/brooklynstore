'use client';

import { useState } from 'react';
import type { BillingLock, CopRate } from '@/lib/billingLock';

// Número de soporte de la agencia (BioMarketing).
const SUPPORT_NUMBER = '573505457420';

// Datos para pagar por Bre-B (pagos inmediatos de Colombia).
const BREB_KEY = '@OTO262';
const BREB_HOLDER = 'Juan Carlos Cáceres';

const cop = (n: number) => `$${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(n)}`;
// Se redondea a la centena siguiente para que el pago siempre alcance.
const copAmount = (usd: number, rate: number) => Math.ceil((usd * rate) / 100) * 100;

function daysOverdue(dueDateIso: string): number {
  const due = new Date(`${dueDateIso}T00:00:00`);
  return Math.max(0, Math.floor((Date.now() - due.getTime()) / 86400000));
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Pantalla de pago pendiente del plan de mantenimiento con BioMarketing:
// identificada siempre como tal (nunca como una suspensión de Vercel,
// Firebase u otro proveedor). Reemplaza todo el panel — no se carga nada
// por detrás — hasta que la agencia la desactive desde /admin/agencia.
// La tienda pública sigue funcionando y recibiendo pedidos.
export default function PaymentLockScreen({ lock, copRate }: { lock: BillingLock; copRate: CopRate | null }) {
  const [copied, setCopied] = useState(false);
  const overdue = daysOverdue(lock.dueDate);
  const pesos = copRate ? copAmount(lock.amountUsd, copRate.rate) : null;
  const message = `Hola, les escribo de Brooklyn Store 👋. Ya hice el pago del plan de mantenimiento y servidor: US$ ${lock.amountUsd}${
    pesos ? ` (${cop(pesos)} COP)` : ''
  } a la llave Bre-B ${BREB_KEY}. Les envío el comprobante para reactivar el panel.`;
  const waLink = `https://wa.me/${SUPPORT_NUMBER}?text=${encodeURIComponent(message)}`;

  function copyKey() {
    navigator.clipboard
      ?.writeText(BREB_KEY)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] p-5">
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-3xl bg-white p-7 shadow-dark ring-1 ring-primary/40">
        <span className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.22),transparent_70%)]" />
        <span className="relative mb-4 inline-flex items-center gap-2 rounded-full border border-urgent/30 bg-urgent/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-widest text-urgent">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-urgent" />
          Pago pendiente
        </span>

        <h1 className="relative font-heading text-2xl font-black leading-tight text-ink">Panel administrativo en pausa</h1>
        <p className="relative mt-2 text-sm leading-relaxed text-muted">
          El plan de mantenimiento y servidor de tu tienda con <strong className="text-ink">BioMarketing</strong> está vencido. Regulariza el pago
          para volver a usar el panel. <strong className="text-ink">Tu tienda sigue abierta y recibiendo pedidos.</strong>
        </p>

        {/* Valor en dólares y en pesos colombianos del día */}
        <div className="relative mt-5 rounded-2xl bg-cream-alt px-4 py-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wide text-muted">Valor a pagar</span>
            <span className="font-heading text-2xl font-black text-ink">US$ {lock.amountUsd}</span>
          </div>
          {pesos && copRate && (
            <>
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wide text-muted">En pesos colombianos</span>
                <span className="whitespace-nowrap font-heading text-xl font-black text-ink">{cop(pesos)} COP</span>
              </div>
              <p className="mt-1.5 text-right text-[10px] text-muted">
                {copRate.source} · {formatDate(new Date())}: {cop(copRate.rate)} por dólar
              </p>
            </>
          )}
        </div>

        {/* Datos de pago Bre-B */}
        <div className="relative mt-2.5 rounded-2xl bg-[#0a0a0a] px-4 py-4 text-white ring-1 ring-primary/40">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary-light">Paga con llave Bre-B</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="font-heading text-2xl font-black tracking-[0.12em]">{BREB_KEY}</span>
            <button
              type="button"
              onClick={copyKey}
              className="shrink-0 rounded-full bg-gold-gradient px-3.5 py-1.5 text-[11px] font-extrabold uppercase text-ink"
            >
              {copied ? '✓ Copiada' : 'Copiar'}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-white/70">
            A nombre de <strong className="text-white">{BREB_HOLDER}</strong>
          </p>
        </div>

        <div className="relative mt-2.5 flex items-center justify-between rounded-2xl bg-urgent/[0.07] px-4 py-3.5 ring-1 ring-urgent/20">
          <span className="text-[11px] font-bold uppercase tracking-wide text-urgent">Días en mora</span>
          <span className="font-heading text-lg font-black text-urgent">
            {overdue} {overdue === 1 ? 'día' : 'días'}
          </span>
        </div>
        <p className="relative mt-3 text-xs text-muted">
          Vencimiento: <b className="text-ink">{formatDate(new Date(`${lock.dueDate}T00:00:00`))}</b>
        </p>

        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-whatsapp py-4 text-sm font-extrabold text-white shadow-soft transition-transform hover:scale-[1.02]"
        >
          Ya pagué · Enviar comprobante
        </a>
        <p className="relative mt-3 text-center text-[11px] text-muted">El panel se reactiva apenas se confirma el pago.</p>
      </div>
    </div>
  );
}
