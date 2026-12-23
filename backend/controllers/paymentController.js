import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import CarrierMessage from '../models/CarrierMessage.js';
import User from '../models/User.js';

const trackingStages = {
  1: { status: 'preparing', label: 'Preparando el pedido' },
  2: { status: 'at_distribution_center', label: 'Llegó al centro de distribución' },
  3: { status: 'left_distribution_center', label: 'Salió del centro de distribución' },
  4: { status: 'arrived_at_home', label: 'El camión llegó al domicilio' },
};

const createPreference = asyncHandler(async (req, res) => {
  if (!process.env.MP_ACCESS_TOKEN) throw new AppError('Mercado Pago no está configurado en el servidor.', 503);
  const requested = req.body.items;
  if (!Array.isArray(requested) || requested.length === 0) throw new AppError('El carrito está vacío.', 400);
  const items = [];
  for (const row of requested) {
    if (!mongoose.Types.ObjectId.isValid(row.productId)) throw new AppError('Este producto es una muestra del catálogo y todavía no está disponible para comprar. Actualizá el catálogo cuando haya productos publicados.', 400);
    const product = await Product.findOne({ _id: row.productId, isTestOnly: { $ne: true } });
    const qty = Number(row.quantity);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > product.countInStock) throw new AppError('Un producto ya no está disponible en esa cantidad.', 400);
    items.push({ product: product._id, name: product.name, price: product.price, image: product.image, qty });
  }
  const itemsPrice = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const baseUrl = process.env.FRONTEND_URL || 'https://montesco.onrender.com';
  const order = await Order.create({ user: req.user._id, orderItems: items, shippingAddress: { address: req.user.address || 'A coordinar con el comprador', city: 'A coordinar', postalCode: '0000', country: 'Argentina' }, paymentMethod: 'Mercado Pago', itemsPrice, taxPrice: 0, shippingPrice: 0, totalPrice: itemsPrice });
  const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: items.map(item => ({ id: String(item.product), title: item.name, quantity: item.qty, currency_id: 'ARS', unit_price: item.price })), external_reference: String(order._id), payer: { name: req.user.name, email: req.user.email }, back_urls: { success: `${baseUrl}/catalog?payment=success&order=${order._id}`, failure: `${baseUrl}/catalog?payment=failure&order=${order._id}`, pending: `${baseUrl}/catalog?payment=pending&order=${order._id}` }, auto_return: 'approved', notification_url: process.env.MP_WEBHOOK_URL || undefined })
  });
  const data = await response.json();
  if (!response.ok || !data.init_point) { await Order.findByIdAndDelete(order._id); throw new AppError(data.message || 'No se pudo iniciar el pago.', 502); }
  order.paymentResult = { id: data.id, status: 'pending' }; await order.save();
  res.status(201).json({ status: 'success', data: { checkoutUrl: data.init_point, orderId: order._id } });
});

const paymentWebhook = asyncHandler(async (req, res) => {
  const paymentId = req.body?.data?.id || req.query['data.id'];
  if (!paymentId || !process.env.MP_ACCESS_TOKEN) return res.sendStatus(200);
  if (process.env.MP_WEBHOOK_SECRET) {
    const signature = req.headers['x-signature'] || '';
    const requestId = req.headers['x-request-id'] || '';
    const parts = Object.fromEntries(String(signature).split(',').map(part => part.trim().split('=')));
    if (!parts.ts || !parts.v1) return res.sendStatus(401);
    const manifest = `id:${String(paymentId).toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
    const expected = crypto.createHmac('sha256', process.env.MP_WEBHOOK_SECRET).update(manifest).digest('hex');
    const expectedBuffer = Buffer.from(expected);
    const receivedBuffer = Buffer.from(parts.v1);
    if (expectedBuffer.length !== receivedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) return res.sendStatus(401);
  }
  const result = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` } });
  if (!result.ok) return res.sendStatus(200);
  const payment = await result.json();
  if (payment.status === 'approved' && payment.external_reference) {
    const order = await Order.findById(payment.external_reference);
    if (order && Number(payment.transaction_amount) === Number(order.totalPrice)) {
      order.isPaid = true; order.paidAt = new Date(); order.paymentResult = { id: String(payment.id), status: payment.status, update_time: payment.date_approved, email_address: payment.payer?.email };
      if (!order.trackingHistory.length) order.trackingHistory.push({ stage: 1, status: 'preparing', message: 'Pago confirmado. El pedido se está preparando.' });
      await order.save();
    }
  }
  res.sendStatus(200);
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id, isPaid: true }).sort({ createdAt: -1 });
  res.json({ status: 'success', data: orders });
});

const confirmDelivery = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id, isPaid: true });
  if (!order) throw new AppError('Pedido no encontrado.', 404);
  if (order.trackingStage !== 4 || order.trackingStatus !== 'arrived_at_home') throw new AppError('El pedido todavía no figura como llegado al domicilio.', 409);
  if (req.body.received === true) {
    order.deliveryConfirmation = 'received'; order.isDelivered = true; order.deliveredAt = new Date(); order.deliveryIssue = '';
    order.trackingHistory.push({ stage: 4, status: 'delivered', message: 'El cliente confirmó que recibió el pedido.' });
  } else {
    order.deliveryConfirmation = 'issue_reported'; order.trackingStatus = 'delivery_issue'; order.deliveryIssue = String(req.body.note || 'El cliente indicó que todavía no recibió el pedido.').trim().slice(0, 500);
    order.trackingHistory.push({ stage: 4, status: 'delivery_issue', message: order.deliveryIssue });
  }
  await order.save(); res.json({ status: 'success', data: order });
});

const listTrackingOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find({ isPaid: true, isDelivered: false }).populate('user', 'name email').sort({ createdAt: 1 });
  res.json({ status: 'success', data: orders });
});

const createTestTrackingOrder = asyncHandler(async (req, res) => {
  const provider = req.body.provider;
  if (!['oca', 'andreani'].includes(provider)) throw new AppError('Seleccioná OCA o Andreani.', 400);
  const customerEmail = String(req.body.customerEmail || '').trim().toLowerCase();
  const customer = customerEmail ? await User.findOne({ email: customerEmail }) : req.user;
  if (!customer) throw new AppError('No encontramos esa cuenta. Revisá el correo del comprador.', 404);
  let product = await Product.findOne({ isTestOnly: true });
  if (!product) product = await Product.create({ user: req.user._id, name: 'Producto de prueba de seguimiento', image: 'https://images.unsplash.com/photo-1530018607912-eff2df114f11?q=80&w=800', brand: 'Montesco · pruebas', category: 'Pruebas', description: 'Producto interno para probar las cuatro etapas de entrega. No se cobra y no aparece en el catálogo.', price: 100, countInStock: 1, isTestOnly: true });
  const order = await Order.create({ user: customer._id, orderItems: [{ product: product._id, name: product.name, image: product.image, price: product.price, qty: 1 }], shippingAddress: { address: 'Dirección de prueba', city: 'Córdoba', postalCode: '5000', country: 'Argentina' }, paymentMethod: 'Mercado Pago · simulación de pago', paymentResult: { id: `tracking-test-${Date.now()}`, status: 'approved', update_time: new Date().toISOString() }, itemsPrice: product.price, taxPrice: 0, shippingPrice: 0, totalPrice: product.price, isPaid: true, paidAt: new Date(), trackingProvider: provider, trackingStage: 1, trackingStatus: 'preparing', deliveryConfirmation: 'pending', trackingHistory: [{ stage: 1, status: 'preparing', message: 'Pedido de prueba marcado como pagado (sin cobro).' }], isTestOrder: true });
  res.status(201).json({ status: 'success', data: order });
});

const deleteTestTrackingOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOneAndDelete({ _id: req.params.id, isTestOrder: true });
  if (!order) throw new AppError('Pedido de prueba no encontrado.', 404);
  res.json({ status: 'success', message: 'Pedido de prueba eliminado.' });
});

const advanceTracking = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || !order.isPaid) throw new AppError('Pedido pagado no encontrado.', 404);
  if (order.isDelivered || order.trackingStatus === 'delivery_issue') throw new AppError('Resuelve primero la incidencia de entrega.', 409);
  if (order.trackingStage >= 4) throw new AppError('El pedido ya está en la etapa de entrega al domicilio.', 409);
  const provider = req.body.provider || order.trackingProvider;
  if (!['oca', 'andreani'].includes(provider)) throw new AppError('Seleccioná OCA o Andreani para el envío.', 400);
  order.trackingProvider = provider;
  order.trackingStage += 1;
  const stage = trackingStages[order.trackingStage];
  order.trackingStatus = stage.status;
  order.deliveryConfirmation = order.trackingStage === 4 ? 'pending' : order.deliveryConfirmation;
  order.trackingHistory.push({ stage: order.trackingStage, status: stage.status, message: `${stage.label} · ${provider === 'oca' ? 'OCA' : 'Andreani'}` });
  await order.save(); res.json({ status: 'success', data: order });
});

const retryDelivery = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || !order.isPaid) throw new AppError('Pedido pagado no encontrado.', 404);
  if (order.trackingStatus !== 'delivery_issue') throw new AppError('El pedido no tiene una incidencia de entrega.', 409);
  order.trackingStage = 3; order.trackingStatus = 'left_distribution_center'; order.deliveryConfirmation = 'pending'; order.deliveryIssue = '';
  order.trackingHistory.push({ stage: 3, status: 'left_distribution_center', message: 'El administrador reprogramó el envío para un nuevo intento de entrega.' });
  await order.save(); res.json({ status: 'success', data: order });
});

const listCarrierMessages = asyncHandler(async (req, res) => {
  const { provider } = req.params;
  if (!['oca', 'andreani'].includes(provider)) throw new AppError('Distribuidor inválido.', 400);
  const messages = await CarrierMessage.find({ provider, order: req.query.order }).sort({ createdAt: 1 });
  res.json({ status: 'success', data: messages });
});

const createCarrierMessage = asyncHandler(async (req, res) => {
  const { provider } = req.params;
  if (!['oca', 'andreani'].includes(provider)) throw new AppError('Distribuidor inválido.', 400);
  if (!mongoose.Types.ObjectId.isValid(req.body.order)) throw new AppError('Pedido inválido.', 400);
  const text = String(req.body.text || '').trim();
  if (!text || text.length > 2000) throw new AppError('El mensaje debe tener entre 1 y 2000 caracteres.', 400);
  const order = await Order.findById(req.body.order);
  if (!order || order.trackingProvider !== provider) throw new AppError('El pedido no pertenece a este distribuidor.', 404);
  const message = await CarrierMessage.create({ provider, order: order._id, sender: req.body.sender === 'distributor' ? 'distributor' : 'admin', text });
  res.status(201).json({ status: 'success', data: message });
});

export { createPreference, paymentWebhook, getMyOrders, confirmDelivery, listTrackingOrders, createTestTrackingOrder, deleteTestTrackingOrder, advanceTracking, retryDelivery, listCarrierMessages, createCarrierMessage };
