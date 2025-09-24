const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const RequestItemSchema = new Schema({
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
  }
});

module.exports = mongoose.model('RequestItem', RequestItemSchema);
