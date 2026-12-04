'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { STAFF_KEY } from '@/lib/visitor';
import AdminAuthGuard from './AdminAuthGuard';
import AdminSidebar from './AdminSidebar';
import OrderAlertListener from './OrderAlertListener';
import PaymentLockScreen from './PaymentLockScreen';
import type { BillingLock, CopRate } from '@/lib/billingLock';

export default function AdminLayoutClient({
  children,
  billingLock,
  copRate,
}: {
  children: React.ReactNode;
  billingLock: BillingLock;
  copRate: CopRate | null;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/admin/login';
  // /admin/agencia controla el bloqueo desde afuera: si quedara detrás del
  // mismo bloqueo, nadie podría entrar a desactivarlo.
  const isAgenciaPage = pathname === '/admin/agencia';

  // Al instalar el panel en la pantalla de inicio (obligatorio en iPhone
  // para recibir avisos) se usa el manifiesto del admin: ícono "Brooklyn
  // Admin" que abre directo en Pedidos, como la app de Shopify.
  // Este celular es del equipo: sus visitas a la tienda no se cuentan en
  // las estadísticas ni en el Píxel de Meta.
  useEffect(() => {
    try {
      localStorage.setItem(STAFF_KEY, '1');
    } catch {
      /* nada */
    }
  }, []);

  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) return;
    const original = link.href;
    link.href = '/admin.webmanifest';
    return () => {
      link.href = original;
    };
  }, []);

  if (isLoginPage || isAgenciaPage) return <>{children}</>;
  // Pago pendiente: en lugar del panel solo se muestra el aviso (no se
  // carga ninguna pantalla ni dato del panel por detrás).
  if (billingLock.active) return <PaymentLockScreen lock={billingLock} copRate={copRate} />;

  return (
    <AdminAuthGuard>
      <div className="flex min-h-screen flex-col bg-cream sm:flex-row">
        <AdminSidebar />
        <div className="min-w-0 flex-1 p-4 sm:p-8">
          {/* Barra de notificaciones arriba del contenido (no flotante) para
              que nunca tape los botones de guardar del panel. */}
          <OrderAlertListener />
          {children}
        </div>
      </div>
    </AdminAuthGuard>
  );
}
