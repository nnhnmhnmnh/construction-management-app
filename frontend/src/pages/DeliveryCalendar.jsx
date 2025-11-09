// src/components/DeliveryCalendar.jsx
import React, { useState, useEffect, useMemo } from 'react';
import Calendar from 'react-calendar';
import dayjs from 'dayjs';
import axios from 'axios';
import { CalendarDaysIcon, InformationCircleIcon, EyeIcon } from '@heroicons/react/24/outline';
import OrderDetail from './OrderDetail'; // Component chi tiết đơn hàng

const API_URL = process.env.REACT_APP_API_URL;

// Copy object màu sắc từ OrderList để đồng bộ
const statusColorMap = {
  'Chờ xử lý': 'bg-yellow-100 text-yellow-800',
  'Đang chuẩn bị hàng': 'bg-blue-100 text-blue-800',
  'Đang giao hàng': 'bg-orange-100 text-orange-800',
  'Đã giao hàng': 'bg-teal-100 text-teal-800',
  'Hoàn thành': 'bg-green-100 text-green-800',
  'Đã hủy': 'bg-red-100 text-red-800',
  'Giao thất bại': 'bg-rose-100 text-rose-800'
};

const DeliveryCalendar = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMonth, setActiveMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  // Cải tiến: Fetch đơn hàng theo tháng để tối ưu hiệu năng
  useEffect(() => {
    const fetchOrdersForMonth = async (date) => {
      setLoading(true);
      try {
        const startOfMonth = dayjs(date).startOf('month').format('YYYY-MM-DD');
        const endOfMonth = dayjs(date).endOf('month').format('YYYY-MM-DD');
        
        // **Lưu ý:** Backend cần hỗ trợ filter theo ngày
        // Ví dụ: GET /api/orders?deliveryDateStart=...&deliveryDateEnd=...
        const response = await axios.get(`${API_URL}/api/orders`, {
          params: { deliveryDateStart: startOfMonth, deliveryDateEnd: endOfMonth, limit: 1000 }
        });

        if (Array.isArray(response.data.orders)) {
          setOrders(response.data.orders);
        }
      } catch (err) {
        console.error('Lỗi fetch đơn hàng:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrdersForMonth(activeMonth);
  }, [activeMonth]);

  // Gom đơn theo ngày giao hàng (dùng useMemo để tối ưu)
  const ordersByDate = useMemo(() => {
    return orders.reduce((acc, order) => {
      if (!order.expectedDeliveryDate) return acc;
      const dateKey = dayjs(order.expectedDeliveryDate).format('YYYY-MM-DD');
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(order);
      return acc;
    }, {});
  }, [orders]);

  const selectedOrders = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = dayjs(selectedDate).format('YYYY-MM-DD');
    return ordersByDate[dateKey] || [];
  }, [selectedDate, ordersByDate]);


  const tileContent = ({ date, view }) => {
    if (view === 'month') {
      const dateKey = dayjs(date).format('YYYY-MM-DD');
      const dailyOrders = ordersByDate[dateKey];
      if (dailyOrders && dailyOrders.length > 0) {
        return (
          <div className="absolute bottom-1 right-1 flex items-center justify-center h-5 w-5 bg-sky-500 text-white text-[10px] font-bold rounded-full">
            {dailyOrders.length}
          </div>
        );
      }
    }
    return null;
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-full rounded-xl">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">Lịch Giao Hàng</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cột lịch */}
        <div className="lg:col-span-2 calendar-container">
          <Calendar
            onChange={setSelectedDate}
            value={selectedDate}
            onActiveStartDateChange={({ activeStartDate }) => setActiveMonth(activeStartDate)}
            tileContent={tileContent}
            locale="vi-VN"
          />
        </div>

        {/* Cột danh sách đơn hàng theo ngày đã chọn */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-lg h-full">
            <h2 className="text-xl font-semibold text-slate-800 border-b pb-3 mb-4">
              {selectedDate ? `Đơn hàng ngày ${dayjs(selectedDate).format('DD/MM/YYYY')}` : 'Chi tiết Ngày'}
            </h2>
            
            {loading ? (
              <div className="text-center py-10 text-slate-500">Đang tải...</div>
            ) : selectedDate ? (
              selectedOrders.length > 0 ? (
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                  {selectedOrders.map((order) => (
                    <div key={order._id} className="p-4 border border-slate-200 rounded-lg hover:shadow-md hover:border-sky-300 transition-all duration-200">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-slate-900">{order.customerInfo?.name}</p>
                          <p className="text-xs text-slate-500 font-mono">{order.orderCode}</p>
                        </div>
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${statusColorMap[order.status] || 'bg-gray-100'}`}>
                          {order.status}
                        </span>
                      </div>
                      <div className="flex justify-between items-end mt-3">
                        <p className="text-lg font-bold text-sky-600">{order.totalAmount.toLocaleString('vi-VN')}₫</p>
                        <button onClick={() => setSelectedOrderId(order._id)} className="p-2 text-slate-500 hover:bg-sky-100 hover:text-sky-600 rounded-full transition-colors">
                          <EyeIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-slate-500">
                  <CalendarDaysIcon className="h-12 w-12 mx-auto text-slate-400 mb-2" />
                  Không có đơn hàng nào được lên lịch cho ngày này.
                </div>
              )
            ) : (
              <div className="text-center py-10 text-slate-500">
                <InformationCircleIcon className="h-12 w-12 mx-auto text-slate-400 mb-2" />
                Vui lòng chọn một ngày trên lịch để xem các đơn hàng cần giao.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal chi tiết đơn hàng giữ nguyên */}
      {selectedOrderId && (
        <OrderDetail orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
      )}
    </div>
  );
};

export default DeliveryCalendar;