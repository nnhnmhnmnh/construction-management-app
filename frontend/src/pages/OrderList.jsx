// src/pages/OrderList.jsx
import React, { useEffect, useState, useMemo } from 'react';
import { 
  PlusIcon, 
  FunnelIcon, 
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  InboxIcon // Icon cho trạng thái không có dữ liệu
} from '@heroicons/react/24/outline';
import OrderDetail from "./OrderDetail";
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

// Giữ nguyên object màu sắc, nó rất tốt!
// Có thể tinh chỉnh một chút để màu đậm hơn cho dễ đọc
const statusColorMap = {
  'Chờ xử lý': 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  'Đang chuẩn bị hàng': 'bg-blue-100 text-blue-800 border border-blue-200',
  'Đang giao hàng': 'bg-orange-100 text-orange-800 border border-orange-200',
  'Đã giao hàng': 'bg-teal-100 text-teal-800 border border-teal-200',
  'Hoàn thành': 'bg-green-100 text-green-800 border border-green-200',
  'Đã hủy': 'bg-red-100 text-red-800 border border-red-200',
  'Giao thất bại': 'bg-rose-100 text-rose-800 border border-rose-200'
};

export default function OrderList() {
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState(''); // Thêm state cho tìm kiếm
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 5; // Tăng limit để hiển thị nhiều hơn trên mỗi trang

  const openDetails = (id) => setSelectedOrderId(id);
  const closeDetails = () => {
    setSelectedOrderId(null);
    // Optional: refetch data when modal closes if data might have changed
    // fetchOrders();
  }

  const fetchOrders = async (currentPage, currentStatus, currentSearch) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/orders`, {
        params: { 
          page: currentPage, 
          limit, 
          status: currentStatus,
          search: currentSearch // Gửi query tìm kiếm lên server
        }
      });
      setOrders(res.data.orders);
      setTotal(res.data.total);
    } catch (err) {
      console.error("Failed to fetch orders:", err);
      // Thêm xử lý lỗi cho người dùng ở đây, ví dụ: toast notification
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Sử dụng debounce để tránh gọi API liên tục khi người dùng gõ
    const handler = setTimeout(() => {
      fetchOrders(page, statusFilter, searchTerm);
    }, 300); // Đợi 300ms sau khi người dùng ngừng gõ

    return () => {
      clearTimeout(handler);
    };
  }, [page, statusFilter, searchTerm]);

  const totalPages = Math.ceil(total / limit);
  
  // Memoize để không tính toán lại không cần thiết
  const pageInfo = useMemo(() => {
    const start = (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    return `Hiển thị ${total > 0 ? start : 0} - ${end} trên tổng ${total} đơn hàng`;
  }, [page, limit, total]);

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-full rounded-xl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Quản lý Đơn hàng</h1>
          <p className="mt-1 text-sm text-slate-500">
            Xem, tìm kiếm, và quản lý tất cả các đơn hàng tại đây.
          </p>
        </div>
        <button className="mt-4 sm:mt-0 flex items-center gap-2 bg-sky-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-sky-700 transition-colors duration-200">
          <PlusIcon className="h-5 w-5" />
          Tạo đơn hàng mới
        </button>
      </div>

      {/* Controls & Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-4 p-4 bg-white rounded-lg shadow-sm border border-slate-200">
        <div className="relative flex-grow">
          <MagnifyingGlassIcon className="h-5 w-5 text-slate-400 absolute top-1/2 left-3 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo mã đơn, tên khách hàng..."
            value={searchTerm}
            onChange={(e) => { setPage(1); setSearchTerm(e.target.value); }}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          />
        </div>
        <div className="relative">
          <FunnelIcon className="h-5 w-5 text-slate-400 absolute top-1/2 left-3 -translate-y-1/2" />
          <select
            value={statusFilter}
            onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
            className="w-full md:w-56 pl-10 pr-4 py-2 border border-slate-300 rounded-lg appearance-none bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
          >
            <option value="">Tất cả trạng thái</option>
            {Object.keys(statusColorMap).map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white shadow-lg rounded-xl overflow-hidden border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-slate-200">
              <tr>
                <th scope="col" className="px-6 py-3 font-semibold tracking-wider">Khách hàng</th>
                <th scope="col" className="px-6 py-3 font-semibold tracking-wider">Mã đơn</th>
                <th scope="col" className="px-6 py-3 font-semibold tracking-wider text-right">Tổng tiền</th>
                <th scope="col" className="px-6 py-3 font-semibold tracking-wider">Trạng thái</th>
                <th scope="col" className="px-6 py-3 font-semibold tracking-wider">Ngày tạo</th>
                <th scope="col" className="px-6 py-3 font-semibold tracking-wider text-center">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center p-10 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : orders.length > 0 ? (
                orders.map((order) => (
                  <tr key={order._id} className="bg-white border-b border-slate-200 hover:bg-slate-50 transition-colors duration-150">
                    <td className="px-6 py-4 font-medium text-slate-900 whitespace-nowrap">{order.customerInfo?.name || 'Khách lẻ'}</td>
                    <td className="px-6 py-4 font-mono text-slate-500">{order.orderCode}</td>
                    <td className="px-6 py-4 text-right font-semibold text-slate-800">{order.totalAmount.toLocaleString('vi-VN')}₫</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full ${statusColorMap[order.status] || 'bg-gray-100 text-gray-800'}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</td>
                    <td className="px-6 py-4 text-center">
                      <button onClick={() => openDetails(order._id)} className="p-2 text-sky-600 hover:text-sky-800 hover:bg-sky-100 rounded-full transition-colors duration-200">
                        <EyeIcon className="h-5 w-5" />
                        <span className="sr-only">Xem chi tiết</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center p-10">
                    <div className="flex flex-col items-center justify-center text-slate-500">
                      <InboxIcon className="h-16 w-16 text-slate-400 mb-4" />
                      <h3 className="text-lg font-semibold">Không tìm thấy đơn hàng</h3>
                      <p className="text-sm">Hãy thử thay đổi bộ lọc hoặc tạo đơn hàng mới.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex justify-between items-center mt-6">
        <span className="text-sm text-slate-600">{pageInfo}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(p - 1, 1))}
            disabled={page <= 1}
            className="flex items-center justify-center h-9 w-9 bg-white border border-slate-300 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium text-slate-700">
            Trang {page} / {totalPages > 0 ? totalPages : 1}
          </span>
          <button
            onClick={() => setPage(p => Math.min(p + 1, totalPages))}
            disabled={page >= totalPages}
            className="flex items-center justify-center h-9 w-9 bg-white border border-slate-300 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Modal popup */}
      {selectedOrderId && (
        <OrderDetail orderId={selectedOrderId} onClose={closeDetails} />
      )}
    </div>
  );
}