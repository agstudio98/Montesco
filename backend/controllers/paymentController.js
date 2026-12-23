import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

const createPreference = asyncHandler(async (req, res) => {
  if (!process.env.MP_ACCESS_TOKEN) throw new AppError('Mercado Pago no está configurado en el servidor.', 503);
  const requested = req.body.items;
  if (!Array.isArray(requested) || requested.length === 0) throw new AppError('El carrito está vacío.', 400);
  const items = [];
  for (const row of requested) {
    if (!mongoose.Types.ObjectId.isValid(row.productId)) throw new AppError('Este producto es una muestra del catálogo y todavía no está disponible para comprar. Actualizá el catálogo cuando haya productos publicados.', 400);
    const product = await Product.findById(row.productId);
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
    if (order && Number(payment.transaction_amount) === Number(order.totalPrice)) { order.isPaid = true; order.paidAt = new Date(); order.paymentResult = { id: String(payment.id), status: payment.status, update_time: payment.date_approved, email_address: payment.payer?.email }; await order.save(); }
  }
  res.sendStatus(200);
});
export { createPreference, paymentWebhook };
