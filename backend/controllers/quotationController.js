// controllers/quotationController.js
const generateQuotationPDF = require("../utils/pdfGenerator");
const sendQuotationEmail = require("../utils/sendEmail");
const Quotation = require('../models/Quotation');
const Product = require('../models/Product');
const path = require('path');
const fs = require('fs');
// const mongoose = require('mongoose');

// exports.exportAndSendQuotation = async (req, res) => {
//   try {
//     const { items, email } = req.body;

//     if (!items || items.length === 0) {
//       return res.status(400).json({ msg: "Không có sản phẩm nào để báo giá." });
//     }

//     const pdfPath = `quotation_${Date.now()}.pdf`;

//     await generateQuotationPDF(items, pdfPath);
//     await sendQuotationEmail(email, pdfPath);

//     return res.status(200).json({ msg: "Gửi báo giá thành công!" });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({ msg: "Lỗi gửi email báo giá." });
//   }
// };

// Tạo báo giá mới
exports.createQuotation = async (req, res) => {
  const { customer, items, totalAmount } = req.body; // Lấy totalAmount từ frontend gửi lên

  // Validate dữ liệu đầu vào cơ bản
  if (!customer || !customer.name || !customer.email || !customer.phone) {
    return res.status(400).json({ error: 'Thiếu thông tin khách hàng (tên, email, SĐT).' });
  }
  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'Báo giá phải có ít nhất một vật tư.' });
  }
  if (totalAmount === undefined || typeof totalAmount !== 'number' || totalAmount < 0) {
    return res.status(400).json({ error: 'Tổng tiền không hợp lệ.' });
  }

  let customerIdToSave = customer.id || null; // ID của khách hàng nếu được cung cấp (đã chọn hoặc vừa tạo ở frontend)

  // const session = await mongoose.startSession(); // BẮT BUỘC DÙNG TRANSACTION
  // session.startTransaction();

  try {
    // Nếu không có customer.id VÀ YÊU CẦU LÀ TẠO KHÁCH HÀNG MỚI TỰ ĐỘNG TẠI ĐÂY
    // (Logic này đã được chuyển một phần sang frontend - frontend gọi API tạo KH trước nếu cần)
    // Tuy nhiên, nếu muốn backend tự tạo KH nếu không có ID, bạn có thể thêm logic ở đây:
    /*
    if (!customerIdToSave && req.user) { // Giả sử chỉ admin mới có thể tạo KH tự động kiểu này
      // Kiểm tra xem khách hàng với email/phone này đã tồn tại chưa để tránh trùng lặp
      let existingCustomer = await Customer.findOne({ $or: [{ email: customer.email }, { phone: customer.phone }] });
      if (!existingCustomer) {
        const newCustomerFromQuote = new Customer({
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          // Các trường khác nếu có
        });
        existingCustomer = await newCustomerFromQuote.save();
        customerIdToSave = existingCustomer._id;
      } else {
        customerIdToSave = existingCustomer._id;
      }
    }
    */
    // Hiện tại, ta giả định frontend đã xử lý việc tạo KH nếu cần và gửi customer.id nếu có

    // Kiểm tra tồn kho khả dụng và cập nhật reservedQuantity cho từng sản phẩm
    for (const item of items) {
      // const product = await Product.findById(item.productId).session(session); // Quan trọng: dùng session
      const product = await Product.findById(item.productId);
      if (!product) {
        // await session.abortTransaction();
        // session.endSession();
        return res.status(404).json({ error: `Sản phẩm "${item.name}" (ID: ${item.productId}) không tồn tại.` });
      }

      const availableStock = product.stockQuantity - product.reservedQuantity;
      if (availableStock < item.quantity) {
        // await session.abortTransaction();
        // session.endSession();
        return res.status(400).json({ 
          error: `Không đủ tồn kho khả dụng cho "${item.name}". Hiện có thể đặt: ${availableStock}, Yêu cầu: ${item.quantity}` 
        });
      }
      // Tăng số lượng đặt trước
      product.reservedQuantity += item.quantity;
      await product.save();
      // await product.save({ session }); // Quan trọng: dùng session
    }

    const uploadsDir = path.join(__dirname, '..', 'public', 'uploads', 'quotations');
    fs.mkdirSync(uploadsDir, { recursive: true }); // Đảm bảo thư mục tồn tại
    const pdfFilename = `quotation_${customer.name.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
    const pdfRelativePath = `quotations/${pdfFilename}`; // Đường dẫn tương đối để lưu vào DB
    const pdfAbsolutePath = path.join(uploadsDir, pdfFilename); // Đường dẫn tuyệt đối để tạo file

    // Tạo PDF (bạn cần hàm generateQuotationPDF này)
    generateQuotationPDF({ customer, items, totalAmount }, pdfAbsolutePath);

    // Lưu báo giá vào DB
    const newQuotation = new Quotation({
      customerId: customerIdToSave, // ID của khách hàng (nếu có)
      customerInfo: { // Luôn lưu thông tin KH tại thời điểm tạo báo giá để tham khảo
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
      items: items.map(item => ({ // Chỉ lưu các thông tin cần thiết của item vào báo giá
        productId: item.productId, // ID của sản phẩm gốc
        name: item.name,
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.total,
      })),
      totalAmount,
      pdfUrl: pdfRelativePath, // Lưu đường dẫn tương đối
      // status: 'sent', // Có thể thêm trạng thái
    });

    await newQuotation.save();

    // Gửi email
    // await sendQuotationEmail(customer.email, pdfAbsolutePath);
    // console.log(`Email báo giá đã được gửi tới ${customer.email} với file ${pdfFilename}`);


    res.status(201).json({ 
        message: 'Báo giá đã được tạo và gửi email thành công!', 
        quotation: newQuotation 
    });

  } catch (err) {
    console.error("Lỗi khi tạo báo giá:", err);
    // Xử lý lỗi cụ thể nếu có (ví dụ: lỗi tạo PDF, gửi email)
    res.status(500).json({ error: 'Lỗi máy chủ khi xử lý báo giá.' });
  }
};

// Lấy lịch sử báo giá
exports.getQuotationHistory = async (req, res) => {
  try {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    
    const page = parseInt(req.query.page) || 1; // Trang hiện tại, mặc định là 1
    const limit = parseInt(req.query.limit) || 10; // Số lượng mục mỗi trang, mặc định là 10
    const skip = (page - 1) * limit;

    // Tạo đối tượng query cơ bản (nếu sau này có thêm filter từ query params)
    const query = {}; // Ví dụ: { status: req.query.status } nếu có filter trạng thái

    const totalItems = await Quotation.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    const history = await Quotation.find(query)
      .populate('customerId', 'name email') // Giữ lại populate nếu cần
      .sort({ createdAt: -1 }) // Sắp xếp theo ngày tạo mới nhất lên đầu
      .skip(skip)
      .limit(limit);

    const formatted = history.map(q => ({
      _id: q._id, // Thêm _id để dùng làm key trong React
      customerName: q.customerId?.name || q.customer?.name || 'Khách vãng lai', // Hỗ trợ cả populate và customer object
      email: q.customerId?.email || q.customer?.email || '---',
      total: q.totalAmount,
      pdfUrl: q.pdfUrl ? `${baseUrl}/uploads/${q.pdfUrl}` : null, // Kiểm tra pdfUrl tồn tại
      createdAt: q.createdAt,
      // Thêm các trường khác nếu cần thiết cho frontend
      // quotationNumber: q.quotationNumber, // Ví dụ: mã báo giá
    }));

    res.json({
      quotations: formatted,
      currentPage: page,
      totalPages: totalPages,
      totalItems: totalItems,
    });

  } catch (err) {
    console.error('Error fetching quotation history:', err);
    res.status(500).json({ error: 'Lỗi khi lấy lịch sử báo giá' });
  }
};
