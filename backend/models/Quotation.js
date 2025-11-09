const mongoose = require('mongoose');

const quotationSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  items: [
    {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      quantity: Number,
      unitPrice: Number,
      total: Number
    }
  ],
  totalAmount: Number,
  pdfUrl: String,
}, { timestamps: true });

module.exports = mongoose.model('Quotation', quotationSchema);
