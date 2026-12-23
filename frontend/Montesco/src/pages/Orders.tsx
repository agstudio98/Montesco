import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { CheckCircle2, Circle, PackageCheck, RefreshCw, Truck } from 'lucide-react';

type Order = { _id: string; totalPrice: number; createdAt: string; orderItems: { name: string; qty: number; image: string }[]; trackingProvider?: 'oca' | 'andreani'; trackingStage: number; trackingStatus: string; deliveryConfirmation: string; deliveryIssue?: string; isTestOrder?: boolean; trackingHistory: { stage: number; status: string; message: string; changedAt: string }[] };
const phases = ['Preparando el pedido', 'Llegó al centro de distribución', 'Salió del centro de distribución', 'El camión llegó a tu domicilio'];

export default function Orders() {
  const { user, setShowAuthModal } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [confirmOrder, setConfirmOrder] = useState<Order | null>(null); const [sending, setSending] = useState(false);
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError('');
    try { const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/orders`, { headers: { Authorization: `Bearer ${user.token}` } }); const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudieron cargar los pedidos.'); setOrders(body.data); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudieron cargar los pedidos.'); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { if (!user) setShowAuthModal(true); else void load(); }, [user, setShowAuthModal, load]);
  useEffect(() => { if (!user) return; const timer = window.setInterval(() => { void load(); }, 30000); return () => window.clearInterval(timer); }, [user, load]);
  useEffect(() => { if (!confirmOrder) { const awaiting = orders.find(order => order.trackingStage === 4 && order.trackingStatus === 'arrived_at_home' && order.deliveryConfirmation === 'pending'); if (awaiting) setConfirmOrder(awaiting); } }, [orders, confirmOrder]);

  const confirmDelivery = async (received: boolean) => {
    if (!user || !confirmOrder) return; setSending(true); setError('');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/orders/${confirmOrder._id}/delivery-confirmation`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` }, body: JSON.stringify({ received, note: received ? '' : 'El cliente indicó que todavía no recibió el pedido.' }) });
      const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo guardar la confirmación.');
      setOrders(current => received ? current.filter(order => order._id !== confirmOrder._id) : current.map(order => order._id === confirmOrder._id ? body.data : order)); setConfirmOrder(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar la confirmación.'); }
    finally { setSending(false); }
  };

  if (!user) return <main className="min-h-screen pt-32 text-center">Iniciá sesión para consultar tus pedidos.</main>;
  return <main className="mx-auto min-h-screen max-w-5xl px-4 pb-20 pt-28 text-montesco-black dark:text-montesco-white sm:px-6"><header className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-montesco-brown-dark">Montesco · cuenta</p><h1 className="mt-1 text-3xl font-anton uppercase sm:text-4xl">Mis pedidos</h1></div><button onClick={() => void load()} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-300 px-4 text-sm dark:border-white/20"><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/> Actualizar</button></header>
    {error && <p role="alert" className="mb-5 rounded-xl bg-red-100 p-4 text-sm text-red-700">{error}</p>}{loading ? <p className="py-14 text-center text-gray-500">Cargando pedidos…</p> : orders.length === 0 ? <div className="rounded-2xl border border-gray-200 p-8 text-center dark:border-white/10"><PackageCheck className="mx-auto mb-3 opacity-50"/><p>Todavía no hay envíos en seguimiento.</p></div> : <div className="space-y-5">{orders.map(order => <article key={order._id} className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-white/5 sm:p-6"><header className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">Pedido #{order._id.slice(-8).toUpperCase()}</h2><p className="mt-1 text-xs text-gray-500">Compra del {new Date(order.createdAt).toLocaleDateString('es-AR')} · {order.orderItems.map(item => `${item.name} ×${item.qty}`).join(', ')}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-montesco-brown-dark/10 px-3 py-2 text-xs font-semibold">{order.trackingProvider === 'oca' ? 'OCA' : order.trackingProvider === 'andreani' ? 'Andreani' : 'Transportista a asignar'} <Truck size={15}/></span></header><div className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-4">{phases.map((phase, index) => { const done = index + 1 <= order.trackingStage && order.trackingStatus !== 'delivery_issue'; const current = index + 1 === order.trackingStage; return <div key={phase} className={`rounded-xl p-3 text-xs ${done ? 'bg-green-700 text-white' : current ? 'bg-montesco-brown-dark text-white' : 'bg-gray-100 text-gray-500 dark:bg-white/5'}`}><span className="mb-2 block">{done ? <CheckCircle2 size={17}/> : <Circle size={17}/>}</span>{phase}</div>; })}</div>{order.deliveryIssue && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Estamos revisando tu aviso: {order.deliveryIssue}</p>}{order.trackingHistory?.length > 0 && <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">Ver movimientos del envío</summary><ol className="mt-3 space-y-2 border-l-2 border-gray-200 pl-4 text-sm dark:border-white/10">{order.trackingHistory.map((event, index) => <li key={`${event.changedAt}-${index}`}><p>{event.message}</p><time className="text-xs text-gray-500">{new Date(event.changedAt).toLocaleString('es-AR')}</time></li>)}</ol></details>}</article>)}</div>}
    {confirmOrder && <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl bg-white p-6 text-montesco-black shadow-2xl dark:bg-montesco-black dark:text-montesco-white sm:p-8"><PackageCheck className="mb-4 text-green-700" size={34}/><h2 className="text-2xl font-anton uppercase">¿Recibiste tu pedido?</h2><p className="my-3 text-sm text-gray-500">El seguimiento indica que el camión llegó a tu domicilio. Confirmá la entrega del pedido #{confirmOrder._id.slice(-8).toUpperCase()}.</p><div className="mt-5 flex flex-col gap-2 sm:flex-row"><button disabled={sending} onClick={() => void confirmDelivery(true)} className="min-h-12 flex-1 rounded-xl bg-green-700 px-4 font-semibold text-white disabled:opacity-50">Sí, lo recibí</button><button disabled={sending} onClick={() => void confirmDelivery(false)} className="min-h-12 flex-1 rounded-xl border border-red-300 px-4 font-semibold text-red-700 disabled:opacity-50">No, todavía no</button></div></section></div>}
  </main>;
}
