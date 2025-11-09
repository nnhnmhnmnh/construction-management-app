// routes/customers.js
const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer'); // Đảm bảo model Customer đã có {timestamps: true}
const verifyToken = require('../middleware/verifyToken'); // Giả sử các route cần bảo vệ

// Lấy tất cả khách hàng (CÓ PHÂN TRANG VÀ TÌM KIẾM)
router.get('/', verifyToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const searchTerm = req.query.search || '';
    
    const query = {};
    if (searchTerm) {
      const regex = new RegExp(searchTerm, 'i'); // Tìm kiếm không phân biệt chữ hoa/thường
      query.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const totalItems = await Customer.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);
    const customers = await Customer.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit);
    
    res.json({ customers, currentPage: page, totalPages, totalItems });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi máy chủ khi lấy khách hàng' });
  }
});

// Thêm khách hàng mới
router.post('/', verifyToken, async (req, res) => {
  const { name, email, phone } = req.body;
  if (!name || !email || !phone) return res.status(400).json({ error: 'Vui lòng cung cấp đủ tên, email, và số điện thoại.' });
  
  try {
    // Kiểm tra email hoặc phone đã tồn tại chưa (tùy chọn, nhưng nên có)
    // const existingCustomer = await Customer.findOne({ $or: [{ email }, { phone }] });
    // if (existingCustomer) return res.status(409).json({ error: 'Email hoặc số điện thoại đã được sử dụng.' });

    const newCustomer = new Customer({ name, email, phone });
    await newCustomer.save();
    res.status(201).json(newCustomer);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Email hoặc số điện thoại đã tồn tại (unique constraint).' }); // Nếu có unique index
    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    res.status(500).json({ error: 'Lỗi máy chủ khi tạo khách hàng' });
  }
});

// Cập nhật khách hàng
router.put("/:id", verifyToken, async (req, res) => {
  const { name, email, phone } = req.body;
  // Không cần kiểm tra thiếu thông tin ở đây, vì người dùng có thể chỉ muốn cập nhật 1 trường
  // Validation nên nằm ở model hoặc kiểm tra cụ thể hơn nếu cần
  
  try {
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    
    if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ error: 'Không có thông tin nào được cung cấp để cập nhật.' });
    }

    const updated = await Customer.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: "Không tìm thấy khách hàng." });
    res.json(updated);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Email hoặc số điện thoại cập nhật đã tồn tại.' });
    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    if (err.name === 'CastError') return res.status(400).json({ error: 'ID khách hàng không hợp lệ.' });
    res.status(500).json({ error: "Lỗi máy chủ khi cập nhật khách hàng" });
  }
});

// Xóa khách hàng
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const deleted = await Customer.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Không tìm thấy khách hàng." });
    res.json({ message: "Xóa khách hàng thành công." });
  } catch (err) {
    if (err.name === 'CastError') return res.status(400).json({ error: 'ID khách hàng không hợp lệ.' });
    res.status(500).json({ error: "Lỗi máy chủ khi xóa khách hàng" });
  }
});

module.exports = router;