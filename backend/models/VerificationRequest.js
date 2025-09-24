const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const VerificationRequestSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  productName: { type: String, required: true },
  productId: { type: Schema.Types.ObjectId, ref: 'ManufacturedProduct' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
  reviewedAt: { type: Date },
});

module.exports = mongoose.model('VerificationRequest', VerificationRequestSchema);
