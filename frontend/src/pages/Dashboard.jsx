// src/components/Dashboard.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import dayjs from 'dayjs';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { 
  CubeIcon, 
  TruckIcon, 
  CheckCircleIcon, 
  ClockIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  DocumentTextIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const API_URL = process.env.REACT_APP_API_URL;

// Component Card thống kê
const StatCard = ({ icon, title, value, change, color, loading }) => (
  <div className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center gap-5`}>
    <div className={`flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center ${color.bg}`}>
      {icon && React.createElement(icon, { className: `h-7 w-7 ${color.text}` })}
    </div>
    <div className="flex-1">
      {loading ? (
        <div className="h-6 bg-slate-200 rounded w-3/4 animate-pulse"></div>
      ) : (
        <p className="text-2xl font-bold text-slate-800">
          {value}
        </p>
      )}
      <p className="text-sm text-slate-500">{title}</p>
    </div>
  </div>
);
// Hiển thị màu sắc cho các trạng thái đơn hàng
const statusColorMap = {
  'Chờ xử lý': 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  'Đang chuẩn bị hàng': 'bg-blue-100 text-blue-800 border border-blue-200',
  'Đang giao hàng': 'bg-orange-100 text-orange-800 border border-orange-200',
  'Đã giao hàng': 'bg-teal-100 text-teal-800 border border-teal-200',
  'Hoàn thành': 'bg-green-100 text-green-800 border border-green-200',
  'Đã hủy': 'bg-red-100 text-red-800 border border-red-200',
  'Giao thất bại': 'bg-rose-100 text-rose-800 border border-rose-200'
};


const Dashboard = () => {
  const [data, setData] = useState({ orders: [], totalRevenue: 0 });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('thisMonth');

  // Cải tiến: Fetch dữ liệu theo khoảng thời gian để tối ưu và chính xác hơn
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // Backend cần hỗ trợ filter theo thời gian (ví dụ: ?range=thisMonth)
        const response = await axios.get(`${API_URL}/api/orders/dashboard`, { params: { range: timeRange } });
        setData(response.data);
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [timeRange]);

  const { orders } = data;

  // --- Dữ liệu cho các card thống kê ---
  const stats = useMemo(() => {
    const statusCounts = orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {});
    
    return {
      totalOrders: orders.length,
      totalRevenue: data.totalRevenue || 0,
      processing: statusCounts['Chờ xử lý'] || 0,
      shipping: statusCounts['Đang giao hàng'] || 0,
    };
  }, [orders, data.totalRevenue]);

  // --- Dữ liệu cho Biểu đồ Doanh thu (Bar Chart) ---
  const revenueChartData = useMemo(() => {
    const labels = Array.from({ length: dayjs().daysInMonth() }, (_, i) => i + 1);
    const dailyData = labels.map(day => {
      return orders
        .filter(o => dayjs(o.createdAt).date() === day && o.status !== 'Đã hủy')
        .reduce((sum, o) => sum + o.totalAmount, 0);
    });

    return {
      labels,
      datasets: [{
        label: 'Doanh thu',
        data: dailyData,
        backgroundColor: '#38bdf8', // sky-500
        borderRadius: 4,
      }],
    };
  }, [orders]);
  
  // --- Dữ liệu cho Biểu đồ Trạng thái (Doughnut Chart) ---
  const statusChartData = useMemo(() => {
    const statusLabels = ['Chờ xử lý', 'Đang chuẩn bị hàng', 'Đang giao hàng', 'Hoàn thành', 'Đã hủy'];
    const statusData = statusLabels.map(label => {
      return orders.filter(o => o.status === label).length;
    });

    return {
      labels: statusLabels,
      datasets: [{
        data: statusData,
        backgroundColor: ['#facc15', '#60a5fa', '#fb923c', '#4ade80', '#f87171'], // yellow, blue, orange, green, red
        borderColor: '#fff',
        borderWidth: 2,
      }],
    };
  }, [orders]);

  // --- Danh sách đơn hàng cần chú ý ---
  const ordersNeedAttention = useMemo(() => {
    const today = dayjs();
    return orders.filter(o => {
      const isLate = dayjs(o.expectedDeliveryDate).isBefore(today, 'day') && !['Hoàn thành', 'Đã hủy', 'Đã giao hàng'].includes(o.status);
      // console.log( dayjs(o.expectedDeliveryDate).isBefore(today, 'day'), !['Hoàn thành', 'Đã hủy', 'Đã giao hàng'].includes(o.status));
      // console.log(o.expectedDeliveryDate, 'expectedDeliveryDate');
      // console.log(today)
      const isDueSoon = dayjs(o.expectedDeliveryDate).isSame(today, 'day') && !['Hoàn thành', 'Đã hủy'].includes(o.status);
      // const isDueSoon = dayjs(o.expectedDeliveryDate).isSameOrAfter(today, 'day') &&
      //   dayjs(o.expectedDeliveryDate).diff(today, 'day') <= 3 &&
      //   !['Hoàn thành', 'Đã hủy'].includes(o.status);

      return isLate || isDueSoon;
    }).slice(0, 5); // Chỉ hiển thị 5 đơn hàng gần nhất
  }, [orders]);


  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: { ticks: { color: '#64748b' }, grid: { color: '#e2e8f0' } },
      x: { ticks: { color: '#64748b' }, grid: { display: false } },
    },
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-full rounded-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Tổng Quan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Thống kê hiệu suất kinh doanh và các đơn hàng quan trọng.
          </p>
        </div>
        {/* Bộ lọc thời gian */}
        <div className="mt-4 sm:mt-0">
          <select 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="form-select bg-white"
          >
            <option value="today">Hôm nay</option>
            <option value="thisWeek">Tuần này</option>
            <option value="thisMonth">Tháng này</option>
            <option value="last30days">30 ngày qua</option>
          </select>
        </div>
      </div>

      {/* Grid thống kê */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard icon={CurrencyDollarIcon} title="Tổng doanh thu" value={stats.totalRevenue.toLocaleString('vi-VN') + '₫'} color={{ bg: 'bg-green-100', text: 'text-green-600' }} loading={loading} />
        <StatCard icon={DocumentTextIcon} title="Tổng đơn hàng" value={stats.totalOrders} color={{ bg: 'bg-sky-100', text: 'text-sky-600' }} loading={loading} />
        <StatCard icon={ClockIcon} title="Đang xử lý" value={stats.processing} color={{ bg: 'bg-yellow-100', text: 'text-yellow-600' }} loading={loading} />
        <StatCard icon={TruckIcon} title="Đang giao hàng" value={stats.shipping} color={{ bg: 'bg-orange-100', text: 'text-orange-600' }} loading={loading} />
      </div>

      {/* Grid biểu đồ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Biểu đồ doanh thu */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Doanh thu theo ngày</h3>
          <div className="h-80">{!loading && <Bar data={revenueChartData} options={chartOptions} />}</div>
        </div>
        {/* Biểu đồ trạng thái */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Tỷ lệ Trạng thái</h3>
          <div className="h-80 flex items-center justify-center">{!loading && <Doughnut data={statusChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }}}} />}</div>
        </div>
      </div>

      {/* Bảng đơn hàng cần chú ý */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
         <div className="flex items-center gap-3 mb-4">
            <ExclamationTriangleIcon className="h-6 w-6 text-amber-500" />
            <h3 className="text-lg font-semibold text-slate-800">Đơn Hàng Cần Chú Ý</h3>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="text-xs text-slate-700 uppercase bg-slate-50">
                <tr>
                  <th scope="col" className="px-6 py-3">Mã đơn</th>
                  <th scope="col" className="px-6 py-3">Khách hàng</th>
                  <th scope="col" className="px-6 py-3">Ngày giao</th>
                  <th scope="col" className="px-6 py-3">Trạng thái</th>
                  <th scope="col" className="px-6 py-3 text-right">Giá trị</th>
                  <th scope="col" className="px-6 py-3 text-center">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="text-center p-4">Đang tải...</td></tr>
                ) : ordersNeedAttention.length > 0 ? (
                  ordersNeedAttention.map((order) => (
                    <tr key={order._id} className="bg-white border-b border-slate-200 hover:bg-slate-50">
                      <td className="px-6 py-4 font-mono">{order.orderCode}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{order.customerInfo?.name}</td>
                      <td className="px-6 py-4 text-red-600 font-semibold">{dayjs(order.expectedDeliveryDate).format("DD/MM/YYYY")}</td>
                      <td className="px-6 py-4"><span className={`px-3 py-1 text-xs font-semibold rounded-full ${statusColorMap[order.status] || 'bg-gray-100 text-gray-800'}`}>{order.status}</span></td>
                      <td className="px-6 py-4 text-right font-semibold">{order.totalAmount.toLocaleString('vi-VN')}₫</td>
                      <td className="px-6 py-4 text-center">
                        <Link to={`/orders/${order._id}`} className="font-medium text-sky-600 hover:underline">Xem</Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={6} className="text-center p-10 text-slate-500">Không có đơn hàng nào cần chú ý.</td></tr>
                )}
              </tbody>
            </table>
         </div>
      </div>

      {/* Pagination */}
      {/* <div className="flex justify-between items-center mt-6">
        <span className="text-sm text-slate-600">Hiển thị 1 - 5 trên tổng 5 đơn hàng</span>
        <div className="flex items-center gap-2">
          <button
            // onClick={() => setPage(p => Math.max(p - 1, 1))}
            disabled={true}
            className="flex items-center justify-center h-9 w-9 bg-white border border-slate-300 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium text-slate-700">
            Trang 1 / 1
          </span>
          <button
            // onClick={() => setPage(p => Math.min(p + 1, totalPages))}
            disabled={true}
            className="flex items-center justify-center h-9 w-9 bg-white border border-slate-300 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>
      </div> */}
    </div>
  );
};

export default Dashboard;