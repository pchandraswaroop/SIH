const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TransferRequestSchema = new Schema({
  from_user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  to_user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  transporter_user: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  items: [{
    harvest: {
      type: Schema.Types.ObjectId,
      ref: 'Harvest',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    quantity: {
      type: Number,
      required: true
    },
    deliveredQuantity: {
      type: Number,
      default: 0,
      min: 0,
    }
  }],
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'in-transit', 'completed'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  // Blockchain-style linkage and QR metadata
  blockchainId: { type: String },
  prevBlockchainId: { type: String },
  qrId: { type: String },
  prevQrId: { type: String },
  qrData: { type: String }, // JSON string of payload encoded into the QR (legacy single)
  // Per-harvest lineage entries (preferred)
  blockchainEntries: [{
    harvest: { type: Schema.Types.ObjectId, ref: 'Harvest' },
    name: { type: String },
    blockchainId: { type: String },
    prevBlockchainId: { type: String },
    qrId: { type: String },
    prevQrId: { type: String },
  }],
  // Optional list of payload JSON strings for entries (parallel to blockchainEntries)
  qrDataList: [{ type: String }],
});

module.exports = mongoose.model('TransferRequest', TransferRequestSchema);
