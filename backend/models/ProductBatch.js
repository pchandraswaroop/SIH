const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ProductBatchSchema = new Schema({
  producerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  speciesName: {
    type: String,
    required: true
  },
  regionOfOrigin: {
    type: String,
    required: true
  },
  harvestDate: {
    type: Date,
    required: true
  },
  totalQuantity: {
    type: Number,
    required: true
  },
  unitOfMeasure: { // e.g., 'kg', 'g', 'pcs'
    type: String,
    required: true
  },
  qualityNotes: {
    type: String
  },
  // offchainDocsHash can be added later
}, { timestamps: true });

module.exports = mongoose.model('ProductBatch', ProductBatchSchema);
