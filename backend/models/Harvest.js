const mongoose = require('mongoose');

const HarvestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
  },
  // Quantity currently reserved in active transfer requests
  reservedQuantity: {
    type: Number,
    default: 0,
    min: 0,
  },
  harvestDate: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Harvest', HarvestSchema);
