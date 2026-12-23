/**
 * @fileoverview Formulario Unificado de Autenticación (Login / Registro).
 * Gestiona peticiones al backend, estados de carga, errores y sesiones.
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = '179075373398-m4luve9oitf58ldl8ldu1ff84mk993b2.apps.googleusercontent.com';
import { motion } from 'framer-motion';
import { Mail, Lock, Globe, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Componente UserForm.
 * Implementa lógica de validación simple y manejo resiliente de errores de red.
 * @returns {JSX.Element}
 */
export const UserForm: React.FC = () => {
  const { t } = useTranslation();
  const { login, user, logout } = useAuth();
  
  // Estados de control de flujo
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresVerification, setRequiresVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');

  // Estados de los campos del formulario
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  /**
   * Ejecuta la acción de Login o Registro contra la API.
   * @param {React.FormEvent} e 
   */
  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const endpoint = requiresVerification ? '/users/verify-email' : isLogin ? '/users/login' : '/users';
    const body = isLogin ? { email, password } : { name, email, password };

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requiresVerification ? { email, code: verificationCode } : body),
      });

      const contentType = response.headers.get("content-type");
      let data;
      
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        throw new Error("El servidor no respondió correctamente. Intenta de nuevo.");
      }

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Email o contraseña incorrectos.");
        }
        // Soporte para estructura de error del backend: { status, message }
        throw new Error(data.message || `Error ${response.status}`);
      }

      // El backend devuelve los datos en { status, data }
      const userInfo = data.data || data;
      if (requiresVerification) {
        setRequiresVerification(false);
        setVerificationCode('');
        setIsLogin(true);
        setError('Correo confirmado. Ya puedes iniciar sesión.');
      } else if (userInfo.requiresEmailVerification) {
        setRequiresVerification(true);
        setError('Te enviamos un código de seis dígitos. Ingrésalo para confirmar tu correo.');
      } else {
        login(userInfo);
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(err.message === 'Failed to fetch' 
        ? "No se pudo conectar con el servidor Montesco. Verifica tu conexión." 
        : err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cambia entre modo Login y modo Registro.
   */
  const toggleMode = () => {
    setRequiresVerification(false);
    setVerificationCode('');
    setIsLogin(!isLogin);
    setError(null);
  };

  const handleGoogleSuccess = async (credential?: string) => {
    if (!credential) return setError('Google no devolvió una credencial válida.');
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/users/google`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'No se pudo iniciar sesión con Google.');
      login(data.data?.token ? data.data : data);
    } catch (err: any) {
      setError(err.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setLoading(false);
    }
  };

  // Renderizado condicional si el usuario ya está logueado
  if (user) {
    return (
      <div className="flex min-h-[calc(100svh-8rem)] w-full flex-col items-center justify-center px-1 py-6 sm:px-3 sm:py-10">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass dark:glass-dark w-full max-w-md rounded-3xl p-5 text-center sm:rounded-[36px] sm:p-8 md:p-10"
        >
          <h2 className="mb-3 break-words text-3xl font-anton uppercase text-montesco-black dark:text-montesco-white sm:text-4xl">¡Bienvenido, {user.name}!</h2>
          <p className="mb-6 text-sm text-gray-500 sm:mb-8 sm:text-base">Has iniciado sesión correctamente.</p>
          <button 
            onClick={logout}
            className="min-h-12 w-full rounded-2xl bg-montesco-black px-4 py-3 text-lg font-anton text-white transition-opacity hover:opacity-80 dark:bg-white dark:text-montesco-black sm:py-4 sm:text-xl"
          >
            {t('NAVBAR.LOGOUT')}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100svh-8rem)] w-full flex-col items-center justify-center py-5 sm:py-10">
      <motion.div 
        key={isLogin ? 'login' : 'signup'}
        initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl glass p-5 shadow-2xl dark:glass-dark sm:rounded-[36px] sm:p-8 md:p-10"
      >
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-montesco-brown-light/10 rounded-full blur-3xl"></div>
        
        <h2 className="mb-6 text-center text-3xl font-anton uppercase tracking-tight text-montesco-black dark:text-montesco-white sm:mb-8 sm:text-4xl md:text-5xl">
          {isLogin ? t('USER.LOGIN_TITLE') : t('USER.SIGNUP_TITLE')}
        </h2>
        
        {/* Alerta de Error */}
        {error && (
          <div role="alert" className="mb-5 flex items-start gap-3 break-words rounded-2xl border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-500 sm:mb-6 sm:p-4">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            {error}
          </div>
        )}

        <form onSubmit={handleAction} className="space-y-4 sm:space-y-5">
          {!isLogin && !requiresVerification && (
            <div className="relative">
              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                minLength={2}
                placeholder="Nombre completo"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-12 w-full min-w-0 rounded-xl border border-white/10 bg-white/5 py-3 pl-11 pr-3 text-base text-montesco-black focus:outline-none focus:ring-2 focus:ring-montesco-brown-dark dark:text-montesco-white sm:rounded-2xl sm:py-4 sm:pl-12 sm:pr-4"
                required
              />
            </div>
          )}
          
          {!requiresVerification && <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="email" 
              required
              autoComplete="email"
              inputMode="email"
              placeholder="Email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 w-full min-w-0 rounded-xl border border-white/10 bg-white/5 py-3 pl-11 pr-3 text-base text-montesco-black focus:outline-none focus:ring-2 focus:ring-montesco-brown-dark dark:text-montesco-white sm:rounded-2xl sm:py-4 sm:pl-12 sm:pr-4"
              required
            />
          </div>}
          
          {!requiresVerification && <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="password" 
              required
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={!isLogin && !requiresVerification ? 10 : undefined}
              placeholder="Contraseña" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-12 w-full min-w-0 rounded-xl border border-white/10 bg-white/5 py-3 pl-11 pr-3 text-base text-montesco-black focus:outline-none focus:ring-2 focus:ring-montesco-brown-dark dark:text-montesco-white sm:rounded-2xl sm:py-4 sm:pl-12 sm:pr-4"
              required
            />
          </div>}
          {requiresVerification && <input type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required value={verificationCode} onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))} className="min-h-12 w-full min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-center text-lg tracking-[.35em] sm:rounded-2xl sm:px-4 sm:py-4 sm:tracking-[.5em]" placeholder="Código de seis dígitos" />}
          
          <button 
            type="submit"
            disabled={loading}
            className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-montesco-brown-dark px-4 py-3 text-lg font-anton text-white transition-shadow hover:shadow-xl disabled:opacity-50 sm:rounded-2xl sm:py-4 sm:text-xl"
          >
            {loading ? <Loader2 className="animate-spin" size={24} /> : requiresVerification ? 'Confirmar correo' : (isLogin ? t('NAVBAR.LOGIN') : t('USER.REGISTER_BUTTON'))}
          </button>
        </form>

        {import.meta.env.VITE_APK_BUILD !== 'true' && (
          <div className="mt-5 flex w-full justify-center overflow-hidden">
          <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
            <GoogleLogin onSuccess={(response) => handleGoogleSuccess(response.credential)} onError={() => setError('No se pudo abrir Google.')} />
          </GoogleOAuthProvider>
        </div>
        )}

        <div className="mt-6 text-center sm:mt-8">
          <p className="text-sm leading-relaxed text-gray-500 sm:text-base">
            {isLogin ? t('USER.NO_ACCOUNT') : t('USER.HAVE_ACCOUNT')}{' '}
            <button 
              onClick={toggleMode}
              className="text-montesco-brown-dark dark:text-montesco-brown-light font-bold hover:underline"
            >
              {isLogin ? t('USER.SIGNUP_LINK') : t('USER.LOGIN_LINK')}
            </button>
          </p>
        </div>

      </motion.div>
    </div>
  );
};
