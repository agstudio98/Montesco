import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';

type AdminSession = { name: string; token: string };
type Submission = { _id: string; name: string; image: string; description: string; price: number; category: string; tags: string[]; user?: { name: string; email: string } };

export default function Moderation() {
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [items, setItems] = useState<Submission[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (token: string) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/products/moderation`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await response.json();
    if (!response.ok) throw new Error(body.message || 'No se pudo cargar la revisión.');
    setItems(body.data);
  }, []);

  const signIn = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/users/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const body = await response.json();
      if (!response.ok || !body.data?.isAdmin || !body.data?.token) throw new Error(body.message || 'No se pudo validar el acceso administrador.');
      const session = { name: body.data.name, token: body.data.token };
      setAdmin(session); setPassword(''); await load(session.token);
    } catch (e) { setError(e instanceof Error ? e.message : 'Error al iniciar sesión.'); }
    finally { setLoading(false); }
  };

  const review = async (item: Submission, decision: 'approve' | 'reject') => {
    if (!admin) return;
    const response = await fetch(`${import.meta.env.VITE_API_URL}/products/moderation/${item._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` }, body: JSON.stringify({ decision }) });
    const body = await response.json();
    if (!response.ok) { setError(body.message || 'No se pudo guardar la revisión.'); return; }
    setItems(current => current.filter(row => row._id !== item._id));
  };

  if (!admin) return <main className="mx-auto flex min-h-[70vh] max-w-lg items-center px-5 py-16 text-montesco-black dark:text-montesco-white"><section className="w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-xl dark:border-white/10 dark:bg-white/5"><p className="text-xs font-bold uppercase tracking-[.2em] text-montesco-brown-dark">Montesco · acceso interno</p><h1 className="mb-6 mt-2 text-3xl font-anton uppercase">Modo administrador</h1><form onSubmit={signIn} className="space-y-4"><label className="block text-sm font-semibold">Usuario<input autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} className="mt-2 w-full rounded-xl border border-gray-300 bg-transparent p-3 text-base dark:border-white/20" /></label><label className="block text-sm font-semibold">Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-gray-300 bg-transparent p-3 text-base dark:border-white/20" /></label>{error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-700">{error}</p>}<button disabled={loading} className="w-full rounded-xl bg-montesco-brown-dark p-4 font-bold text-white disabled:opacity-60">{loading ? 'Ingresando…' : 'Ingresar a revisión'}</button></form></section></main>;

  return <main className="mx-auto max-w-6xl px-5 py-16 text-montesco-black dark:text-montesco-white"><header className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm text-gray-500">Sesión de {admin.name}</p><h1 className="text-4xl font-anton uppercase">Revisión de productos</h1><p className="mt-2 text-gray-500">Las publicaciones aparecen en el catálogo después de su aprobación.</p></div><button onClick={() => { setAdmin(null); setItems([]); setUsername(''); }} className="rounded-xl border border-gray-300 px-4 py-3 dark:border-white/20">Cerrar sesión de administrador</button></header>{error && <p role="alert" className="mb-4 rounded-xl bg-red-100 p-4 text-red-700">{error}</p>}{items.length === 0 ? <p className="rounded-2xl border border-gray-200 p-8 dark:border-white/10">No hay publicaciones pendientes.</p> : <div className="grid gap-5 md:grid-cols-2">{items.map(item => <article key={item._id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-white/5"><img src={item.image} alt={item.name} className="h-56 w-full object-cover"/><div className="p-5"><h2 className="text-xl font-semibold">{item.name}</h2><p className="my-2 text-sm text-gray-500">{item.user?.name} · {item.user?.email}</p><p>{item.description}</p><p className="my-3 font-bold">${item.price.toLocaleString('es-AR')} ARS</p><div className="flex gap-3"><button onClick={() => review(item, 'approve')} className="rounded-xl bg-green-700 px-5 py-3 font-semibold text-white">Aprobar y publicar</button><button onClick={() => review(item, 'reject')} className="rounded-xl border border-red-500 px-5 py-3 text-red-600">Rechazar</button></div></div></article>)}</div>}</main>;
}
