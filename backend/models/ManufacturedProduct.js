const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ManufacturedProductSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  outputQuantity: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'kg' },
  inputs: [
    {
      harvest: { type: Schema.Types.ObjectId, ref: 'Harvest', required: true },
      name: { type: String, required: true },
      quantity: { type: Number, required: true, min: 0 },
    },
  ],
  verified: { type: Boolean, default: false },
  verificationRequested: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ManufacturedProduct', ManufacturedProductSchema);
