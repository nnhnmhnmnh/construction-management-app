// utils/emailService.js
const nodemailer = require("nodemailer");
const path = require("path"); // Để lấy tên file từ đường dẫn

const sendQuotationEmail = async (toEmail, pdfAbsolutePath) => {
  // Kiểm tra các biến môi trường
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error("Thiếu thông tin cấu hình email (EMAIL_USER, EMAIL_PASS).");
    throw new Error("Lỗi cấu hình dịch vụ email.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Mật khẩu ứng dụng cho Gmail
    },
    // Thêm các tùy chọn khác nếu cần, ví dụ secure, tls cho các mail server khác
  });

  const mailOptions = {
    from: `"Công ty TNHH đầu tư kinh doanh và dịch vụ Phú Quý" <${process.env.EMAIL_USER}>`, // Tên hiển thị người gửi
    to: toEmail, // Danh sách người nhận, có thể là string hoặc array
    subject: "PHÚ QUÝ_Báo giá vật tư", // Tiêu đề email
    text: "Kính gửi Quý Khách Hàng,\n\nChúng tôi xin gửi kèm báo giá chi tiết theo yêu cầu.\n\nTrân trọng,\nCông ty Phú Quý", // Nội dung text thuần
    html: `<p>Kính gửi Quý Khách Hàng,</p><p>Chúng tôi xin gửi kèm báo giá chi tiết theo yêu cầu.</p><p>Trân trọng,<br/><b>Công ty Phú Quý</b></p>`, // Nội dung HTML
    attachments: [],
  };

  if (pdfAbsolutePath) {
    mailOptions.attachments.push({
      filename: path.basename(pdfAbsolutePath), // Chỉ lấy tên file, ví dụ: "quotation_123.pdf"
      path: pdfAbsolutePath,
      contentType: 'application/pdf'
    });
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email đã gửi tới ${toEmail}: ${info.messageId}`);
    return info; // Trả về thông tin gửi mail nếu cần
  } catch (error) {
    console.error(`Lỗi khi gửi email tới ${toEmail}:`, error);
    // Ghi log lỗi chi tiết hơn nếu cần
    throw new Error(`Không thể gửi email báo giá. Lỗi: ${error.message}`); // Ném lỗi để controller bắt
  }
};

module.exports = sendQuotationEmail;