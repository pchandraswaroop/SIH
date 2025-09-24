const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UnitSchema = new Schema({
  bid: { type: String, required: true, unique: true },
  product: { type: String, required: true },
  quantity: { type: Number, required: true },
  owner_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Available', 'In-Transfer', 'Transferred'], default: 'Available' },
  history: [{
    timestamp: { type: Date, default: Date.now },
    status: { type: String, enum: ['Available', 'In-Transfer', 'Transferred'] },
    location: { type: String }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Unit', UnitSchema);
