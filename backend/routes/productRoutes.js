const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const verifyToken = require('../middleware/verifyToken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// --- Cấu hình Multer ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '..', 'public', 'uploads', 'products'); // Tạo thư mục nếu chưa có
    fs.mkdirSync(uploadPath, { recursive: true }); // Đảm bảo thư mục tồn tại
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Tạo tên file duy nhất: fieldname-timestamp.extension
    cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Chỉ chấp nhận file ảnh
  if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png' || file.mimetype === 'image/gif' || file.mimetype === 'image/webp') {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file ảnh (JPEG, PNG, GIF, WEBP)!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 1024 * 1024 * 5 // Giới hạn 5MB
  },
  fileFilter: fileFilter
});
// --- Kết thúc cấu hình Multer ---

// API GET - Lấy danh sách sản phẩm (CÓ PHÂN TRANG)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const searchTerm = req.query.search || '';
    const query = {};
    if (searchTerm) {
      query.name = { $regex: searchTerm, $options: 'i' };
    }

    const totalItems = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    // Chuyển đổi imageUrl thành URL đầy đủ nếu cần (ví dụ nếu frontend cần URL tuyệt đối)
    // const baseUrl = `${req.protocol}://${req.get('host')}`;
    // const productsWithFullImageUrls = products.map(p => ({
    //   ...p.toObject(), // Chuyển Mongoose document thành plain object
    //   imageUrl: p.imageUrl ? `${baseUrl}/uploads/products/${path.basename(p.imageUrl)}` : null
    // }));

    res.json({
      products: products, // hoặc productsWithFullImageUrls
      currentPage: page,
      totalPages,
      totalItems
    });
  } catch (err) {
    console.error("Error fetching products:", err);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách sản phẩm' });
  }
});

// API POST - Thêm mới sản phẩm
// Sử dụng upload.single('productImage') để xử lý file có fieldname là 'productImage'
router.post('/', verifyToken, upload.single('productImage'), async (req, res) => {
  try {
    const { name, unit, price, stockQuantity } = req.body;

    if (!name || !unit || price === undefined || stockQuantity === undefined) {
      // Nếu có file đã upload nhưng lỗi validation, cần xóa file đó đi
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ error: 'Tên, đơn vị và giá và số lượng tồn là bắt buộc.' });
    }
    const priceNumber = parseFloat(price);
    const stockNumer = parseInt(stockQuantity, 10);

    if (isNaN(priceNumber) || priceNumber < 0 || isNaN(stockNumer) || stockNumer < 0) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ error: 'Giá và số lượng tồn phải là số không âm.' });
    }

    const newProductData = {
      name,
      unit,
      price: priceNumber,
      stockQuantity: stockNumer
    };

    if (req.file) {
      // Lưu chỉ tên file, hoặc đường dẫn tương đối từ thư mục uploads
      newProductData.imageUrl = `products/${req.file.filename}`; // Ví dụ: 'products/productImage-1678886400000.jpg'
    }

    const product = new Product(newProductData);
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    console.error("Error adding product:", err);
    if (req.file) { // Xóa file nếu có lỗi xảy ra sau khi upload
        fs.unlinkSync(req.file.path);
    }
    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    // Xử lý lỗi từ multer (ví dụ: file quá lớn)
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: `Lỗi Multer: ${err.message}` });
    }
    if (err.message && err.message.includes('Chỉ chấp nhận file ảnh')) { // Lỗi từ fileFilter
        return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Lỗi khi thêm sản phẩm' });
  }
});

// Update product (protected)
router.put('/:id', verifyToken, upload.single('productImage'), async (req, res) => {
  const { id } = req.params;
  const { name, unit, price, stockQuantity, removeCurrentImage } = req.body; // Thêm removeCurrentImage

  try {
    const productToUpdate = await Product.findById(id);
    if (!productToUpdate) {
      if (req.file) fs.unlinkSync(req.file.path); // Xóa file mới upload nếu sản phẩm không tồn tại
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (unit !== undefined) updateData.unit = unit.trim();
    
    if (price !== undefined) {
      const priceNumber = parseFloat(price);
      if (isNaN(priceNumber) || priceNumber < 0) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: 'Giá không hợp lệ.' });
      }
      updateData.price = priceNumber;
    }

    if (stockQuantity !== undefined) {
      const stockNum = parseInt(stockQuantity, 10);
      if (isNaN(stockNum) || stockNum < 0) return res.status(400).json({ error: 'Số lượng tồn không hợp lệ.' });
      updateData.stockQuantity = stockNum;
    }

    let oldImagePath = null;
    if (req.file) { // Nếu có ảnh mới được upload
      if (productToUpdate.imageUrl) { // Lưu đường dẫn ảnh cũ để xóa
        oldImagePath = path.join(__dirname, '..', 'public', 'uploads', productToUpdate.imageUrl);
      }
      updateData.imageUrl = `products/${req.file.filename}`;
    } else if (removeCurrentImage === 'true' && productToUpdate.imageUrl) {
      // Nếu người dùng muốn xóa ảnh hiện tại và không upload ảnh mới
      oldImagePath = path.join(__dirname, '..', 'public', 'uploads', productToUpdate.imageUrl);
      updateData.imageUrl = null; // Hoặc "" tùy theo cách bạn muốn xử lý
    }


    const updatedProduct = await Product.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });

    // Xóa ảnh cũ sau khi cập nhật thành công và có ảnh mới hoặc yêu cầu xóa
    if (oldImagePath && (req.file || removeCurrentImage === 'true')) {
      fs.unlink(oldImagePath, (err) => {
        if (err) console.error("Lỗi khi xóa ảnh cũ:", oldImagePath, err);
      });
    }
    
    res.json(updatedProduct);
  } catch (err) {
    console.error(`Error updating product ${id}:`, err);
    if (req.file) fs.unlinkSync(req.file.path); // Xóa file mới upload nếu có lỗi

    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    if (err.name === 'CastError' && err.path === '_id') return res.status(400).json({ error: 'ID sản phẩm không hợp lệ.' });
    if (err instanceof multer.MulterError) return res.status(400).json({ error: `Lỗi Multer: ${err.message}` });
    if (err.message && err.message.includes('Chỉ chấp nhận file ảnh')) return res.status(400).json({ error: err.message });
    res.status(500).json({ error: 'Lỗi khi cập nhật sản phẩm' });
  }
});

// Delete product (protected)
router.delete('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    const productToDelete = await Product.findById(id);
    if (!productToDelete) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm để xóa' });
    }

    // Xóa ảnh nếu có
    if (productToDelete.imageUrl) {
      const imagePath = path.join(__dirname, '..', 'public', 'uploads', productToDelete.imageUrl);
      fs.unlink(imagePath, (err) => { // Sử dụng unlink không đồng bộ, không cần await
        if (err) console.error("Lỗi khi xóa file ảnh của sản phẩm:", imagePath, err);
      });
    }

    await Product.findByIdAndDelete(id);
    res.json({ message: 'Sản phẩm đã được xóa thành công' });
  } catch (err) {
    console.error(`Error deleting product ${id}:`, err);
    if (err.name === 'CastError' && err.path === '_id') return res.status(400).json({ error: 'ID sản phẩm không hợp lệ.' });
    res.status(500).json({ error: 'Lỗi khi xóa sản phẩm' });
  }
});

module.exports = router;
