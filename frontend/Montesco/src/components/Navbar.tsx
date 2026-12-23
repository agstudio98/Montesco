/**
 * @fileoverview Componente de Barra de Navegación (Navbar).
 * Incluye navegación principal, controles de idioma, tema, carrito y acceso de usuario.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingBag, Sun, Moon, Globe, Menu, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { GestorUser } from './User/GestorUser';
import { CartModal } from './Cart/CartModal';

/**
 * Componente Navbar reactivo.
 * Soporta modo móvil con menú hamburguesa y persistencia de estado del usuario.
 * @returns {JSX.Element}
 */
export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { user, cart } = useAuth();
  
  // Estados para controlar los modales y el menú móvil
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isGestorOpen, setIsGestorOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  /**
   * Alterna la visibilidad del menú móvil.
   */
  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  /**
   * Calcula la cantidad total de items en el carrito.
   */
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <>
      <nav className={`fixed left-0 top-0 z-50 w-full px-4 py-3 transition-all duration-300 sm:px-6 sm:py-4 ${isMenuOpen ? 'bg-white shadow-lg dark:bg-montesco-black' : 'glass dark:glass-dark'}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          {/* Logo */}
          <Link to="/" onClick={() => setIsMenuOpen(false)} className="shrink-0 text-2xl font-arsenal font-bold tracking-tighter transition-opacity hover:opacity-80 sm:text-3xl">
            MONTESCO
          </Link>

          {/* Navegación Desktop */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/catalog" className="hover:text-montesco-brown-dark dark:hover:text-montesco-brown-light transition-colors">
              {t('NAVBAR.CATALOG')}
            </Link>
            <Link to="/support" className="hover:text-montesco-brown-dark dark:hover:text-montesco-brown-light transition-colors">
              {t('NAVBAR.SUPPORT')}
            </Link>
            {user && <Link to="/orders" className="hover:text-montesco-brown-dark dark:hover:text-montesco-brown-light transition-colors">Mis pedidos</Link>}
            
            <div className="flex items-center space-x-4 border-l pl-8 border-gray-300 dark:border-gray-700">
              {/* Cambiador de Idioma */}
              <button 
                onClick={() => i18n.changeLanguage(i18n.language === 'es' ? 'en' : 'es')}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
                title="Cambiar Idioma"
              >
                <Globe size={20} />
              </button>

              {/* Cambiador de Tema */}
              <button 
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
                title="Cambiar Tema"
              >
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              </button>

              {/* Sección de Usuario / Login */}
              {user ? (
                <div className="flex items-center gap-6">
                  {/* Carrito */}
                  <button 
                    onClick={() => setIsCartOpen(true)}
                    className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
                  >
                    <ShoppingBag size={20} />
                    {cartCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-montesco-brown-dark text-white text-[10px] font-anton w-5 h-5 flex items-center justify-center rounded-full border-2 border-white dark:border-montesco-black">
                        {cartCount}
                      </span>
                    )}
                  </button>
                  {/* Perfil */}
                  <button 
                    onClick={() => setIsGestorOpen(true)}
                    className="w-10 h-10 rounded-full border-2 border-montesco-brown-dark overflow-hidden hover:scale-110 transition-transform bg-gray-200 flex items-center justify-center"
                  >
                    <img 
                      src={user.profileImage || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user.name}`} 
                      className="w-full h-full object-cover" 
                      alt={user.name} 
                    />
                  </button>
                </div>
              ) : (
                <Link to="/user" className="px-6 py-2 bg-montesco-brown-dark text-white rounded-xl font-anton uppercase tracking-widest text-xs hover:shadow-lg transition-all">
                  {t('NAVBAR.LOGIN')}
                </Link>
              )}
            </div>
          </div>

          {/* Controles Móviles */}
          <div className="flex shrink-0 items-center space-x-2 md:hidden sm:space-x-4">
             {user && (
               <button onClick={() => setIsCartOpen(true)} className="relative p-2">
                 <ShoppingBag size={22} />
                 {cartCount > 0 && (
                   <span className="absolute -top-1 -right-1 bg-montesco-brown-dark text-white text-[10px] font-anton w-4 h-4 flex items-center justify-center rounded-full">
                     {cartCount}
                   </span>
                 )}
               </button>
             )}
             <button onClick={toggleMenu} className="p-2">
               {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
             </button>
          </div>
        </div>

        {/* Menú Móvil Desplegable */}
        {isMenuOpen && (
          <div className="absolute left-0 top-full max-h-[calc(100dvh-3.5rem)] w-full overflow-y-auto border-t border-gray-200 bg-white shadow-lg md:hidden dark:border-gray-800 dark:bg-montesco-black">
            <div className="flex flex-col space-y-3 p-4 sm:space-y-4 sm:p-6">
              <Link to="/catalog" onClick={toggleMenu} className="text-xl font-anton uppercase">{t('NAVBAR.CATALOG')}</Link>
              <Link to="/support" onClick={toggleMenu} className="text-xl font-anton uppercase">{t('NAVBAR.SUPPORT')}</Link>
              {user && <Link to="/orders" onClick={toggleMenu} className="text-xl font-anton uppercase">Mis pedidos</Link>}
              {user ? (
                <button onClick={() => { setIsGestorOpen(true); toggleMenu(); }} className="flex min-h-14 items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-gray-100 dark:hover:bg-white/5">
                  <img src={user.profileImage || `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(user.name)}`} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                  <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-widest text-gray-500">{t('NAVBAR.MY_PROFILE')}</span><span className="block truncate text-base font-anton uppercase">{user.name}</span></span>
                </button>
              ) : (
                <Link to="/user" onClick={toggleMenu} className="text-xl font-anton uppercase">{t('NAVBAR.LOGIN')}</Link>
              )}

              <div className="flex items-center gap-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                <button 
                  onClick={() => i18n.changeLanguage(i18n.language === 'es' ? 'en' : 'es')}
                  className="flex-1 flex items-center justify-center gap-2 p-4 glass dark:glass-dark rounded-2xl text-sm font-anton uppercase"
                >
                  <Globe size={20} /> {i18n.language.toUpperCase()}
                </button>
                <button 
                  onClick={toggleTheme}
                  className="flex-1 flex items-center justify-center gap-2 p-4 glass dark:glass-dark rounded-2xl text-sm font-anton uppercase"
                >
                  {theme === 'light' ? <><Moon size={20} /> DARK</> : <><Sun size={20} /> LIGHT</>}
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Modales Compartidos */}
      <GestorUser isOpen={isGestorOpen} onClose={() => setIsGestorOpen(false)} />
      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
};
