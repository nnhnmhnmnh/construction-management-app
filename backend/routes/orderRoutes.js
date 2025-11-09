const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Quotation = require('../models/Quotation');
const Product = require('../models/Product');
const OrderHistory = require('../models/OrderHistory');
const Customer = require('../models/Customer');
const dayjs = require('dayjs');
// const { v4: uuidv4 } = require('uuid');

// GET: Lấy danh sách đơn hàng có phân trang, lọc theo status
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status = '', 
      search = '', // Thêm query tìm kiếm
      deliveryDateStart, // Thêm filter cho lịch
      deliveryDateEnd,   // Thêm filter cho lịch
    } = req.query;

    const filter = {};

    if (status) {
      filter.status = status;
    }

    // Logic tìm kiếm: tìm theo mã đơn hoặc tên khách hàng
    if (search) {
      filter.$or = [
        { orderCode: { $regex: search, $options: 'i' } },
        { 'customerInfo.name': { $regex: search, $options: 'i' } }
      ];
    }

    // Logic lọc theo ngày giao hàng dự kiến (cho trang Lịch)
    if (deliveryDateStart && deliveryDateEnd) {
      filter.expectedDeliveryDate = {
        $gte: new Date(deliveryDateStart),
        $lte: new Date(deliveryDateEnd)
      };
    }
    
    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ total, orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
});

// === ROUTE MỚI: GET /dashboard - Cung cấp dữ liệu cho trang Dashboard ===
router.get('/dashboard', async (req, res) => {
  try {
    const { range = 'thisMonth' } = req.query;

    let startDate, endDate = new Date();

    switch (range) {
      case 'today':
        startDate = dayjs().startOf('day').toDate();
        break;
      case 'thisWeek':
        startDate = dayjs().startOf('week').toDate();
        break;
      case 'last30days':
        startDate = dayjs().subtract(30, 'days').startOf('day').toDate();
        break;
      case 'thisMonth':
      default:
        startDate = dayjs().startOf('month').toDate();
        break;
    }

    const filter = {
      createdAt: {
        $gte: startDate,
        $lte: endDate,
      }
    };
    
    const orders = await Order.find(filter);

    const totalRevenue = orders
      .filter(o => o.status !== 'Đã hủy')
      .reduce((sum, order) => sum + order.totalAmount, 0);

    res.json({
      orders,
      totalRevenue
    });

  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
});

// Xác nhận báo giá thành đơn hàng
router.post('/confirmQuotation/:quotationId', async (req, res) => {
  try {
    const { quotationId } = req.params;
    // const { shippingAddress, expectedDeliveryDate } = req.body;

    const quotation = await Quotation.findById(quotationId).populate('items.productId');
    if (!quotation) return res.status(404).json({ message: 'Quotation not found' });

    const customer = await Customer.findById(quotation.customerId);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // Cập nhật tồn kho
    for (const item of quotation.items) {
      const product = await Product.findById(item.productId);
      if (!product) continue;
      product.stockQuantity -= item.quantity;
      product.reservedQuantity -= item.quantity;
      await product.save();
    }

    // Tạo đơn hàng mới
    const newOrder = new Order({
    //   orderCode: `ORD-${uuidv4().split('-')[0].toUpperCase()}`,
      quotationId,
      customerId: quotation.customerId,
      customerInfo: {
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address
      },
      shippingAddress: customer.address,
    //   expectedDeliveryDate,
      items: quotation.items.map(item => ({
        productId: item.productId._id,
        productName: item.productId.name,
        // unit: item.productId.unit,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.total
      })),
      totalAmount: quotation.totalAmount
    });

    await newOrder.save();

    // Lưu lịch sử đơn hàng
    await OrderHistory.create({
      orderId: newOrder._id,
      action: 'Tạo đơn hàng từ báo giá',
      notes: 'Đơn hàng đã được xác nhận từ báo giá.'
    });

    // Cập nhật trạng thái báo giá
    quotation.status = 'Đã xác nhận đơn hàng';
    await quotation.save();

    res.status(201).json(newOrder);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Cập nhật trạng thái, ngày giao, ghi chú
router.put('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const updateFields = req.body;

    const allowedFields = [
      'shippingAddress',
      'paymentStatus',
      'actualDeliveryDate',
      'expectedDeliveryDate',
      'notes',
      'status'
    ];
    const dateFields = ['actualDeliveryDate', 'expectedDeliveryDate'];

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const changes = allowedFields.reduce((acc, key) => {
      if (!(key in updateFields)) return acc;

      const oldVal = order[key];
      const newVal = updateFields[key];

      const isDate = dateFields.includes(key);
      const changed = isDate
        ? new Date(oldVal).getTime() !== new Date(newVal).getTime()
        : oldVal !== newVal;

      if (changed) {
        acc.push({
          field: key,
          oldValue: isDate ? oldVal?.toISOString().slice(0, 10) : oldVal,
          newValue: isDate ? (typeof newVal === 'string' ? newVal : new Date(newVal).toISOString().slice(0, 10)) : newVal
        });
        order[key] = isDate ? new Date(newVal) : newVal;
      }
      return acc;
    }, []);

    await order.save();

    if (changes.length) {
      const singleFieldActions = {
        status: 'Cập nhật trạng thái đơn hàng',
        paymentStatus: 'Cập nhật trạng thái thanh toán',
        shippingAddress: 'Cập nhật địa chỉ giao hàng',
        actualDeliveryDate: 'Cập nhật ngày giao hàng',
        expectedDeliveryDate: 'Cập nhật ngày giao hàng',
        notes: 'Cập nhật ghi chú đơn hàng'
      };

      const action = changes.length === 1
        ? (singleFieldActions[changes[0].field] || 'Cập nhật đơn hàng')
        : 'Cập nhật nhiều thông tin đơn hàng';

      await OrderHistory.create({
        orderId: order._id,
        action,
        changes,
        notes: updateFields.notes || ''
      });
    }

    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET: Chi tiết đơn hàng
// router.get('/:orderId', async (req, res) => {
//   try {
//     const order = await Order.findById(req.params.orderId);
//     console.log(order);
//     if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
//     res.json(order);
//   } catch (err) {
//     res.status(500).json({ message: 'Lỗi server khi lấy chi tiết đơn hàng.' });
//   }
// });
router.get('/:orderId', async (req, res) => {
  try {
    const orderId = req.params.orderId;

    // Lấy chi tiết đơn hàng, populate customer, quotation và sản phẩm
    const order = await Order.findById(orderId)
      .populate('customerId', 'name email phone address')
      .populate('quotationId')
      .populate('items.productId', 'name unit price'); // nếu Product có các field này

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    }

    // Lấy lịch sử đơn hàng
    const history = await OrderHistory.find({ orderId })
      .sort({ timestamp: -1 });

    // Trả về cả đơn hàng và lịch sử
    res.json({
      order,
      history
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi server khi lấy chi tiết đơn hàng.' });
  }
});

// Lấy lịch sử đơn hàng
router.get('/:orderId/history', async (req, res) => {
  try {
    const histories = await OrderHistory.find({ orderId: req.params.orderId }).sort({ timestamp: -1 });
    res.json(histories);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
