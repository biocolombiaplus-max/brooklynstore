import type { Metadata } from 'next';
import AdminLayoutClient from '@/components/admin/AdminLayoutClient';
import { getBillingLock, getUsdCopRate } from '@/lib/billingLock';

// Al instalar el panel en la pantalla de inicio (necesario en iPhone para
// recibir notificaciones) se abre directo en Pedidos, como la app de Shopify.
export const metadata: Metadata = {
  title: 'Brooklyn Admin',
  appleWebApp: { capable: true, title: 'Brooklyn Admin', statusBarStyle: 'black' },
  robots: { index: false, follow: false },
};

// El panel administrativo depende siempre de datos en vivo de Firestore/Auth,
// así que no tiene sentido pre-renderizarlo de forma estática en el build.
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const billingLock = await getBillingLock();
  // La tasa del dólar solo se consulta cuando el bloqueo está activo.
  const copRate = billingLock.active ? await getUsdCopRate() : null;
  return (
    <AdminLayoutClient billingLock={billingLock} copRate={copRate}>
      {children}
    </AdminLayoutClient>
  );
}
