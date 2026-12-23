/**
 * @fileoverview Controlador de Productos para Montesco.
 * Sigue el principio SOLID de Responsabilidad Única (SRP).
 */

import productService from '../services/productService.js';
import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import ProductSubmission from '../models/ProductSubmission.js';
import Product from '../models/Product.js';

/**
 * @desc    Obtener todos los productos
 * @route   GET /api/products
 * @access  Público
 */
const getProducts = asyncHandler(async (req, res) => {
  const lang = req.headers['accept-language']?.includes('en') ? 'en' : 'es';
  const products = await productService.getAllProducts(lang);
  
  res.status(200).json({
    status: 'success',
    results: products.length,
    data: products
  });
});

/**
 * @desc    Obtener producto por ID
 * @route   GET /api/products/:id
 * @access  Público
 */
const getProductById = asyncHandler(async (req, res) => {
  const lang = req.headers['accept-language']?.includes('en') ? 'en' : 'es';
  const product = await productService.getProductById(req.params.id, lang);

  if (!product) {
    throw new AppError('Producto no encontrado', 404);
  }

  res.status(200).json({
    status: 'success',
    data: product
  });
});

const submitProduct = asyncHandler(async (req, res) => {
  const { name, description, price, image, tags = [], category = 'Comunidad' } = req.body;
  if (!name || !description || !image || !Number.isFinite(Number(price)) || Number(price) <= 0) throw new AppError('Completá nombre, descripción, foto y precio válido.', 400);
  const submission = await ProductSubmission.create({ user: req.user._id, name: name.trim(), description: description.trim(), price: Number(price), image, tags, category, countInStock: 1 });
  res.status(201).json({ status: 'success', data: submission });
});
const listSubmissions = asyncHandler(async (_req, res) => {
  const items = await ProductSubmission.find({ status: 'pending' }).populate('user', 'name email').sort({ createdAt: 1 });
  res.json({ status: 'success', data: items });
});
const reviewSubmission = asyncHandler(async (req, res) => {
  const submission = await ProductSubmission.findById(req.params.id);
  if (!submission) throw new AppError('Solicitud no encontrada.', 404);
  if (submission.status !== 'pending') throw new AppError('La solicitud ya fue revisada.', 409);
  if (req.body.decision === 'approve') {
    const product = await Product.create({ user: submission.user, name: submission.name, image: submission.image, brand: submission.brand, category: submission.category, description: submission.description, price: submission.price, countInStock: submission.countInStock, tags: submission.tags, condition: submission.condition });
    submission.status = 'approved'; await submission.save();
    return res.json({ status: 'success', data: product });
  }
  if (req.body.decision !== 'reject') throw new AppError('Decisión inválida.', 400);
  submission.status = 'rejected'; submission.reviewNote = String(req.body.note || '').slice(0, 500); submission.reviewedAt = new Date(); await submission.save();
  res.json({ status: 'success', data: submission });
});
export { getProducts, getProductById, submitProduct, listSubmissions, reviewSubmission };
