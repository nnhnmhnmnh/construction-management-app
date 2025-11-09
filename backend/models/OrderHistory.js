const mongoose = require('mongoose');

// const changeSchema = new mongoose.Schema({
//   field: String,
//   oldValue: mongoose.Schema.Types.Mixed,
//   newValue: mongoose.Schema.Types.Mixed
// });

const orderHistorySchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  timestamp: { type: Date, default: Date.now },
  action: String,
  changes: [  
    {
        field: String,
        oldValue: mongoose.Schema.Types.Mixed,
        newValue: mongoose.Schema.Types.Mixed
    }
  ],
  notes: String
});

module.exports = mongoose.model('OrderHistory', orderHistorySchema);
