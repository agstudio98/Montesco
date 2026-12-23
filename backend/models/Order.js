/**
 * @fileoverview Modelo de Orden para Montesco.
 * Sigue el principio SOLID de Responsabilidad Única (SRP).
 */

import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    required: true, 
    ref: 'User' 
  },
  orderItems: [{
    name: { type: String, required: true },
    qty: { type: Number, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true },
    product: { 
      type: mongoose.Schema.Types.ObjectId, 
      required: true, 
      ref: 'Product' 
    }
  }],
  shippingAddress: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true }
  },
  paymentMethod: { 
    type: String, 
    required: true 
  },
  paymentResult: {
    id: { type: String },
    status: { type: String },
    update_time: { type: String },
    email_address: { type: String }
  },
  itemsPrice: { 
    type: Number, 
    required: true, 
    default: 0.0 
  },
  taxPrice: { 
    type: Number, 
    required: true, 
    default: 0.0 
  },
  shippingPrice: { 
    type: Number, 
    required: true, 
    default: 0.0 
  },
  totalPrice: { 
    type: Number, 
    required: true, 
    default: 0.0 
  },
  isPaid: { 
    type: Boolean, 
    required: true, 
    default: false 
  },
  paidAt: { 
    type: Date 
  },
  isDelivered: { 
    type: Boolean, 
    required: true, 
    default: false 
  },
  deliveredAt: { 
    type: Date 
  },
  trackingProvider: { type: String, enum: ['oca', 'andreani'] },
  trackingStage: { type: Number, min: 1, max: 4, default: 1 },
  trackingStatus: { type: String, enum: ['preparing', 'at_distribution_center', 'left_distribution_center', 'arrived_at_home', 'delivery_issue'], default: 'preparing' },
  deliveryConfirmation: { type: String, enum: ['pending', 'received', 'issue_reported'], default: 'pending' },
  deliveryIssue: { type: String, default: '' },
  trackingHistory: [{ stage: Number, status: String, message: String, changedAt: { type: Date, default: Date.now } }],
  isTestOrder: { type: Boolean, default: false, index: true },
}, { 
  timestamps: true,
  versionKey: false 
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
