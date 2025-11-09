const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  unit: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  imageUrl: { type: String },
  stockQuantity: { type: Number, required: true, default: 0, min: 0 }, // Số lượng tồn kho
  reservedQuantity: { type: Number, required: true, default: 0, min: 0 } // Số lượng đang được đặt trước/trong báo giá
}, { timestamps: true });

// Tạo một virtual property để tính tồn kho khả dụng
productSchema.virtual('availableStock').get(function() {
  return this.stockQuantity - this.reservedQuantity;
});

// Đảm bảo virtuals được bao gồm khi chuyển sang JSON hoặc Object
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });


module.exports = mongoose.model('Product', productSchema);