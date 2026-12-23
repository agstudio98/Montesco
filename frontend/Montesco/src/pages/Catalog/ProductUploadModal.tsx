import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ImagePlus, Plus, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export type UserProduct = { _id: string; name: string; price: number; category: string; image: string; description: string; tags: string[]; condition: 'Nuevo'; isUserSubmitted: true };
const maxImageBytes = 5 * 1024 * 1024;
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

export default function ProductUploadModal() {
  const { user, setShowAuthModal } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [open, setOpen] = useState(false); const [name, setName] = useState(''); const [price, setPrice] = useState(''); const [description, setDescription] = useState(''); const [tags, setTags] = useState(''); const [photo, setPhoto] = useState<File | null>(null); const [preview, setPreview] = useState(''); const [error, setError] = useState(''); const inputRef = useRef<HTMLInputElement>(null);
  const close = () => { setOpen(false); setError(''); };
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); setError(''); } };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', handleKeyDown); };
  }, [open]);
  const choosePhoto = (file?: File) => { if (!file) return; if (!imageTypes.includes(file.type)) { setPhoto(null); setPreview(''); if (inputRef.current) inputRef.current.value = ''; setError('La foto debe ser JPG, PNG o WEBP.'); return; } if (file.size > maxImageBytes) { setPhoto(null); setPreview(''); if (inputRef.current) inputRef.current.value = ''; setError('La foto no puede superar los 5 MB.'); return; } setError(''); setPhoto(file); setPreview(URL.createObjectURL(file)); };
  const publish = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); const cleanName = name.trim();
    if (cleanName.length < 3 || cleanName.length > 60 || !/^[\p{L}\p{N}][\p{L}\p{N} '\u2019-]*$/u.test(cleanName)) { setError('Usá un nombre de 3 a 60 caracteres, con letras, números, espacios, guiones o apóstrofes.'); return; }
    const cleanDescription = description.trim(); if (cleanDescription.length < 5 || cleanDescription.length > 50) { setError('La descripción debe tener entre 5 y 50 caracteres.'); return; }
    const cleanTags = [...new Set(tags.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean))];
    if (cleanTags.length < 1 || cleanTags.length > 5 || cleanTags.some(tag => tag.length < 2 || tag.length > 20 || !/^[\p{L}\p{N} -]+$/u.test(tag))) { setError('Ingresá entre 1 y 5 tags, de 2 a 20 caracteres cada uno.'); return; }
    const numericPrice = Number(price); if (!Number.isFinite(numericPrice) || numericPrice <= 0 || numericPrice > 100_000_000) { setError('Ingresá un precio válido entre $1 y $100.000.000.'); return; }
    if (!photo || !imageTypes.includes(photo.type) || photo.size > maxImageBytes) { setError('Tenés que subir una foto JPG, PNG o WEBP de hasta 5 MB.'); return; }
    try {
      const bitmap = await createImageBitmap(photo); const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext('2d'); if (!context) throw new Error('canvas unavailable');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      if (!user) { setShowAuthModal(true); return; }
      const response = await fetch(`${import.meta.env.VITE_API_URL}/products/submissions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` }, body: JSON.stringify({ name: cleanName.replace(/\s+/g, ' '), price: numericPrice, category: 'Comunidad', image: canvas.toDataURL('image/webp', 0.82), description: cleanDescription, tags: cleanTags }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'No se pudo enviar la publicación.');
      setName(''); setPrice(''); setDescription(''); setTags(''); setPhoto(null); setPreview(''); if (inputRef.current) inputRef.current.value = ''; setSubmitted(true); close();
    } catch (error) { setError(error instanceof Error ? error.message : 'No se pudo procesar la foto. Probá con otra imagen.'); }
  };
  return <><button onClick={() => { if (!user) setShowAuthModal(true); else setOpen(true); }} aria-label="¿Quieres subir tu producto?" title="Subir producto" className="fixed bottom-5 left-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl rounded-bl-md border border-montesco-brown-dark/10 bg-white px-4 py-3 text-left text-sm font-semibold text-montesco-brown-dark shadow-xl transition-all hover:-translate-y-1 hover:shadow-2xl sm:bottom-7 sm:left-7 sm:px-5 sm:py-4 dark:bg-montesco-black dark:text-montesco-brown-light"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-montesco-brown-dark text-white"><Plus size={18} /></span><span>¿Quieres subir tu producto?</span></button>
    {submitted && <div role="status" className="fixed right-4 top-20 z-[210] max-w-sm rounded-2xl bg-green-700 p-5 text-white shadow-xl">Tu producto fue enviado y quedó pendiente de revisión.</div>}
    <AnimatePresence>{open && <motion.div className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/60 px-3 py-4 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}><motion.form role="dialog" aria-modal="true" aria-labelledby="montesco-upload-title" onSubmit={publish} onClick={e => e.stopPropagation()} initial={{ opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} className="relative my-0 max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 text-montesco-black shadow-2xl sm:my-6 sm:rounded-3xl sm:p-7 dark:bg-montesco-black dark:text-montesco-white"><button autoFocus type="button" onClick={close} aria-label="Cerrar" className="absolute right-3 top-3 rounded-full p-2 hover:bg-gray-100 sm:right-5 sm:top-5 dark:hover:bg-white/10"><X size={20} /></button><p className="text-xs font-bold uppercase tracking-[.25em] opacity-50">Catálogo Montesco</p><h2 id="montesco-upload-title" className="mb-5 mt-2 pr-10 text-2xl font-anton uppercase sm:mb-6 sm:text-3xl">Publicar producto</h2>
      <label className="mb-4 block text-sm font-medium">Nombre <span className="text-red-600">*</span><input required minLength={3} maxLength={60} value={name} onChange={e => setName(e.target.value)} autoComplete="off" className="mt-1 min-h-12 w-full rounded-xl border border-gray-200 bg-transparent p-3 text-base dark:border-white/10" placeholder="Ej.: Mesa auxiliar de roble" /></label>
      <label className="mb-4 block text-sm font-medium">Descripción <span className="text-red-600">*</span><textarea required minLength={5} maxLength={50} rows={2} value={description} onChange={e => setDescription(e.target.value)} className="mt-1 w-full resize-none rounded-xl border border-gray-200 bg-transparent p-3 text-base dark:border-white/10" placeholder="Hasta 50 caracteres" /><span className="text-xs opacity-50">{description.length}/50</span></label>
      <label className="mb-4 block text-sm font-medium">Tags <span className="text-red-600">*</span><input required value={tags} onChange={e => setTags(e.target.value)} className="mt-1 min-h-12 w-full rounded-xl border border-gray-200 bg-transparent p-3 text-base dark:border-white/10" placeholder="madera, living" /><span className="text-xs opacity-50">Separalos con coma (máximo 5)</span></label>
      <label className="mb-4 block text-sm font-medium">Precio en ARS <span className="text-red-600">*</span><input required type="number" min="1" max="100000000" step="1" value={price} onChange={e => setPrice(e.target.value)} className="mt-1 min-h-12 w-full rounded-xl border border-gray-200 bg-transparent p-3 text-base dark:border-white/10" /></label>
      <div className="mb-5"><span className="mb-2 block text-sm font-medium">Foto del producto <span className="text-red-600">*</span></span><input ref={inputRef} required type="file" accept="image/jpeg,image/png,image/webp" onChange={e => choosePhoto(e.target.files?.[0])} className="sr-only" /><button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 p-3 text-center text-sm hover:bg-gray-50 dark:border-white/20 dark:hover:bg-white/5"><ImagePlus size={18} className="shrink-0" /><span className="break-all">{photo ? photo.name : 'Elegir foto JPG, PNG o WEBP (máx. 5 MB)'}</span></button>{preview && <img src={preview} alt="Vista previa del producto" className="mt-3 h-32 w-full rounded-xl object-cover sm:h-40" />}</div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<button className="w-full rounded-xl bg-montesco-brown-dark p-4 text-xs font-bold uppercase tracking-widest text-white">Publicar producto</button><p className="mt-3 text-center text-xs opacity-50">La publicación se conserva en este navegador.</p>
      </motion.form></motion.div>}</AnimatePresence></>;
}
