/**
 * @fileoverview Rutas de Productos para Montesco.
 */

import express from 'express';
import { getProducts, getProductById, submitProduct, listSubmissions, reviewSubmission } from '../controllers/productController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * @route   GET /api/products
 * @desc    Obtener lista de productos
 * @access  Público
 */
router.route('/').get(getProducts);
router.post('/submissions', protect, submitProduct);
router.get('/moderation', protect, admin, listSubmissions);
router.patch('/moderation/:id', protect, admin, reviewSubmission);

/**
 * @route   GET /api/products/:id
 * @desc    Obtener detalle de un producto
 * @access  Público
 */
router.route('/:id').get(getProductById);

export default router;
