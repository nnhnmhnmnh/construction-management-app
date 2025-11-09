const mongoose = require('mongoose');
const AutoIncrement = require('mongoose-sequence')(mongoose); // Thư viện tự động tăng số

// const orderItemSchema = new mongoose.Schema({
//   productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
//   productName: String,
//   unit: String,
//   quantity: { type: Number, required: true },
//   unitPrice: { type: Number, required: true },
//   total: Number
// });

const orderSchema = new mongoose.Schema({
  quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', default: null },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerInfo: {
    name: String,
    email: String,
    phone: String,
    address: String
  },
  shippingAddress: { type: String, required: true },
  items: [
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        quantity: Number,
        unitPrice: Number,
        total: Number
    }
  ],
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Chờ xử lý', 'Đang chuẩn bị hàng', 'Đang giao hàng', 'Đã giao hàng', 'Hoàn thành', 'Đã hủy', 'Giao thất bại'],
    default: 'Chờ xử lý'
  },
  paymentStatus: {
    type: String,
    enum: ['Chưa thanh toán', 'Đã thanh toán'],
    default: 'Chưa thanh toán'
  },
  expectedDeliveryDate: Date,
  actualDeliveryDate: { type: Date, default: null },
  notes: String
}, { timestamps: true });

// Plugin để tự động tăng orderCode
// Cài đặt: npm install mongoose-sequence
orderSchema.plugin(AutoIncrement, { inc_field: 'orderCode', id: 'orderNums', start_seq: 1000 });

// orderSchema.pre('save', function(next) {
//     if (this.isNew && !this.orderCode) {
//         // Tạo orderCode từ số tự tăng, ví dụ: DH-1001
//         this.orderCode = `DH-${this.orderNumber}`;
//     }
//     next();
// });
orderSchema.post('save', async function(doc, next) {
  if (!doc.orderCode && doc.orderCode) {
    doc.orderCode = `DH-${doc.orderCode}`;
    await doc.constructor.findByIdAndUpdate(doc._id, { orderCode: doc.orderCode });
  }
  next();
});



// Middleware để đặt shippingAddress mặc định
orderSchema.pre('save', function (next) {
  if (!this.shippingAddress && this.customerInfo && this.customerInfo.address) {
    this.shippingAddress = this.customerInfo.address;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
