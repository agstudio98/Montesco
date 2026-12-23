/**
 * @fileoverview Modal lateral del Carrito de Compras.
 * Permite visualizar productos seleccionados, eliminar items y proceder al pago.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingBag, Trash2, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * @interface CartModalProps
 * @property {boolean} isOpen - Controla la visibilidad del modal.
 * @property {function} onClose - Cierra el modal.
 */
interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Componente CartModal.
 * Utiliza Framer Motion para animaciones de entrada lateral.
 * @param {CartModalProps} props
 * @returns {JSX.Element}
 */
export const CartModal: React.FC<CartModalProps> = ({ isOpen, onClose }) => {
  const { cart, removeFromCart, user, setShowAuthModal } = useAuth();
  const [checkoutLoading, setCheckoutLoading] = React.useState(false);
  const [checkoutError, setCheckoutError] = React.useState('');
  
  /**
   * Calcula el subtotal acumulado del carrito.
   */
  const total = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const startCheckout = async () => {
    if (!user) { onClose(); setShowAuthModal(true); return; }
    setCheckoutLoading(true); setCheckoutError('');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/preference`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ items: cart.map(item => ({ productId: item._id, quantity: item.quantity })) }),
      });
      const result = await response.json();
      if (!response.ok || !result.data?.checkoutUrl) throw new Error(result.message || 'No se pudo conectar con Mercado Pago.');
      window.location.assign(result.data.checkoutUrl);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'No se pudo iniciar el pago.');
    } finally { setCheckoutLoading(false); }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex justify-end">
          {/* Overlay con desenfoque */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          ></motion.div>
          
          {/* Contenedor del Carrito */}
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col bg-white shadow-2xl dark:bg-montesco-black sm:max-w-md"
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between border-b border-gray-100 p-4 sm:p-6 dark:border-white/10">
              <h2 className="flex items-center gap-3 text-2xl font-anton uppercase tracking-tighter text-montesco-black dark:text-montesco-white sm:text-3xl">
                <ShoppingBag size={24} /> Mi Carrito
              </h2>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-montesco-black dark:text-montesco-white">
                <X size={24} />
              </button>
            </div>

            {/* Lista de Items */}
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 font-rem">
                  <ShoppingBag size={64} className="mb-4 opacity-20" />
                  <p>Tu carrito está vacío.</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item._id} className="flex gap-4 group">
                    <img src={item.image} className="w-20 h-24 object-cover rounded-2xl" alt={item.name} />
                    <div className="flex-1">
                      <h4 className="font-anton text-lg text-montesco-black dark:text-montesco-white uppercase">{item.name}</h4>
                      <p className="text-gray-500 font-rem">{item.quantity} x ${item.price}</p>
                      <button 
                        onClick={() => removeFromCart(item._id)}
                        className="mt-2 flex min-h-9 items-center gap-1 text-xs text-red-500 transition-opacity sm:opacity-70 sm:group-hover:opacity-100"
                      >
                        <Trash2 size={14} /> Eliminar
                      </button>
                    </div>
                    <div className="font-anton text-lg text-montesco-black dark:text-montesco-white">
                      ${item.price * item.quantity}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer / Total y Checkout */}
            {cart.length > 0 && (
              <div className="border-t border-gray-100 bg-gray-50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 dark:border-white/10 dark:bg-white/5">
                <div className="mb-5 flex items-center justify-between sm:mb-7">
                  <span className="font-rem text-gray-500 uppercase tracking-widest text-sm">Total Estimado</span>
                  <span className="font-anton text-3xl text-montesco-black dark:text-montesco-white">${total}</span>
                </div>
                <button 
                  onClick={startCheckout}
                  disabled={checkoutLoading}
                  className="w-full py-5 bg-montesco-brown-dark text-white rounded-2xl font-anton text-xl hover:shadow-xl transition-all flex items-center justify-center gap-3 disabled:cursor-wait disabled:opacity-60"
                >
                  {checkoutLoading ? 'Conectando con Mercado Pago…' : 'Pagar con Mercado Pago'} <ChevronRight size={20} />
                </button>
                {checkoutError && <p role="alert" className="mt-3 rounded-xl bg-red-100 p-3 text-sm text-red-700">{checkoutError}</p>}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
