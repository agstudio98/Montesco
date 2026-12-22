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
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass dark:glass-dark p-12 rounded-[50px] text-center max-w-md w-full"
        >
          <h2 className="text-4xl font-anton uppercase mb-4 text-montesco-black dark:text-montesco-white">¡Bienvenido, {user.name}!</h2>
          <p className="font-rem text-gray-500 mb-8">Has iniciado sesión correctamente.</p>
          <button 
            onClick={logout}
            className="w-full py-4 bg-montesco-black text-white dark:bg-white dark:text-montesco-black rounded-2xl font-anton text-xl hover:opacity-80 transition-opacity"
          >
            {t('NAVBAR.LOGOUT')}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] py-12">
      <motion.div 
        key={isLogin ? 'login' : 'signup'}
        initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="w-full max-w-lg glass dark:glass-dark p-12 rounded-[50px] shadow-2xl relative overflow-hidden"
      >
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-montesco-brown-light/10 rounded-full blur-3xl"></div>
        
        <h2 className="text-5xl font-anton uppercase text-center mb-10 tracking-tighter text-montesco-black dark:text-montesco-white">
          {isLogin ? t('USER.LOGIN_TITLE') : t('USER.SIGNUP_TITLE')}
        </h2>
        
        {/* Alerta de Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-2xl text-red-500 text-sm font-rem flex items-center gap-3">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <form onSubmit={handleAction} className="space-y-6">
          {!isLogin && !requiresVerification && (
            <div className="relative">
              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                minLength={2}
                placeholder="Nombre completo" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-montesco-brown-dark text-montesco-black dark:text-montesco-white"
                required
              />
            </div>
          )}
          
          {!requiresVerification && <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="email" 
              required
              placeholder="Email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-montesco-brown-dark text-montesco-black dark:text-montesco-white"
              required
            />
          </div>}
          
          {!requiresVerification && <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="password" 
              required
              minLength={!isLogin && !requiresVerification ? 10 : undefined}
              placeholder="Contraseña" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/5 border border-white/10 focus:outline-none focus:ring-2 focus:ring-montesco-brown-dark text-montesco-black dark:text-montesco-white"
              required
            />
          </div>}
          {requiresVerification && <input type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required value={verificationCode} onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))} className="w-full px-4 py-4 rounded-2xl bg-white/5 border border-white/10 text-center tracking-[.5em]" placeholder="Código de seis dígitos" />}
          
          <button 
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-montesco-brown-dark text-white rounded-2xl font-anton text-xl hover:shadow-xl transition-shadow flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" size={24} /> : requiresVerification ? 'Confirmar correo' : (isLogin ? t('NAVBAR.LOGIN') : t('USER.REGISTER_BUTTON'))}
          </button>
        </form>

        {import.meta.env.VITE_APK_BUILD !== 'true' && (
          <div className="mt-5 flex justify-center">
          <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
            <GoogleLogin onSuccess={(response) => handleGoogleSuccess(response.credential)} onError={() => setError('No se pudo abrir Google.')} />
          </GoogleOAuthProvider>
        </div>
        )}

        <div className="mt-8 text-center">
          <p className="font-rem text-gray-500">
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
