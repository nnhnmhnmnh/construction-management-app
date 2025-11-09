// utils/pdfGenerator.js
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

// --- Đường dẫn tới font ---
const fontPath = path.join(__dirname, '..', 'assets', 'fonts', 'Roboto-Regular.ttf');
const fontBoldPath = path.join(__dirname, '..', 'assets', 'fonts', 'Roboto-Bold.ttf');
const fontItalicPath = path.join(__dirname, '..', 'assets', 'fonts', 'Roboto-Italic.ttf');

// --- Hàm đọc số thành chữ (Bạn cần tự triển khai hoặc dùng thư viện) ---
// const numberToWords = (number) => { ... }; // Keep if needed, or remove if not used

const generateQuotationPDF = (data, outputPath) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const stream = fs.createWriteStream(outputPath);

    doc.pipe(stream);

    // --- Đăng ký font ---
    try {
      doc.registerFont('Roboto', fontPath);
      doc.registerFont('Roboto-Bold', fontBoldPath);
      doc.registerFont('Roboto-Italic', fontItalicPath);
      doc.font('Roboto');
    } catch (fontError) {
      console.warn("Lỗi font Roboto, sử dụng font mặc định:", fontError.message);
    }

    const pageW = doc.page.width;
    const margin = 40;
    const contentW = pageW - margin * 2;

    // --- Header ---
    const Y_START_MARGIN = 40;
    const LOGO_WIDTH = 80;
    const LOGO_HEIGHT = 80; // Assume logo height for layout purposes
    const LOGO_TEXT_SPACING = 10;

    // Draw Logo
    try {
        doc.image(path.join(__dirname, '..', 'assets', 'images', 'logo.png'), margin, Y_START_MARGIN, {
            width: LOGO_WIDTH,
            height: LOGO_HEIGHT,
        });
    } catch (e) {
        console.warn("Lỗi tải logo:", e.message, "- Đảm bảo file logo.png tồn tại trong assets/images/");
        // Draw a placeholder if logo fails
        doc.rect(margin, Y_START_MARGIN, LOGO_WIDTH, LOGO_HEIGHT).stroke();
        doc.fontSize(8).text('Logo', margin + 5, Y_START_MARGIN + LOGO_HEIGHT/2 - 5, {width: LOGO_WIDTH - 10, align: 'center'});
    }

    const logoEndX = margin + LOGO_WIDTH;
    const logoEndY = Y_START_MARGIN + LOGO_HEIGHT;

    const companyInfoTextStartX = logoEndX + LOGO_TEXT_SPACING;
    const companyInfoSectionWidthRatio = 0.6; // Left part for company info takes 60%
    const companyInfoSectionWidth = contentW * companyInfoSectionWidthRatio;
    // Effective width for company name text next to logo
    const companyNameEffectiveWidth = companyInfoSectionWidth - (companyInfoTextStartX - margin);

    const nationalInfoSectionX = margin + companyInfoSectionWidth;
    const nationalInfoSectionWidth = contentW * (1 - companyInfoSectionWidthRatio); // Right part for national info

    let headerCurrentY = Y_START_MARGIN;

    // Line 1: Company Name (left of logo) & National Name (right column)
    doc.font('Roboto-Bold').fontSize(11).text(
        data.company && data.company.name ? data.company.name : 'CÔNG TY TNHH ĐẦU TƯ KINH DOANH VÀ DỊCH VỤ PHÚ QUÝ',
        companyInfoTextStartX,
        headerCurrentY,
        { width: companyNameEffectiveWidth }
    );
    let y1_left = doc.y;

    doc.font('Roboto-Bold').fontSize(11).text(
        'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
        nationalInfoSectionX,
        headerCurrentY,
        { width: nationalInfoSectionWidth, align: 'center' }
    );
    let y1_right = doc.y;
    headerCurrentY = Math.max(y1_left, y1_right) + 2; // Move Y below the taller of the two

    // Line 2: Company Details (MST, Address, Phone) & National Motto/Date
    let leftColCurrentY = headerCurrentY;
    doc.font('Roboto').fontSize(9);
    doc.text('MST: 0315460755', companyInfoTextStartX, leftColCurrentY, { width: companyNameEffectiveWidth });
    leftColCurrentY = doc.y;
    doc.text('Địa chỉ: 388/13 Bình Thành, P. Bình Hưng Hòa B, Q. Bình Tân, TP. HCM', companyInfoTextStartX, leftColCurrentY, { width: companyNameEffectiveWidth });
    leftColCurrentY = doc.y;
    doc.text('Điện thoại: 0799 745 799', companyInfoTextStartX, leftColCurrentY, { width: companyNameEffectiveWidth });
    const finalLeftColY = doc.y;

    let rightColCurrentY = headerCurrentY;
    doc.font('Roboto-Bold').fontSize(9).text('Độc lập - Tự do - Hạnh phúc', nationalInfoSectionX, rightColCurrentY, { width: nationalInfoSectionWidth, align: 'center' });
    rightColCurrentY = doc.y; // Y position *after* the text, for the underline

    // Underline for Motto (centered under the motto text)
    const mottoText = 'Độc lập - Tự do - Hạnh phúc';
    doc.font('Roboto-Bold').fontSize(9); // Ensure font is set for widthOfString
    const mottoTextWidth = doc.widthOfString(mottoText);
    const mottoLineXStart = nationalInfoSectionX + (nationalInfoSectionWidth - mottoTextWidth) / 2;
    doc.lineWidth(0.5).moveTo(mottoLineXStart, rightColCurrentY).lineTo(mottoLineXStart + mottoTextWidth, rightColCurrentY).stroke();
    rightColCurrentY += 3; // Small space after underline

    // Date below Motto
    // const currentDateString = `Tp. Hồ Chí Minh, ngày ${new Date().getDate()} tháng ${new Date().getMonth() + 1} năm ${new Date().getFullYear()}`;
    const currentDateString = `Tp. Hồ Chí Minh, ngày 10 tháng 4 năm ${new Date().getFullYear()}`;
    doc.font('Roboto-Italic').fontSize(9).text(currentDateString, nationalInfoSectionX, rightColCurrentY, { width: nationalInfoSectionWidth, align: 'center' });
    const finalRightColY = doc.y;

    // Set current doc.y to be below all header content (logo and text columns)
    doc.y = Math.max(finalLeftColY, finalRightColY, logoEndY) + 15; // Add padding

    // --- Tiêu đề Báo giá ---
    doc.font('Roboto-Bold').fontSize(16).text('BẢNG BÁO GIÁ VẬT LIỆU', margin, doc.y, { align: 'center' });
    doc.moveDown(1.5);

    // --- THÔNG TIN KHÁCH HÀNG ---
    doc.font('Roboto-Bold').fontSize(10).text('THÔNG TIN KHÁCH HÀNG', margin, doc.y);
    doc.moveDown(0.5);
    
    let customerInfoCurrentY = doc.y;
    const customerInfoIndent = margin + 5; // Slight indent for info lines
    const lineSpacing = 15;

    doc.font('Roboto').fontSize(9);
    doc.text(`Tên khách hàng: ${data.customer && data.customer.name ? data.customer.name : 'N/A'}`, customerInfoIndent, customerInfoCurrentY);
    customerInfoCurrentY += lineSpacing;
    doc.text(`Email: ${data.customer && data.customer.email ? data.customer.email : 'N/A'}`, customerInfoIndent, customerInfoCurrentY);
    customerInfoCurrentY += lineSpacing;
    doc.text(`Số điện thoại: ${data.customer && data.customer.phone ? data.customer.phone : 'N/A'}`, customerInfoIndent, customerInfoCurrentY);
    customerInfoCurrentY += lineSpacing;
    
    doc.y = customerInfoCurrentY + lineSpacing; // Update global doc.y
    doc.moveDown(1);

    // --- Bảng Chi tiết ---
    const tableTop = doc.y;
    const sttX = margin;
    const nameX = sttX + 45;
    const unitX = nameX + 200; // Adjusted from original, check width if necessary
    const qtyX = unitX + 50;
    const priceX = qtyX + 55;
    const totalX = priceX + 80;

    // Vẽ header bảng
    doc.font('Roboto-Bold').fontSize(9);
    const headerHeight = 25;
    const headerTextY = tableTop + (headerHeight - doc.currentLineHeight()) / 2 + 2; // Vertically center text in header

    doc.text("STT", sttX + 5, headerTextY, {width: (nameX-sttX) - 10, align: 'center'});
    doc.text("TÊN VL/TB", nameX + 5, headerTextY, {width: (unitX-nameX) -10});
    doc.text("ĐƠN VỊ", unitX + 5, headerTextY, {width: (qtyX-unitX)-10, align: 'center'});
    doc.text("SỐ LƯỢNG", qtyX + 5, headerTextY, { width: (priceX-qtyX)-10, align: 'center'});
    doc.text("ĐƠN GIÁ", priceX + 5, headerTextY, { width: (totalX-priceX)-10, align: 'center'});
    doc.text("THÀNH TIỀN", totalX + 5, headerTextY, { width: (contentW - (totalX-margin))-10, align: 'center'});
    
    doc.rect(margin, tableTop, contentW, headerHeight).stroke(); // Khung header
    // Kẻ cột header
    doc.moveTo(nameX, tableTop).lineTo(nameX, tableTop + headerHeight).stroke();
    doc.moveTo(unitX, tableTop).lineTo(unitX, tableTop + headerHeight).stroke();
    doc.moveTo(qtyX, tableTop).lineTo(qtyX, tableTop + headerHeight).stroke();
    doc.moveTo(priceX, tableTop).lineTo(priceX, tableTop + headerHeight).stroke();
    doc.moveTo(totalX, tableTop).lineTo(totalX, tableTop + headerHeight).stroke();

    // Vẽ nội dung bảng
    doc.font('Roboto').fontSize(9);
    let currentTableY = tableTop + headerHeight;
    const rowHeight = 20; 

    data.items.forEach((item, index) => {
        if (currentTableY + rowHeight > doc.page.height - margin - rowHeight) { // Check space for at least one more row + footer
            doc.addPage();
            currentTableY = margin; // Reset Y to top margin
            // Optionally, redraw table header on new page
            doc.font('Roboto-Bold').fontSize(9);
            doc.text("STT", sttX + 5, currentTableY + 5); /* ... and other headers ... */
            doc.rect(margin, currentTableY, contentW, headerHeight).stroke(); /* ... and lines ... */
            currentTableY += headerHeight;
            doc.font('Roboto').fontSize(9);
        }

        const itemTextY = currentTableY + (rowHeight - doc.currentLineHeight())/2 + 2;
        const amount = (item.unitPrice || 0) * (item.quantity || 0);
        doc.text(`${index + 1}`, sttX + 5, itemTextY, { width: (nameX-sttX)-10, align: 'center' });
        doc.text(item.name || '---', nameX + 5, itemTextY, { width: (unitX-nameX)-10 });
        doc.text(item.unit || '---', unitX + 5, itemTextY, { width: (qtyX-unitX)-10, align: 'center' });
        doc.text(`${item.quantity || 0}`, qtyX + 5, itemTextY, { width: (priceX-qtyX)-10, align: 'right' });
        doc.text(`${(item.unitPrice || 0).toLocaleString('vi-VN')}`, priceX + 5, itemTextY, { width: (totalX-priceX)-10, align: 'right' });
        doc.text(`${amount.toLocaleString('vi-VN')}`, totalX + 5, itemTextY, { width: (contentW - (totalX-margin))-10, align: 'right' });
        
        doc.rect(margin, currentTableY, contentW, rowHeight).stroke();
        doc.moveTo(nameX, currentTableY).lineTo(nameX, currentTableY + rowHeight).stroke();
        doc.moveTo(unitX, currentTableY).lineTo(unitX, currentTableY + rowHeight).stroke();
        doc.moveTo(qtyX, currentTableY).lineTo(qtyX, currentTableY + rowHeight).stroke();
        doc.moveTo(priceX, currentTableY).lineTo(priceX, currentTableY + rowHeight).stroke();
        doc.moveTo(totalX, currentTableY).lineTo(totalX, currentTableY + rowHeight).stroke();

        currentTableY += rowHeight;
    });

    // --- Tổng cộng ---
    const summaryRowHeight = 25;
    let summaryTextY = currentTableY + (summaryRowHeight - doc.currentLineHeight()) / 2 + 2;

    doc.font('Roboto-Bold').fontSize(10);
    // doc.text('CÔNG VÀ VẬT TƯ', nameX + 5, summaryTextY, { width: (totalX - nameX) - 10 }); // Span multiple columns
    // doc.text(`${(data.totalAmount || 0).toLocaleString('vi-VN')}`, totalX + 5, summaryTextY, { width: (contentW - (totalX-margin))-10, align: 'right' });
    // doc.rect(margin, currentTableY, contentW, summaryRowHeight).stroke();
    // currentTableY += summaryRowHeight;
    // summaryTextY = currentTableY + (summaryRowHeight - doc.currentLineHeight()) / 2 + 2;

    // Total (if different from "CÔNG VÀ VẬT TƯ", e.g. after VAT)
    doc.text('TỔNG CỘNG', nameX + 5, summaryTextY, { width: (totalX - nameX) - 10 });
    doc.text(`${(data.totalAmount || 0).toLocaleString('vi-VN')}`, totalX + 5, summaryTextY, { width: (contentW - (totalX-margin))-10, align: 'right' });
    doc.rect(margin, currentTableY, contentW, summaryRowHeight).stroke();
    currentTableY += summaryRowHeight;
    
    doc.y = currentTableY; // Update doc.y to after the table.

    // --- Ghi chú & Chữ ký ---
    let bottomSectionY = doc.y + 10; // Add some space after the table
    if (bottomSectionY + 80 > doc.page.height - margin) { // Check if notes and signature fit
        doc.addPage();
        bottomSectionY = margin;
    }
    doc.y = bottomSectionY;

    const notesX = margin;
    // const notesWidth = contentW / 2 - 10; // Notes take left half
    
    doc.font('Roboto-Italic').fontSize(8);
    doc.text('Ghi chú:', notesX, doc.y);
    const notesListY = doc.y;
    doc.font('Roboto-Italic').fontSize(8).list([
        'Báo giá này có giá trị trong 15 ngày kể từ ngày phát hành.',
        'Giá trên chưa bao gồm thuế VAT.',
      ], notesX + 5, notesListY, { indent: 5, bulletRadius: 1.5 }); // Using small bullet for list items
    // const notesEndY = doc.y;

    // const signatureColX = margin + contentW / 2 + 10; // Signature on the right half
    // const signatureColWidth = contentW / 2 - 10;
    // let signatureColY = bottomSectionY; // Align top of signature column with top of "Ghi chú:"

    // doc.font('Roboto-Bold').fontSize(10).text('ĐẠI DIỆN ĐƠN VỊ SỬA CHỮA', signatureColX, signatureColY, { align: 'center', width: signatureColWidth });
    // // Calculate Y for company name below signature space
    // const representativeTitleHeight = doc.font('Roboto-Bold').fontSize(10).heightOfString('ĐẠI DIỆN ĐƠN VỊ SỬA CHỮA');
    // signatureColY += representativeTitleHeight + 35; // Add space for actual signature (35 points)
    
    // doc.font('Roboto-Bold').fontSize(10).text(
    //     data.company && data.company.name ? data.company.name : 'CÔNG TY TNHH ĐẦU TƯ KINH DOANH VÀ DỊCH VỤ PHÚ QUÝ',
    //     signatureColX,
    //     signatureColY,
    //     { align: 'center', width: signatureColWidth }
    // );
    // const signatureBlockEndY = doc.y;

    // Ensure page ends below the taller of notes block or signature block
    // doc.y = Math.max(notesEndY, signatureBlockEndY);

    // --- Hoàn tất ---
    doc.end();

    stream.on("finish", () => { resolve(outputPath); });
    stream.on("error", (err) => { reject(err); });
  });
};

module.exports = generateQuotationPDF;