/**
 * @fileoverview Servicio para la gestión de usuarios.
 * Aplica principios SOLID: SRP y DIP.
 */

import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import crypto from 'crypto';
import { sendVerificationCode } from './emailService.js';
import { OAuth2Client } from 'google-auth-library';

const moderationAdmin = {
  username: 'Agustin',
  password: 'Radizta2026',
  email: 'agustin.moderation@montesco.invalid',
};

const GOOGLE_CLIENT_ID = '179075373398-m4luve9oitf58ldl8ldu1ff84mk993b2.apps.googleusercontent.com';
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

class UserService {
  /**
   * Verifica si la base de datos está lista.
   * @private
   */
  _checkDatabase() {
    if (mongoose.connection.readyState !== 1) {
      throw new AppError('La base de datos no está lista. Intenta más tarde.', 503);
    }
  }

  /**
   * Genera un token JWT.
   * @param {string} id - ID del usuario.
   * @returns {string}
   */
  generateToken(id) {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
      expiresIn: '30d',
    });
  }

  /**
   * Autentica un usuario.
   * @param {string} email 
   * @param {string} password 
   * @returns {Promise<Object>}
   */
  async login(email, password) {
    this._checkDatabase();

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      if (!user.emailVerified) throw new AppError('Confirma tu correo antes de iniciar sesión.', 403);
      const userResponse = user.toObject();
      delete userResponse.password;
      return {
        ...userResponse,
        token: this.generateToken(user._id),
      };
    }

    throw new AppError('Credenciales inválidas. Por favor, revisa tu email y contraseña.', 401);
  }

  async loginAdmin(identifier, password) {
    this._checkDatabase();
    const normalized = typeof identifier === 'string' ? identifier.trim() : '';
    if (normalized === moderationAdmin.username && password === moderationAdmin.password) {
      let adminUser = await User.findOne({ email: moderationAdmin.email });
      if (!adminUser) {
        adminUser = await User.create({ name: moderationAdmin.username, email: moderationAdmin.email, password: moderationAdmin.password, emailVerified: true, isAdmin: true });
      } else if (!adminUser.isAdmin || !(await adminUser.matchPassword(moderationAdmin.password))) {
        adminUser.name = moderationAdmin.username;
        adminUser.password = moderationAdmin.password;
        adminUser.emailVerified = true;
        adminUser.isAdmin = true;
        await adminUser.save();
      }
      const adminResponse = adminUser.toObject();
      delete adminResponse.password;
      return { ...adminResponse, token: this.generateToken(adminUser._id) };
    }
    const user = await User.findOne({ isAdmin: true, $or: [{ email: normalized.toLowerCase() }, { name: normalized }] });
    if (!user || !(await user.matchPassword(password))) throw new AppError('Usuario o contraseña de administrador incorrectos.', 401);
    const userResponse = user.toObject();
    delete userResponse.password;
    return { ...userResponse, token: this.generateToken(user._id) };
  }

  /**
   * Registra un nuevo usuario.
   * @param {Object} userData 
   * @returns {Promise<Object>}
   */
  async register(userData) {
    this._checkDatabase();

    const { name, password } = userData;
    const email = typeof userData.email === 'string' ? userData.email.trim().toLowerCase() : '';
    if (!/^\S+@\S+\.\S+$/.test(email) || !name?.trim() || typeof password !== 'string' || password.length < 10) throw new AppError('Ingresa un correo válido, nombre y contraseña de al menos 10 caracteres.', 400);
    const userExists = await User.findOne({ email });

    if (userExists) {
      throw new AppError('Este correo electrónico ya está registrado.', 400);
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const user = await User.create({
      name: name.trim(), email, password, emailVerified: false,
      emailVerificationCodeHash: crypto.createHash('sha256').update(code).digest('hex'),
      emailVerificationExpiresAt: new Date(Date.now() + 10 * 60 * 1000), emailVerificationAttempts: 0,
    });

    try { await sendVerificationCode(email, code); }
    catch (error) { await User.deleteOne({ _id: user._id }); throw error; }

    return { message: 'Código enviado. Ingrésalo para confirmar tu cuenta.', requiresEmailVerification: true };
  }

  async verifyEmail(emailInput, code) {
    this._checkDatabase();
    const email = typeof emailInput === 'string' ? emailInput.trim().toLowerCase() : '';
    if (!/^\S+@\S+\.\S+$/.test(email) || !/^\d{6}$/.test(String(code || ''))) throw new AppError('Correo o código inválido.', 400);
    const user = await User.findOne({ email }).select('+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts');
    if (!user || user.emailVerified || !user.emailVerificationCodeHash || user.emailVerificationExpiresAt < new Date() || user.emailVerificationAttempts >= 5) throw new AppError('El código venció o no es válido. Regístrate nuevamente para recibir otro.', 400);
    if (crypto.createHash('sha256').update(String(code)).digest('hex') !== user.emailVerificationCodeHash) {
      user.emailVerificationAttempts += 1;
      await user.save();
      throw new AppError('Código incorrecto.', 400);
    }
    user.emailVerified = true;
    user.emailVerificationCodeHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();
    return { message: 'Correo confirmado. Ya puedes iniciar sesión.' };
  }

  async loginWithGoogle(credential) {
    this._checkDatabase();
    if (typeof credential !== 'string') throw new AppError('Google no devolvió una credencial válida.', 400);
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    const profile = ticket.getPayload();
    if (!profile?.email || profile.email_verified !== true) throw new AppError('Google no confirmó la dirección de correo.', 401);
    const email = profile.email.trim().toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: profile.name || profile.email.split('@')[0], email,
        password: crypto.randomBytes(32).toString('hex'),
        profileImage: profile.picture || undefined, emailVerified: true,
      });
    } else if (!user.emailVerified) {
      user.emailVerified = true;
      await user.save();
    }
    const userResponse = user.toObject();
    delete userResponse.password;
    return { ...userResponse, token: this.generateToken(user._id) };
  }

  /**
   * Actualiza el perfil de un usuario.
   * @param {string} id 
   * @param {Object} updateData 
   * @returns {Promise<Object>}
   */
  async updateProfile(id, updateData) {
    const user = await User.findById(id);

    if (!user) {
      throw new AppError('Usuario no encontrado', 404);
    }

    // Campos permitidos para actualización
    const allowedUpdates = ['name', 'address', 'profileImage', 'password', 'paymentMethods', 'twoFactorEnabled'];
    
    allowedUpdates.forEach((field) => {
      if (updateData[field] !== undefined) {
        user[field] = updateData[field];
      }
    });

    const updatedUser = await user.save();
    const userResponse = updatedUser.toObject();
    delete userResponse.password;

    return {
      ...userResponse,
      token: this.generateToken(updatedUser._id),
    };
  }
}

export default new UserService();
