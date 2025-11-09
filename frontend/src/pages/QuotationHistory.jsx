// src/pages/QuotationHistory.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  ArrowDownTrayIcon,
  MagnifyingGlassIcon,
  CalendarDaysIcon,
  ArrowsUpDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardDocumentCheckIcon, // Icon cho nút tạo đơn hàng
} from '@heroicons/react/24/outline';

const API_URL = process.env.REACT_APP_API_URL;
const ITEMS_PER_PAGE = 5; // Số báo giá mỗi trang

// Helper function để tạo URL đầy đủ cho PDF
const getFullPdfUrl = (pdfUrlFromServer) => {
  if (!pdfUrlFromServer) return null;
  if (pdfUrlFromServer.startsWith('http://') || pdfUrlFromServer.startsWith('https://')) {
    return pdfUrlFromServer;
  }
  return pdfUrlFromServer;
};

const QuotationHistory = () => {
  const [quotationsData, setQuotationsData] = useState({
    quotations: [],
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
  });
  const [currentPageUi, setCurrentPageUi] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [apiFeedback, setApiFeedback] = useState({ type: '', message: '' });
  const [creatingOrderId, setCreatingOrderId] = useState(null); // ID của báo giá đang được tạo đơn hàng

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // Sorting
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'descending' });

  const token = localStorage.getItem("adminToken");
  const axiosConfig = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  const fetchHistory = useCallback(async (pageToFetch = 1) => {
    setIsLoading(true);
    // Reset feedback trước khi fetch, trừ khi đang có feedback từ tạo đơn hàng
    // Nếu không muốn feedback tạo đơn hàng bị xóa bởi fetch, cần logic phức tạp hơn
    // Hiện tại, để đơn giản, mỗi hành động sẽ reset feedback.
    setApiFeedback({ type: '', message: '' }); 
    try {
      const params = {
        page: pageToFetch,
        limit: ITEMS_PER_PAGE,
      };
      const res = await axios.get(`${API_URL}/api/quotations/history`, { ...axiosConfig, params });
      setQuotationsData(res.data);
    } catch (err) {
      console.error("Lỗi khi tải lịch sử báo giá:", err.response?.data || err.message);
      setQuotationsData({ quotations: [], currentPage: 1, totalPages: 1, totalItems: 0 });
      setApiFeedback({ type: 'error', message: err.response?.data?.error || 'Không thể tải lịch sử báo giá.' });
    } finally {
      setIsLoading(false);
    }
  }, [axiosConfig]);

  useEffect(() => {
    fetchHistory(currentPageUi);
  }, [fetchHistory, currentPageUi]);

  const processedQuotationsOnPage = useMemo(() => {
    let items = [...quotationsData.quotations];

    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      items = items.filter(q =>
        q.customerName?.toLowerCase().includes(lowerSearch) ||
        q.email?.toLowerCase().includes(lowerSearch)
      );
    }
    if (dateRange.start) {
      items = items.filter(q => new Date(q.createdAt) >= new Date(dateRange.start));
    }
    if (dateRange.end) {
      const endDate = new Date(dateRange.end);
      endDate.setDate(endDate.getDate() + 1);
      items = items.filter(q => new Date(q.createdAt) < endDate);
    }

    if (sortConfig.key) {
      items.sort((a, b) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];
        if (sortConfig.key === 'createdAt') { valA = new Date(valA); valB = new Date(valB); }
        else if (typeof valA === 'string') { valA = valA.toLowerCase(); valB = valB.toLowerCase(); }
        
        if (valA < valB) return sortConfig.direction === 'ascending' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'ascending' ? 1 : -1;
        return 0;
      });
    }
    return items;
  }, [quotationsData.quotations, searchTerm, dateRange, sortConfig]);

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') direction = 'descending';
    setSortConfig({ key, direction });
  };
  
  const handleDateChange = (e) => {
    setDateRange(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSearchTermChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleCreateOrder = async (quotationId) => {
    setCreatingOrderId(quotationId);
    setApiFeedback({ type: '', message: '' }); // Reset feedback cũ
    try {
      // Giả sử API là POST và không cần body, chỉ cần quotationId trong URL
      // Backend sẽ dựa vào quotationId để lấy thông tin báo giá và tạo đơn hàng.
      const response = await axios.post(`${API_URL}/api/orders/confirmQuotation/${quotationId}`, {}, axiosConfig);
      setApiFeedback({ type: 'success', message: response.data.message || 'Đã tạo đơn hàng thành công!' });
      // Tùy chọn: fetch lại dữ liệu để cập nhật trạng thái (ví dụ, báo giá đã được chuyển đổi)
      // fetchHistory(currentPageUi);
      // Hoặc nếu API trả về báo giá đã cập nhật, có thể cập nhật state cục bộ:
      // const updatedQuotation = response.data.quotation;
      // setQuotationsData(prevData => ({
      //   ...prevData,
      //   quotations: prevData.quotations.map(q => 
      //     q._id === quotationId ? { ...q, status: 'ordered' /* or some other field */ } : q
      //   )
      // }));
    } catch (err) {
      console.error("Lỗi khi tạo đơn hàng:", err.response?.data || err.message);
      setApiFeedback({ type: 'error', message: err.response?.data?.error || 'Không thể tạo đơn hàng. Báo giá có thể đã được xử lý hoặc có lỗi xảy ra.' });
    } finally {
      setCreatingOrderId(null);
    }
  };

  const SortableHeader = ({ children, columnKey }) => {
    const isActive = sortConfig.key === columnKey;
    const icon = isActive ? (sortConfig.direction === 'ascending' ? '▲' : '▼')
                          : <ArrowsUpDownIcon className="h-4 w-4 inline-block ml-1 text-slate-400 group-hover:text-slate-600" />;
    return (
      <th scope="col" className="px-4 py-3 cursor-pointer group hover:bg-slate-200 transition-colors" onClick={() => requestSort(columnKey)}>
        <div className="flex items-center justify-between">{children}{icon}</div>
      </th>
    );
  };

  const Pagination = () => { 
    if (quotationsData.totalPages <= 1) return null;
    return (
      <nav className="mt-6 flex items-center justify-between border-t border-slate-200 pt-3 sm:px-0" aria-label="Pagination">
        <div className="hidden sm:block"><p className="text-sm text-slate-700">Hiển thị <span className="font-medium">{(quotationsData.currentPage - 1) * ITEMS_PER_PAGE + 1}</span> - <span className="font-medium">{Math.min(quotationsData.currentPage * ITEMS_PER_PAGE, quotationsData.totalItems)}</span> / <span className="font-medium">{quotationsData.totalItems}</span></p></div>
        <div className="flex flex-1 justify-between sm:justify-end">
          <button onClick={() => setCurrentPageUi(p => Math.max(1, p - 1))} disabled={quotationsData.currentPage === 1 || isLoading || creatingOrderId} className="relative inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"><ChevronLeftIcon className="h-5 w-5 mr-1" /> Trước</button>
          <button onClick={() => setCurrentPageUi(p => Math.min(quotationsData.totalPages, p + 1))} disabled={quotationsData.currentPage === quotationsData.totalPages || isLoading || creatingOrderId} className="relative ml-3 inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Sau <ChevronRightIcon className="h-5 w-5 ml-1" /></button>
        </div>
      </nav>
    );
  };

  return (
    <div className="p-4 md:p-6 space-y-8">
      <header><h1 className="text-3xl font-bold tracking-tight text-slate-900">Lịch sử báo giá</h1></header>

      {/* Filters Section */}
      <div className="bg-white p-6 rounded-xl shadow-xl">
        <h2 className="text-xl font-semibold text-slate-800 mb-1">Bộ lọc & Sắp xếp</h2>
        <p className="text-sm text-slate-500 mb-6">Lọc và sắp xếp danh sách báo giá hiển thị bên dưới.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Search Term */}
          <div className="md:col-span-1">
            <label htmlFor="searchTermHist" className="block text-sm font-medium text-slate-700 mb-1">Tìm theo tên/email KH</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><MagnifyingGlassIcon className="h-5 w-5 text-slate-400" /></div>
              <input type="text" id="searchTermHist" value={searchTerm} onChange={handleSearchTermChange} placeholder="Nhập từ khóa..." className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md sm:text-sm focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
          </div>
          {/* Start Date */}
          <div>
            <label htmlFor="startDateHist" className="block text-sm font-medium text-slate-700 mb-1">Từ ngày</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><CalendarDaysIcon className="h-5 w-5 text-slate-400" /></div>
              <input type="date" name="start" id="startDateHist" value={dateRange.start} onChange={handleDateChange} max={dateRange.end || undefined} className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md sm:text-sm focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
          </div>
          {/* End Date */}
          <div>
            <label htmlFor="endDateHist" className="block text-sm font-medium text-slate-700 mb-1">Đến ngày</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><CalendarDaysIcon className="h-5 w-5 text-slate-400" /></div>
              <input type="date" name="end" id="endDateHist" value={dateRange.end} onChange={handleDateChange} min={dateRange.start || undefined} className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md sm:text-sm focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Quotations Table Section */}
      <div className="bg-white p-6 rounded-xl shadow-xl">
        <h2 className="text-xl font-semibold text-slate-800 mb-4">Danh sách báo giá đã gửi</h2>
        
        {/* API Feedback (cho tải lịch sử và tạo đơn hàng) */}
        {apiFeedback.message && (
          <div className={`p-3 mb-4 text-sm rounded-md ${
              apiFeedback.type === 'success' ? 'bg-green-100 text-green-800 border border-green-300' :
              apiFeedback.type === 'error' ? 'bg-red-100 text-red-800 border border-red-300' : 'hidden'
          }`} role="alert">
            <span className="font-medium">
              {apiFeedback.type === 'success' ? 'Thành công: ' : apiFeedback.type === 'error' ? 'Lỗi: ' : ''}
            </span>
            {apiFeedback.message}
          </div>
        )}

        {isLoading && <p className="text-center text-slate-500 py-8">Đang tải lịch sử...</p>}
        
        {!isLoading && processedQuotationsOnPage.length === 0 && apiFeedback.type !== 'error' && (
          <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-slate-400 mx-auto mb-2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 7.5V6.108c0-1.135.845-2.098 1.976-2.192.373-.03.748-.03 1.125 0 1.131.094 1.976 1.057 1.976 2.192V7.5M12 14.25M12 14.25a2.25 2.25 0 0 0-2.25 2.25m2.25-2.25a2.25 2.25 0 0 1 2.25 2.25M12 14.25V16.5m1.06-7.154a2.252 2.252 0 0 1-.454.708 2.252 2.252 0 0 0-.454.708M12 6.75A2.25 2.25 0 0 0 9.75 9v1.076c0 .54.21.991.583 1.348l.264.229m3.364 0 .263-.229A2.252 2.252 0 0 0 14.25 10.076V9A2.25 2.25 0 0 0 12 6.75m0 0H9.112c-.703 0-1.336.313-1.764.84C7.13 7.892 7 8.314 7 8.625v.25c0 .31.13.59.348.79l.263.23M12 6.75h2.888c.703 0 1.336.313 1.764.84.218.298.348.71.348 1.025v.25c0 .31-.13.59-.348.79l-.263.23m-3.435-3.005a2.252 2.252 0 0 1 .454-.708 2.252 2.252 0 0 0 .454-.708M12 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Z" />
            </svg>
            <p className="text-slate-600 font-medium">
                {searchTerm || dateRange.start || dateRange.end ? "Không tìm thấy báo giá nào khớp với bộ lọc." : "Chưa có báo giá nào trong lịch sử."}
            </p>
          </div>
        )}

        {!isLoading && processedQuotationsOnPage.length > 0 && (
          <>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[800px] text-sm">
                <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                  <tr>
                    <th className="px-4 py-3 w-12 text-center">#</th>
                    <SortableHeader columnKey="customerName">Khách hàng</SortableHeader>
                    <th className="px-4 py-3">Email</th>
                    <SortableHeader columnKey="total">Tổng tiền</SortableHeader>
                    <SortableHeader columnKey="createdAt">Ngày tạo</SortableHeader>
                    <th className="px-4 py-3 text-center">Xem PDF</th>
                    <th className="px-4 py-3 text-center">Hành động</th>
                  </tr>
                </thead>
                <tbody className="text-slate-700">
                  {processedQuotationsOnPage.map((q, i) => (
                    <tr key={q._id} className="bg-white border-b last:border-b-0 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-center">{(quotationsData.currentPage - 1) * ITEMS_PER_PAGE + i + 1}</td>
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{q.customerName}</td>
                      <td className="px-4 py-3">{q.email}</td>
                      <td className="px-4 py-3 text-right">{q.total.toLocaleString('vi-VN')} VNĐ</td>
                      <td className="px-4 py-3">{new Date(q.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="px-4 py-3 text-center">
                        {q.pdfUrl ? (
                          <a href={getFullPdfUrl(q.pdfUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-indigo-600 hover:text-indigo-800 p-1.5 rounded-full hover:bg-indigo-50 transition-colors" title="Xem PDF">
                            <ArrowDownTrayIcon className="h-5 w-5" />
                          </a>
                        ) : <span className="text-xs italic text-slate-400">Không có</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {/* 
                          TODO: Cân nhắc thêm điều kiện disable nếu báo giá đã được tạo đơn hàng, 
                          ví dụ: q.status === 'ordered' || q.isConvertedToOrder 
                          Điều này yêu cầu backend trả về trường trạng thái này.
                          Hiện tại, nút sẽ luôn enabled trừ khi đang loading.
                        */}
                        <button
                          onClick={() => handleCreateOrder(q._id)}
                          disabled={creatingOrderId === q._id || isLoading} // Disable khi đang tạo đơn cho dòng này hoặc đang tải lại bảng
                          className="inline-flex items-center justify-center text-green-600 hover:text-green-800 p-1.5 rounded-full hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors group"
                          title="Tạo đơn hàng từ báo giá này"
                        >
                          {creatingOrderId === q._id ? (
                            <svg className="animate-spin h-5 w-5 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                          ) : (
                            <ClipboardDocumentCheckIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                          )}
                          {/* <span className="ml-1.5 text-xs hidden sm:inline">Tạo đơn</span> */}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination />
          </>
        )}
      </div>
    </div>
  );
};

export default QuotationHistory;