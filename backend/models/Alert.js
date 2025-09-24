const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AlertSchema = new Schema({
  type: { type: String, required: true }, // e.g., 'EXCESSIVE_LOSS'
  requestId: { type: Schema.Types.ObjectId, ref: 'TransferRequest', required: true },
  from_user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  to_user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  transporter_user: { type: Schema.Types.ObjectId, ref: 'User' },
  requestedTotal: { type: Number, required: true },
  deliveredTotal: { type: Number, required: true },
  lossPercent: { type: Number, required: true },
  resolved: { type: Boolean, default: false },
  resolvedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Alert', AlertSchema);
