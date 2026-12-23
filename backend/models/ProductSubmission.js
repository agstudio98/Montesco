import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true }, brand: { type: String, default: 'Comunidad' },
  category: { type: String, required: true }, image: { type: String, required: true }, description: { type: String, required: true },
  price: { type: Number, required: true, min: 1 }, countInStock: { type: Number, default: 1, min: 1 },
  tags: [{ type: String }], condition: { type: String, default: 'Nuevo' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  reviewNote: { type: String, default: '' }, reviewedAt: Date,
}, { timestamps: true, versionKey: false });
export default mongoose.model('ProductSubmission', submissionSchema);
