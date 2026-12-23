import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

type Submission = { _id: string; name: string; image: string; description: string; price: number; category: string; tags: string[]; user?: { name: string; email: string } };
export default function Moderation() {
  const { user, setShowAuthModal } = useAuth();
  const [items, setItems] = useState<Submission[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!user?.isAdmin) return;
    const response = await fetch(`${import.meta.env.VITE_API_URL}/products/moderation`, { headers: { Authorization: `Bearer ${user.token}` } });
    const body = await response.json();
    if (!response.ok) throw new Error(body.message || 'No se pudo cargar la revisión.');
    setItems(body.data);
  }, [user]);
  useEffect(() => { if (!user) setShowAuthModal(true); else if (user.isAdmin) load().catch(e => setError(e.message)); }, [user, setShowAuthModal, load]);
  const review = async (item: Submission, decision: 'approve' | 'reject') => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/products/moderation/${item._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user?.token}` }, body: JSON.stringify({ decision }) });
    const body = await response.json(); if (!response.ok) { setError(body.message || 'No se pudo guardar la revisión.'); return; }
    setItems(current => current.filter(row => row._id !== item._id));
  };
  if (!user?.isAdmin) return <main className="mx-auto max-w-4xl px-5 py-24 text-center"><h1 className="text-3xl font-anton">Acceso restringido</h1><p className="mt-3">Esta sección es solo para moderación.</p></main>;
  return <main className="mx-auto max-w-6xl px-5 py-16 text-montesco-black dark:text-montesco-white"><h1 className="text-4xl font-anton uppercase">Revisión de productos</h1><p className="mb-8 mt-2 text-gray-500">Las publicaciones aparecen en el catálogo después de su aprobación.</p>{error && <p role="alert" className="mb-4 rounded-xl bg-red-100 p-4 text-red-700">{error}</p>}{items.length === 0 ? <p className="rounded-2xl border border-gray-200 p-8 dark:border-white/10">No hay publicaciones pendientes.</p> : <div className="grid gap-5 md:grid-cols-2">{items.map(item => <article key={item._id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-white/5"><img src={item.image} alt={item.name} className="h-56 w-full object-cover"/><div className="p-5"><h2 className="text-xl font-semibold">{item.name}</h2><p className="my-2 text-sm text-gray-500">{item.user?.name} · {item.user?.email}</p><p>{item.description}</p><p className="my-3 font-bold">${item.price.toLocaleString('es-AR')} ARS</p><div className="flex gap-3"><button onClick={() => review(item, 'approve')} className="rounded-xl bg-green-700 px-5 py-3 font-semibold text-white">Aprobar y publicar</button><button onClick={() => review(item, 'reject')} className="rounded-xl border border-red-500 px-5 py-3 text-red-600">Rechazar</button></div></div></article>)}</div>}</main>;
}
