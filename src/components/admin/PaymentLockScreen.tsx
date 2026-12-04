import type { BillingLock } from '@/lib/billingLock';

// Número de soporte de la agencia (BioMarketing).
const SUPPORT_NUMBER = '573505457420';
const SUPPORT_MESSAGE =
  'Hola, les escribo de Brooklyn Store 👋. Vi el aviso de pago pendiente del plan de mantenimiento y servidor de la tienda — quiero ponerme al día. ¿Me ayudan con el proceso de pago?';

function daysOverdue(dueDateIso: string): number {
  const due = new Date(`${dueDateIso}T00:00:00`);
  return Math.max(0, Math.floor((Date.now() - due.getTime()) / 86400000));
}

function formatDueDate(dueDateIso: string): string {
  return new Date(`${dueDateIso}T00:00:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Pantalla de pago pendiente del plan de mantenimiento con BioMarketing:
// identificada siempre como tal (nunca como una suspensión de Vercel,
// Firebase u otro proveedor). Reemplaza todo el panel — no se carga nada
// por detrás — hasta que la agencia la desactive desde /admin/agencia.
// La tienda pública sigue funcionando y recibiendo pedidos.
export default function PaymentLockScreen({ lock }: { lock: BillingLock }) {
  const waLink = `https://wa.me/${SUPPORT_NUMBER}?text=${encodeURIComponent(SUPPORT_MESSAGE)}`;
  const overdue = daysOverdue(lock.dueDate);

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

        <div className="relative mt-5 flex items-center justify-between rounded-2xl bg-cream-alt px-4 py-4">
          <span className="text-[11px] font-bold uppercase tracking-wide text-muted">Valor a pagar</span>
          <span className="font-heading text-2xl font-black text-ink">US$ {lock.amountUsd}</span>
        </div>
        <div className="relative mt-2.5 flex items-center justify-between rounded-2xl bg-urgent/[0.07] px-4 py-3.5 ring-1 ring-urgent/20">
          <span className="text-[11px] font-bold uppercase tracking-wide text-urgent">Días en mora</span>
          <span className="font-heading text-lg font-black text-urgent">
            {overdue} {overdue === 1 ? 'día' : 'días'}
          </span>
        </div>
        <p className="relative mt-3 text-xs text-muted">
          Vencimiento: <b className="text-ink">{formatDueDate(lock.dueDate)}</b>
        </p>

        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-whatsapp py-4 text-sm font-extrabold text-white shadow-soft transition-transform hover:scale-[1.02]"
        >
          Ya pagué / Hablar con soporte
        </a>
        <p className="relative mt-3 text-center text-[11px] text-muted">El panel se reactiva apenas se confirma el pago.</p>
      </div>
    </div>
  );
}
