import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, Loader2, MessageCircle, PackageCheck, Truck, X } from 'lucide-react';

type AdminSession = { name: string; token: string };
type Submission = { _id: string; name: string; image: string; description: string; price: number; category: string; tags: string[]; user?: { name: string; email: string } };
type TrackedOrder = { _id: string; user?: { name: string; email: string }; orderItems: { name: string; qty: number; image: string }[]; totalPrice: number; trackingStage: number; trackingStatus: string; trackingProvider?: 'oca' | 'andreani'; deliveryConfirmation: string; deliveryIssue?: string; isTestOrder?: boolean; trackingHistory: { stage: number; message: string; changedAt: string }[] };
type ChatMessage = { _id: string; sender: 'admin' | 'distributor'; text: string; createdAt: string };
const stages = ['Preparando el pedido', 'Llegó al centro de distribución', 'Salió del centro de distribución', 'El camión llegó al domicilio'];

export default function Moderation() {
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [username, setUsername] = useState(''); const [password, setPassword] = useState('');
  const [tab, setTab] = useState<'catalog' | 'tracking'>('catalog');
  const [items, setItems] = useState<Submission[]>([]); const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [providerChoice, setProviderChoice] = useState<Record<string, 'oca' | 'andreani'>>({});
  const [chatOrder, setChatOrder] = useState(''); const [chatSender, setChatSender] = useState<'admin' | 'distributor'>('admin');
  const [chatText, setChatText] = useState(''); const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [testProvider, setTestProvider] = useState<'oca' | 'andreani'>('oca'); const [testEmail, setTestEmail] = useState(''); const [notice, setNotice] = useState('');
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const [busyId, setBusyId] = useState('');

  const loadQueue = useCallback(async (token: string) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/products/moderation`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo cargar la revisión.'); setItems(body.data);
  }, []);
  const loadTracking = useCallback(async (token: string) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/admin/tracking`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo cargar el seguimiento.'); setOrders(body.data);
  }, []);

  const signIn = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/users/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const body = await response.json();
      if (!response.ok || !body.data?.isAdmin || !body.data?.token) throw new Error(body.message || 'No se pudo validar el acceso administrador.');
      const session = { name: body.data.name, token: body.data.token }; setAdmin(session); setPassword(''); await Promise.all([loadQueue(session.token), loadTracking(session.token)]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Error al iniciar sesión.'); }
    finally { setLoading(false); }
  };

  const review = async (item: Submission, decision: 'approve' | 'reject') => {
    if (!admin) return;
    let note = '';
    if (decision === 'reject') { note = window.prompt('Motivo del rechazo:')?.trim() || ''; if (note.length < 3) return; }
    setBusyId(item._id); setError('');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/products/moderation/${item._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` }, body: JSON.stringify({ decision, note }) });
      const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo guardar la revisión.'); setItems(current => current.filter(row => row._id !== item._id));
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar la revisión.'); }
    finally { setBusyId(''); }
  };

  const advance = async (order: TrackedOrder) => {
    if (!admin) return; setBusyId(order._id); setError('');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/admin/tracking/${order._id}/advance`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` }, body: JSON.stringify({ provider: providerChoice[order._id] || order.trackingProvider }) });
      const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo actualizar el envío.'); setOrders(current => current.map(row => row._id === order._id ? body.data : row));
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo actualizar el envío.'); }
    finally { setBusyId(''); }
  };
  const retryDelivery = async (order: TrackedOrder) => {
    if (!admin) return; setBusyId(order._id);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/admin/tracking/${order._id}/retry`, { method: 'PATCH', headers: { Authorization: `Bearer ${admin.token}` } });
      const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo reprogramar la entrega.'); setOrders(current => current.map(row => row._id === order._id ? body.data : row));
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo reprogramar la entrega.'); }
    finally { setBusyId(''); }
  };
  const createTestOrder = async () => {
    if (!admin) return; setBusyId('test-order'); setError(''); setNotice('');
    try { const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/admin/tracking/test-order`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` }, body: JSON.stringify({ provider: testProvider, customerEmail: testEmail.trim() || undefined }) }); const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo crear el pedido de prueba.'); setOrders(current => [body.data, ...current]); setNotice('Pedido de prueba creado como pagado; no se realizó ningún cobro.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo crear el pedido de prueba.'); }
    finally { setBusyId(''); }
  };
  const removeTestOrder = async (order: TrackedOrder) => {
    if (!admin) return; setBusyId(order._id);
    try { const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/admin/tracking/${order._id}/test-order`, { method: 'DELETE', headers: { Authorization: `Bearer ${admin.token}` } }); const body = await response.json(); if (!response.ok) throw new Error(body.message || 'No se pudo eliminar la prueba.'); setOrders(current => current.filter(row => row._id !== order._id)); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo eliminar la prueba.'); }
    finally { setBusyId(''); }
  };

  useEffect(() => {
    if (!admin || !chatOrder) { setMessages([]); return; }
    const order = orders.find(row => row._id === chatOrder); if (!order?.trackingProvider) return;
    fetch(`${import.meta.env.VITE_API_URL}/payments/admin/carriers/${order.trackingProvider}/messages?order=${chatOrder}`, { headers: { Authorization: `Bearer ${admin.token}` } })
      .then(async response => { const body = await response.json(); if (!response.ok) throw new Error(body.message); setMessages(body.data); })
      .catch(e => setError(e instanceof Error ? e.message : 'No se pudo cargar el chat.'));
  }, [admin, chatOrder, orders]);

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault(); const order = orders.find(row => row._id === chatOrder); if (!admin || !order?.trackingProvider || !chatText.trim()) return;
    const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/admin/carriers/${order.trackingProvider}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` }, body: JSON.stringify({ order: order._id, text: chatText.trim(), sender: chatSender }) });
    const body = await response.json(); if (!response.ok) { setError(body.message || 'No se pudo guardar el mensaje.'); return; }
    setMessages(current => [...current, body.data]); setChatText('');
  };

  if (!admin) return <main className="mx-auto flex min-h-[70vh] max-w-lg items-center px-5 pb-16 pt-28 text-montesco-black dark:text-montesco-white sm:pt-32"><section className="w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-xl dark:border-white/10 dark:bg-white/5"><p className="text-xs font-bold uppercase tracking-[.2em] text-montesco-brown-dark">Montesco · acceso interno</p><h1 className="mb-6 mt-2 text-3xl font-anton uppercase">Modo administrador</h1><form onSubmit={signIn} className="space-y-4"><label className="block text-sm font-semibold">Usuario<input autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} className="mt-2 w-full rounded-xl border border-gray-300 bg-transparent p-3 text-base dark:border-white/20" /></label><label className="block text-sm font-semibold">Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-gray-300 bg-transparent p-3 text-base dark:border-white/20" /></label>{error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-700">{error}</p>}<button disabled={loading} className="w-full rounded-xl bg-montesco-brown-dark p-4 font-bold text-white disabled:opacity-60">{loading ? 'Ingresando…' : 'Ingresar a administración'}</button></form></section></main>;

  return <main className="mx-auto max-w-6xl px-4 pb-10 pt-28 text-montesco-black dark:text-montesco-white sm:px-6 sm:pb-14 sm:pt-32"><header className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm text-gray-500">Sesión de {admin.name}</p><h1 className="text-3xl font-anton uppercase sm:text-4xl">Administración</h1></div><button onClick={() => { setAdmin(null); setItems([]); setOrders([]); setUsername(''); }} className="rounded-xl border border-gray-300 px-4 py-3 text-sm dark:border-white/20">Cerrar sesión</button></header>
    <nav className="mb-7 flex gap-2 overflow-x-auto border-b border-gray-200 pb-3 dark:border-white/10"><button onClick={() => setTab('catalog')} className={`shrink-0 rounded-xl px-4 py-3 text-sm font-semibold ${tab === 'catalog' ? 'bg-montesco-brown-dark text-white' : 'bg-gray-100 dark:bg-white/5'}`}>Moderación del catálogo</button><button onClick={() => setTab('tracking')} className={`shrink-0 rounded-xl px-4 py-3 text-sm font-semibold ${tab === 'tracking' ? 'bg-montesco-brown-dark text-white' : 'bg-gray-100 dark:bg-white/5'}`}>Seguimiento de pedidos</button></nav>
    {error && <p role="alert" className="mb-4 rounded-xl bg-red-100 p-4 text-red-700">{error}</p>}{notice && <p role="status" className="mb-4 rounded-xl bg-green-100 p-4 text-green-800">{notice}</p>}
    {tab === 'catalog' ? (items.length === 0 ? <p className="rounded-2xl border border-gray-200 p-8 dark:border-white/10">No hay publicaciones pendientes.</p> : <div className="grid gap-5 md:grid-cols-2">{items.map(item => <article key={item._id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-white/5"><img src={item.image} alt={item.name} className="h-56 w-full object-cover"/><div className="p-5"><h2 className="text-xl font-semibold">{item.name}</h2><p className="my-2 text-sm text-gray-500">{item.user?.name} · {item.user?.email}</p><p>{item.description}</p><p className="my-3 font-bold">${item.price.toLocaleString('es-AR')} ARS</p><div className="flex flex-wrap gap-3"><button disabled={Boolean(busyId)} onClick={() => void review(item, 'approve')} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-700 px-4 text-sm font-semibold text-white disabled:opacity-50"><Check size={16}/> Aprobar</button><button disabled={Boolean(busyId)} onClick={() => void review(item, 'reject')} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-500 px-4 text-sm text-red-600 disabled:opacity-50"><X size={16}/> Rechazar</button></div></div></article>)}</div>) : <><section className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><h2 className="font-bold">Pedido de prueba pagado</h2><p className="mt-1 text-sm">Crea un pedido sin cobrar para probar etapas y confirmación. Dejá el correo vacío para usar la cuenta administradora.</p><div className="mt-3 flex flex-col gap-2 sm:flex-row"><select value={testProvider} onChange={e => setTestProvider(e.target.value as 'oca' | 'andreani')} className="min-h-11 rounded-xl border border-amber-300 bg-white px-3"><option value="oca">OCA</option><option value="andreani">Andreani</option></select><input type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)} placeholder="Correo de la cuenta que verá el rastreo (opcional)" className="min-h-11 min-w-0 flex-1 rounded-xl border border-amber-300 bg-white px-3 text-sm"/><button disabled={busyId === 'test-order'} onClick={() => void createTestOrder()} className="min-h-11 rounded-xl bg-amber-900 px-4 text-sm font-bold text-white disabled:opacity-50">{busyId === 'test-order' ? 'Creando…' : 'Crear pedido de prueba'}</button></div></section>{orders.length === 0 ? <p className="rounded-2xl border border-gray-200 p-8 dark:border-white/10">No hay pedidos pagados pendientes de entrega.</p> : <div className="space-y-5">{orders.map(order => <article key={order._id} className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-white/5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold">Pedido #{order._id.slice(-8).toUpperCase()} {order.isTestOrder && <span className="ml-2 rounded bg-amber-100 px-2 py-1 text-[10px] uppercase text-amber-900">Prueba sin cobro</span>}</h2><p className="text-sm text-gray-500">{order.user?.name} · {order.user?.email}</p></div><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">{order.deliveryConfirmation === 'issue_reported' ? 'Requiere atención' : `Etapa ${order.trackingStage} de 4`}</span></div><p className="mt-3 font-semibold">{order.orderItems.map(item => `${item.name} ×${item.qty}`).join(', ')}</p><div className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-4">{stages.map((stage, index) => <div key={stage} className={`rounded-xl p-3 text-xs ${index + 1 <= order.trackingStage ? 'bg-montesco-brown-dark text-white' : 'bg-gray-100 text-gray-500 dark:bg-white/5'}`}><span className="mb-1 block font-bold">{index + 1}.</span>{stage}</div>)}</div>{order.deliveryIssue && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">El cliente informa: {order.deliveryIssue}</p>}<div className="flex flex-col gap-3 sm:flex-row sm:items-center"><label className="text-sm">Transporte<select value={providerChoice[order._id] || order.trackingProvider || ''} onChange={e => setProviderChoice(current => ({ ...current, [order._id]: e.target.value as 'oca' | 'andreani' }))} className="ml-2 min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-montesco-black dark:border-white/20"><option value="">Elegí transporte</option><option value="oca">OCA</option><option value="andreani">Andreani</option></select></label>{order.deliveryConfirmation === 'issue_reported' ? <button disabled={busyId === order._id} onClick={() => void retryDelivery(order)} className="min-h-11 rounded-xl bg-orange-700 px-4 text-sm font-semibold text-white disabled:opacity-50">Reprogramar entrega</button> : order.trackingStage < 4 && <button disabled={busyId === order._id} onClick={() => void advance(order)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-montesco-brown-dark px-4 text-sm font-semibold text-white disabled:opacity-50">{busyId === order._id ? <Loader2 size={16} className="animate-spin"/> : <PackageCheck size={16}/>} Aceptar y avanzar etapa</button>}{order.isTestOrder && <button onClick={() => void removeTestOrder(order)} className="min-h-11 rounded-xl border border-red-300 px-4 text-sm text-red-700">Eliminar pedido de prueba</button>}{order.trackingProvider && <button onClick={() => setChatOrder(chatOrder === order._id ? '' : order._id)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 text-sm dark:border-white/20"><MessageCircle size={16}/> Chat {order.trackingProvider === 'oca' ? 'OCA' : 'Andreani'}</button>}</div>
      {chatOrder === order._id && order.trackingProvider && <section className="mt-5 rounded-2xl border border-gray-200 p-4 dark:border-white/10"><h3 className="mb-3 font-bold">{order.trackingProvider === 'oca' ? '🟠 OCA' : '🔵 Andreani'} · conversación del envío</h3><div className="mb-3 max-h-56 space-y-2 overflow-y-auto rounded-xl bg-gray-50 p-3 dark:bg-black/20">{messages.length ? messages.map(message => <p key={message._id} className={`max-w-[90%] rounded-xl p-3 text-sm ${message.sender === 'admin' ? 'ml-auto bg-montesco-brown-dark text-white' : 'bg-white dark:bg-white/10'}`}><span className="mb-1 block text-[10px] font-bold uppercase opacity-70">{message.sender === 'admin' ? 'Montesco' : 'Distribuidor'} · {new Date(message.createdAt).toLocaleString('es-AR')}</span>{message.text}</p>) : <p className="text-sm text-gray-500">Todavía no hay mensajes para este pedido.</p>}</div><form onSubmit={e => void sendMessage(e)} className="flex flex-col gap-2 sm:flex-row"><select value={chatSender} onChange={e => setChatSender(e.target.value as 'admin' | 'distributor')} className="min-h-11 rounded-xl border border-gray-300 bg-transparent px-3 text-sm dark:border-white/20"><option value="admin">Mensaje de Montesco</option><option value="distributor">Respuesta recibida</option></select><input value={chatText} onChange={e => setChatText(e.target.value)} maxLength={2000} placeholder="Escribí o registrá un mensaje…" className="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-300 bg-transparent px-3 text-sm dark:border-white/20"/><button className="min-h-11 rounded-xl bg-montesco-brown-dark px-4 text-sm font-semibold text-white">Guardar mensaje</button></form></section>}</article>)}</div>}</>}</main>;
}
