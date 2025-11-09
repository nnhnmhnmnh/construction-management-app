// routes/quotationRoutes.js
const express = require("express");
const router = express.Router();
const quotationController = require("../controllers/quotationController");

// router.post("/send", quotationController.exportAndSendQuotation);

// Tạo báo giá mới và lưu log và CSDL
router.post('/send', quotationController.createQuotation);

// Lấy lịch sử báo giá
router.get('/history', quotationController.getQuotationHistory);

module.exports = router;
