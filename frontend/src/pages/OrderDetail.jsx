// src/components/OrderDetail.jsx
import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import {
  XMarkIcon,
  UserCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  ChatBubbleLeftEllipsisIcon,
  PencilSquareIcon,
  ClockIcon,
  CheckCircleIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';

const API_URL = process.env.REACT_APP_API_URL;

// Một component nhỏ để hiển thị thông tin với icon
const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3">
    <Icon className="h-5 w-5 text-slate-500 mt-1 flex-shrink-0" />
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="font-medium text-slate-800">{value || 'Chưa có thông tin'}</p>
    </div>
  </div>
);

// Component hiển thị Timeline lịch sử
const HistoryTimeline = ({ history }) => {
  const getHistoryIcon = (action) => {
    if (action.toLowerCase().includes('tạo')) return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
    if (action.toLowerCase().includes('cập nhật')) return <PencilSquareIcon className="h-5 w-5 text-blue-500" />;
    return <ClockIcon className="h-5 w-5 text-slate-500" />;
  };

  return (
    <div className="flow-root">
      <ul role="list" className="-mb-8">
        {history.map((event, eventIdx) => (
          <li key={event._id}>
            <div className="relative pb-8">
              {eventIdx !== history.length - 1 ? (
                <span className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true" />
              ) : null}
              <div className="relative flex space-x-3 items-start">
                <div>
                  <span className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center ring-4 ring-white">
                    {getHistoryIcon(event.action)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800">{event.action}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    bởi <span className="font-medium">{event.user || 'Hệ thống'}</span> lúc {new Date(event.timestamp).toLocaleString('vi-VN')}
                  </p>
                  {event.changes?.length > 0 && (
                     <div className="text-sm mt-2 p-3 bg-slate-50 rounded-md border border-slate-200">
                       <p className="font-medium mb-1">Chi tiết thay đổi:</p>
                        <ul className="space-y-1">
                          {event.changes.map((c, idx) => (
                            <li key={idx} className="text-xs">
                              <span className="font-semibold text-slate-600 capitalize">{c.field.replace(/([A-Z])/g, ' $1')}:</span>{' '}
                              <span className="text-red-600 line-through">{c.oldValue || 'trống'}</span> →{' '}
                              <span className="text-green-700 font-bold">{c.newValue || 'trống'}</span>
                            </li>
                          ))}
                        </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};


const OrderDetail = ({ orderId, onClose }) => {
  const [order, setOrder] = useState(null);
  const [editedOrder, setEditedOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`${API_URL}/api/orders/${orderId}`);
        setOrder(response.data.order);
        // Clone sâu hơn để tránh thay đổi object lồng nhau
        setEditedOrder(JSON.parse(JSON.stringify(response.data.order))); 
        setHistory(response.data.history);
      } catch (error) {
        console.error('Error fetching order details:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrderDetails();
  }, [orderId]);

  const handleChange = (field, value) => {
    setEditedOrder(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/api/orders/${orderId}`, editedOrder);
      // Có thể fetch lại dữ liệu để đảm bảo đồng bộ, hoặc chỉ cập nhật state
      const response = await axios.get(`${API_URL}/api/orders/${orderId}`);
      setOrder(response.data.order);
      setEditedOrder(JSON.parse(JSON.stringify(response.data.order)));
      setHistory(response.data.history);
      // Thay alert bằng một toast notification sẽ chuyên nghiệp hơn
      alert('Cập nhật thành công!'); 
    } catch (error) {
      console.error('Lỗi khi lưu:', error);
      alert('Có lỗi xảy ra khi lưu.');
    } finally {
      setSaving(false);
    }
  };

  const productTotal = useMemo(() => {
    return order?.items.reduce((sum, item) => sum + item.total, 0) || 0;
  }, [order]);


  if (loading) return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
      <div className="text-white text-lg">Đang tải chi tiết đơn hàng...</div>
    </div>
  );
  if (!order) return null; // Hoặc hiển thị thông báo lỗi

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-slate-50 w-full max-w-6xl rounded-2xl shadow-2xl flex flex-col h-full max-h-[95vh]" onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="flex-shrink-0 flex justify-between items-center p-4 sm:p-6 border-b border-slate-200">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Chi tiết Đơn hàng</h2>
            <p className="text-sm text-slate-500 font-mono mt-1">{order.orderCode}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Cột trái: Thông tin khách hàng và sản phẩm */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Customer Card */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-900 mb-4 border-b border-slate-200 pb-3">Thông tin Khách hàng</h3>
                
                {/* Lưới hiển thị thông tin tĩnh */}
                <div className="grid grid-cols-[2fr_3fr] gap-x-6 gap-y-5">
                  <InfoRow icon={UserCircleIcon} label="Tên khách hàng" value={order.customerInfo.name} />
                  <InfoRow icon={EnvelopeIcon} label="Email" value={order.customerInfo.email} />
                  <InfoRow icon={PhoneIcon} label="Số điện thoại" value={order.customerInfo.phone} />
                  <InfoRow icon={MapPinIcon} label="Địa chỉ" value={order.customerInfo.address} />
                </div>
                
                {/* Các trường có thể chỉnh sửa */}
                <div className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="shippingAddress" className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <MapPinIcon className="h-4 w-4" />
                      Địa chỉ giao hàng
                    </label>
                    <textarea 
                      id="shippingAddress"
                      value={editedOrder.shippingAddress} 
                      onChange={e => handleChange('shippingAddress', e.target.value)} 
                      rows={2}
                      className="form-textarea mt-1"
                      placeholder="Nhập địa chỉ giao hàng..."
                    />
                  </div>
                   <div>
                    <label htmlFor="notes" className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <ChatBubbleLeftEllipsisIcon className="h-4 w-4" />
                      Ghi chú
                    </label>
                    <textarea 
                      id="notes"
                      value={editedOrder.notes} 
                      onChange={e => handleChange('notes', e.target.value)} 
                      rows={2} 
                      className="form-textarea mt-1"
                      placeholder="Thêm ghi chú..."
                    />
                  </div>
                </div>
              </div>

              {/* Items Card */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Danh sách Sản phẩm</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-slate-500">
                      <tr>
                        <th className="p-2 font-medium">Sản phẩm</th>
                        <th className="p-2 font-medium text-center">SL</th>
                        <th className="p-2 font-medium text-right">Đơn giá</th>
                        <th className="p-2 font-medium text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.productId?._id || item.productName} className="border-t border-slate-200">
                          <td className="p-2 font-medium text-slate-800">{item.productName || item.productId?.name}</td>
                          <td className="p-2 text-center text-slate-600">{item.quantity}</td>
                          <td className="p-2 text-right text-slate-600">{item.unitPrice.toLocaleString('vi-VN')}₫</td>
                          <td className="p-2 text-right font-semibold text-slate-900">{item.total.toLocaleString('vi-VN')}₫</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-slate-300">
                        <td colSpan="3" className="p-2 text-right font-semibold text-slate-800">Tổng cộng</td>
                        <td className="p-2 text-right text-xl font-bold text-sky-600">{productTotal.toLocaleString('vi-VN')}₫</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            {/* Cột phải: Trạng thái và Lịch sử */}
            <div className="lg:col-span-1 space-y-6">
              
              {/* Status Card */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Trạng thái & Quản lý</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Trạng thái đơn hàng</label>
                    <select value={editedOrder.status} onChange={e => handleChange('status', e.target.value)} className="w-full form-select">
                      <option>Chờ xử lý</option><option>Đang chuẩn bị hàng</option><option>Đang giao hàng</option><option>Đã giao hàng</option><option>Hoàn thành</option><option>Đã hủy</option><option>Giao thất bại</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Trạng thái thanh toán</label>
                    <select value={editedOrder.paymentStatus} onChange={e => handleChange('paymentStatus', e.target.value)} className="w-full form-select">
                      <option>Chưa thanh toán</option><option>Đã thanh toán</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Ngày dự kiến giao</label>
                    <input type="date" value={editedOrder.expectedDeliveryDate?.slice(0, 10)} onChange={e => handleChange('expectedDeliveryDate', e.target.value)} className="w-full form-input" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Ngày giao thực tế</label>
                    <input type="date" value={editedOrder.actualDeliveryDate?.slice(0, 10) || ''} onChange={e => handleChange('actualDeliveryDate', e.target.value)} className="w-full form-input" />
                  </div>
                </div>
              </div>

              {/* History Card */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Lịch sử Đơn hàng</h3>
                <HistoryTimeline history={history} />
              </div>

            </div>

          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex-shrink-0 flex justify-end items-center gap-4 p-4 bg-white/70 backdrop-blur-sm border-t border-slate-200 rounded-b-2xl">
          <button onClick={onClose} className="px-5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors">
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:bg-sky-400 disabled:cursor-wait transition-colors"
          >
            <ArrowDownTrayIcon className="h-5 w-5" />
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderDetail;