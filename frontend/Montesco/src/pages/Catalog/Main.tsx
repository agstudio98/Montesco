/**
 * @fileoverview Componente Principal del Catálogo (CatalogMain).
 * Gestiona la carga de productos, filtrado reactivo, paginación y flujos de compra.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, X, Plus, CheckCircle, Search, Truck, Star, Heart, BadgeCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import type { Product } from '../../data/products';
import { getFallbackProducts } from '../../data/products';
import ProductUploadModal, { type UserProduct } from './ProductUploadModal';

/**
 * Componente funcional CatalogMain.
 * Implementa fetch resiliente con fallback local ante fallos del servidor.
 * @returns {JSX.Element}
 */
export const CatalogMain: React.FC = () => {
  const { user, addToCart, setShowAuthModal } = useAuth();
  const { t, i18n } = useTranslation();
  
  // Estados de datos y UI
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [communityProducts, setCommunityProducts] = useState<UserProduct[]>(() => { try { return JSON.parse(localStorage.getItem('montesco-user-products') || '[]'); } catch { return []; } });
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estados de Filtros y Paginación
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('relevance');
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 8;

  // Estados de Modales
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const catalogProducts: Product[] = [...allProducts, ...communityProducts];
  const publishCommunityProduct = (item: UserProduct) => { try { const next = [item, ...communityProducts]; localStorage.setItem('montesco-user-products', JSON.stringify(next)); setCommunityProducts(next); return true; } catch { return false; } };

  /**
   * Efecto para cargar productos desde la API o Fallback.
   */
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/products`, {
          headers: { 'Accept-Language': i18n.language }
        });
        
        if (response.ok && response.headers.get("content-type")?.includes("application/json")) {
          const data = await response.json();
          // Estructura de respuesta del backend refactorizado: { status, results, data }
          const products = Array.isArray(data) ? data : data.data;
          setAllProducts(products);
          setFilteredProducts(products);
        } else {
          throw new Error('Fallback required');
        }
      } catch (err: any) {
        console.warn('Backend inalcanzable, usando fallback local.');
        const fallbackData = getFallbackProducts(i18n.language);
        setAllProducts(fallbackData);
        setFilteredProducts(fallbackData);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [i18n.language]);

  /**
   * Efecto de Filtrado: Se ejecuta cuando cambian los criterios de búsqueda o categoría.
   */
  useEffect(() => {
    let result = catalogProducts;
    
    if (searchTerm) {
      result = result.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.tags || []).some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (categoryFilter !== 'All') {
      result = result.filter(p => p.category === categoryFilter);
    }

    setFilteredProducts(result);
    setCurrentPage(1); // Reiniciar paginación al filtrar
  }, [searchTerm, categoryFilter, allProducts, communityProducts]);

  // Lógica de Paginación Computada
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortOrder === 'price-asc') return a.price - b.price;
    if (sortOrder === 'price-desc') return b.price - a.price;
    return 0;
  });
  const currentProducts = sortedProducts.slice(indexOfFirstProduct, indexOfLastProduct);
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const formatPrice = (price: number) => new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'es-AR', {
    style: 'currency', currency: 'ARS', maximumFractionDigits: 0,
  }).format(price);

  /**
   * Maneja el clic en un producto para ver detalles.
   * Requiere autenticación.
   */
  const handleProductClick = (product: Product) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setSelectedProduct(product);
  };

  /**
   * Valida los requisitos de compra (dirección y pago) antes de confirmar.
   */
  const handleConfirmPurchase = () => {
    const hasPayment = user?.paymentMethods && user.paymentMethods.length > 0;
    const hasAddress = user?.address && user.address.trim().length > 10;

    if (!hasPayment || !hasAddress) {
      setShowCheckout(true);
    } else {
      setPurchaseSuccess(true);
      setSelectedProduct(null);
    }
  };

  useEffect(() => {
    if (!selectedProduct) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedProduct(null); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', handleKeyDown); };
  }, [selectedProduct]);

  if (loading) return <div className="py-24 text-center font-anton uppercase animate-pulse text-montesco-black dark:text-montesco-white">Cargando catálogo...</div>;

  return (
    <div className="py-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-montesco-brown-dark dark:text-montesco-brown-light">Montesco · tienda oficial</p>
          <h2 className="text-3xl font-anton uppercase text-montesco-black dark:text-montesco-white">Encontrá lo que buscás</h2>
        </div>
        <p className="text-sm text-gray-500">{filteredProducts.length} publicaciones</p>
      </div>
      {/* Barra de Filtros Reactiva */}
      <div className="mb-8 flex flex-col items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/5 md:flex-row">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder={t('CATALOG.SEARCH')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-12 pr-4 text-montesco-black transition-all focus:outline-none focus:ring-2 focus:ring-montesco-brown-dark dark:border-white/10 dark:bg-black/20 dark:text-montesco-white"
          />
        </div>
        <div className="flex w-full gap-3 md:w-auto">
          <select 
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="flex-1 cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-3 text-montesco-black outline-none dark:border-white/10 dark:bg-montesco-black dark:text-montesco-white md:min-w-44"
          >
            <option value="All" className="bg-white dark:bg-montesco-black">Todas las categorías</option>
            {[...new Set(catalogProducts.map((product) => product.category))].map((category) => <option key={category} value={category} className="bg-white dark:bg-montesco-black">{category}</option>)}
          </select>
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} aria-label="Ordenar publicaciones" className="flex-1 cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-3 text-montesco-black outline-none dark:border-white/10 dark:bg-montesco-black dark:text-montesco-white md:min-w-48">
            <option value="relevance">Orden: relevancia</option>
            <option value="price-asc">Menor precio</option>
            <option value="price-desc">Mayor precio</option>
          </select>
        </div>
      </div>

      {/* Grilla de Productos con animaciones de entrada */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {currentProducts.length > 0 ? currentProducts.map((product) => (
          <motion.div 
            key={product._id}
            onClick={() => handleProductClick(product)}
            whileHover={{ y: -8 }}
            className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg dark:border-white/10 dark:bg-montesco-glass-dark"
          >
            <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-white p-5 dark:bg-white/5">
              <img 
                src={product.image || `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(product.name)}&backgroundColor=transparent&shapeColor=5D4037`}
                alt={product.name} 
                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold text-green-800">{product.condition || 'Nuevo'}</span>
              {product.isUserSubmitted && <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase text-montesco-black">Comunidad</span>}
              <button aria-label={`Agregar ${product.name} a favoritos`} onClick={(e) => e.stopPropagation()} className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-gray-500 shadow-sm hover:text-red-500"><Heart size={17} /></button>
              <button 
                onClick={(e) => { e.stopPropagation(); if(!user) setShowAuthModal(true); else addToCart(product); }}
                aria-label={`Agregar ${product.name} al carrito`}
                className="absolute bottom-3 right-3 rounded-full bg-montesco-brown-dark p-3 text-white shadow-md transition-transform hover:scale-105"
              >
                <ShoppingBag size={18} />
              </button>
            </div>
            <div className="border-t border-gray-100 p-4 dark:border-white/10">
              <p className="mb-1 text-xs text-gray-500">{product.brand || product.category}</p>
              <h3 className="line-clamp-2 min-h-10 text-sm leading-5 text-gray-800 dark:text-gray-100">{product.name}</h3>
              {product.tags?.length ? <div className="mt-2 flex flex-wrap gap-1">{product.tags.map(tag => <span key={tag} className="rounded-full bg-montesco-brown-dark/10 px-2 py-1 text-[10px]">#{tag}</span>)}</div> : null}
              <p className="mt-2 text-2xl font-medium tracking-tight text-montesco-black dark:text-montesco-white">{formatPrice(product.price)}</p>
              {product.installments && product.installments > 1 && <p className="mt-1 text-sm text-green-700 dark:text-green-400">{product.installments} cuotas de {formatPrice(product.price / product.installments)}</p>}
              <p className="mt-2 flex items-center gap-1 text-sm font-medium text-green-700 dark:text-green-400"><Truck size={15} /> {product.freeShipping ? 'Envío gratis' : 'Consultar envío'}</p>
              <div className="mt-2 flex min-h-5 items-center gap-1 text-xs text-gray-500">
                {product.rating != null && <><Star size={14} className="fill-amber-400 text-amber-400" /> {product.rating.toFixed(1)} <span>({product.reviewCount ?? 0})</span></>}
                {product.countInStock != null && <span className="ml-auto">{product.countInStock > 0 ? `Stock: ${product.countInStock}` : 'Sin stock'}</span>}
                {product.brand && <BadgeCheck size={14} className="ml-auto text-blue-600" />}
              </div>
            </div>
          </motion.div>
        )) : (
          <div className="col-span-full text-center py-24 font-rem text-gray-500">No se encontraron productos.</div>
        )}
      </div>

      {/* Navegación de Páginas */}
      {totalPages > 1 && (
        <div className="mt-20 flex justify-center items-center gap-3">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button 
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`w-12 h-12 rounded-full font-anton transition-all ${currentPage === page ? 'bg-montesco-brown-dark text-white shadow-xl scale-110' : 'glass dark:glass-dark hover:bg-montesco-brown-light/20 text-montesco-black dark:text-montesco-white'}`}
            >
              {page}
            </button>
          ))}
        </div>
      )}

      <ProductUploadModal onPublish={publishCommunityProduct} />

      {/* Modal de Detalle de Producto */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-[160] flex items-start justify-center overflow-y-auto overscroll-contain p-3 sm:items-center sm:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedProduct(null)} className="fixed inset-0 bg-black/60 backdrop-blur-md" />
            <motion.div role="dialog" aria-modal="true" aria-labelledby="montesco-product-title" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }} className="relative my-0 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-2xl sm:my-6 sm:max-h-[calc(100dvh-3rem)] sm:rounded-3xl md:flex-row dark:bg-montesco-black">
              <button autoFocus onClick={() => setSelectedProduct(null)} aria-label="Cerrar detalle del producto" className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-montesco-black shadow-sm hover:bg-gray-100 sm:right-5 sm:top-5 dark:bg-montesco-black/90 dark:text-montesco-white dark:hover:bg-white/10"><X size={22} /></button>
              <div className="flex h-56 w-full shrink-0 items-center justify-center bg-gray-50 p-5 sm:h-72 md:h-auto md:min-h-[420px] md:w-1/2 md:p-10 dark:bg-white/5">
                <img 
                  src={selectedProduct.image || `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(selectedProduct.name)}&backgroundColor=transparent&shapeColor=5D4037`}
                  className="h-full w-full object-contain"
                  alt={selectedProduct.name} 
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-8 md:p-10">
                <h2 id="montesco-product-title" className="mb-4 pr-10 text-3xl font-anton uppercase tracking-tighter text-montesco-black sm:text-4xl dark:text-montesco-white">{selectedProduct.name}</h2>
                <p className="mb-2 text-2xl font-anton text-montesco-brown-dark sm:text-3xl dark:text-montesco-brown-light">{formatPrice(selectedProduct.price)}</p>
                <p className="mb-5 flex items-center gap-2 text-sm text-green-700 dark:text-green-400"><Truck size={17} /> {selectedProduct.freeShipping ? 'Envío gratis' : 'Consultá opciones de envío'}{selectedProduct.installments ? ` · ${selectedProduct.installments} cuotas` : ''}</p>
                <p className="mb-7 break-words font-rem text-base leading-relaxed text-gray-500 sm:text-lg">{selectedProduct.description}</p>
                {selectedProduct.tags?.length ? <div className="mb-6 flex flex-wrap gap-2">{selectedProduct.tags.map(tag => <span key={tag} className="rounded-full bg-montesco-brown-dark/10 px-3 py-1 text-xs">#{tag}</span>)}</div> : null}
                <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row">
                  <button onClick={handleConfirmPurchase} className="min-h-14 flex-1 rounded-2xl bg-montesco-brown-dark py-4 text-lg font-anton text-white transition-all hover:shadow-2xl sm:text-xl">Confirmar Compra</button>
                  <button aria-label="Agregar al carrito" onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }} className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-montesco-brown-dark px-5 py-3 text-montesco-brown-dark transition-all hover:bg-montesco-brown-dark hover:text-white"><Plus size={24} /></button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de Validación de Checkout */}
      <AnimatePresence>
        {showCheckout && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCheckout(false)} className="absolute inset-0 bg-black/60 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-white dark:bg-montesco-black p-12 rounded-[50px] max-w-lg w-full shadow-2xl border border-white/10 text-center">
              <h3 className="text-4xl font-anton mb-8 text-montesco-black dark:text-montesco-white uppercase">Checkout Incompleto</h3>
              <div className="space-y-4 mb-10 text-left">
                {(!user?.paymentMethods || user.paymentMethods.length === 0) && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-500 font-rem">
                    <X size={20} /> Falta método de pago
                  </div>
                )}
                {(!user?.address || user.address.trim().length <= 10) && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-500 font-rem">
                    <X size={20} /> Falta dirección de envío
                  </div>
                )}
              </div>
              <button onClick={() => setShowCheckout(false)} className="w-full py-5 bg-montesco-brown-dark text-white rounded-2xl font-anton text-xl uppercase tracking-widest">Cerrar</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Feedback de Éxito */}
      <AnimatePresence>
        {purchaseSuccess && (
          <div className="fixed inset-0 z-[180] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPurchaseSuccess(false)} className="absolute inset-0 bg-black/60 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="relative bg-white dark:bg-montesco-black p-12 rounded-[50px] max-w-md w-full text-center shadow-2xl">
              <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-8 text-white"><CheckCircle size={48} /></div>
              <h3 className="text-4xl font-anton mb-4 text-montesco-black dark:text-montesco-white uppercase tracking-tighter">¡Pago Exitoso!</h3>
              <button onClick={() => setPurchaseSuccess(false)} className="w-full py-5 bg-montesco-black dark:bg-white text-white dark:text-montesco-black rounded-2xl font-anton text-xl uppercase tracking-widest">Entendido</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
