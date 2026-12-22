import { useEffect, useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';

type Listing = { id: string; title: string; price: number; image: string; url: string; source: string };
const storageKey = 'montesco-community-listings';

export default function MarketplaceSection() {
  const [market, setMarket] = useState<Listing[]>([]);
  const [listings, setListings] = useState<Listing[]>(() => { try { return JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch { return []; } });
  const [title, setTitle] = useState(''); const [price, setPrice] = useState(''); const [image, setImage] = useState(''); const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    fetch('https://api.mercadolibre.com/sites/MLA/search?q=muebles+decoracion&limit=8')
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => active && setMarket((data.results || []).map((p: any) => ({ id: `ml-${p.id}`, title: p.title, price: p.price, image: p.thumbnail, url: p.permalink, source: 'Mercado Libre' }))))
      .catch(() => active && setError('No se pudieron cargar publicaciones de Mercado Libre.'));
    return () => { active = false; };
  }, []);
  const publish = (event: React.FormEvent) => {
    event.preventDefault(); if (!title.trim() || Number(price) <= 0) return;
    const next = [{ id: `local-${Date.now()}`, title: title.trim(), price: Number(price), image: image.trim() || 'https://placehold.co/600x600?text=Montesco', url: '', source: 'Comunidad Montesco' }, ...listings];
    setListings(next); localStorage.setItem(storageKey, JSON.stringify(next)); setTitle(''); setPrice(''); setImage('');
  };
  const card = (p: Listing) => <article key={p.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-montesco-glass-dark">
    <img src={p.image} alt="" className="h-48 w-full object-cover" /><div className="p-4"><p className="text-xs uppercase tracking-wider text-gray-500">{p.source}</p><h3 className="mt-2 line-clamp-2 min-h-10 text-sm">{p.title}</h3><p className="mt-3 text-xl font-medium">{new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(p.price)}</p>{p.url && <a href={p.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm underline">Ver publicación <ExternalLink size={14} /></a>}</div>
  </article>;
  return <section className="mt-16 border-t border-gray-200 pt-10 dark:border-white/10">
    <div className="mb-7 flex items-center gap-3"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="1.7"><path d="M3 10h18M5 10v10h14V10M3 10l2-6h14l2 6M9 20v-6h6v6" /></svg><div><p className="text-xs font-bold uppercase tracking-[.2em] text-montesco-brown-dark dark:text-montesco-brown-light">Más opciones</p><h2 className="text-3xl font-anton uppercase">Mercado Libre y comunidad</h2></div></div>
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]"><div><h3 className="mb-4 text-sm font-bold uppercase tracking-widest">Muebles y decoración</h3>{error && <p className="mb-3 text-sm text-amber-700">{error}</p>}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{market.map(card)}</div>
    <h3 className="mb-4 mt-9 text-sm font-bold uppercase tracking-widest">Publicaciones de la comunidad</h3><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{listings.length ? listings.map(card) : <p className="text-sm text-gray-500">Todavía no hay productos publicados.</p>}</div></div>
    <form onSubmit={publish} className="h-fit rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-montesco-glass-dark"><h3 className="mb-5 flex items-center gap-2 font-anton uppercase"><Plus size={18} /> Subir producto</h3><label className="mb-3 block text-xs font-semibold">Nombre<input required value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-transparent p-3 text-sm dark:border-white/10" /></label><label className="mb-3 block text-xs font-semibold">Precio (ARS)<input required type="number" min="1" value={price} onChange={e => setPrice(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-transparent p-3 text-sm dark:border-white/10" /></label><label className="mb-4 block text-xs font-semibold">URL de imagen (opcional)<input value={image} onChange={e => setImage(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-transparent p-3 text-sm dark:border-white/10" /></label><button className="w-full rounded-xl bg-montesco-brown-dark px-4 py-3 text-xs font-bold uppercase tracking-widest text-white">Publicar</button><p className="mt-3 text-[11px] text-gray-500">Se guarda en este navegador.</p></form></div>
  </section>;
}
