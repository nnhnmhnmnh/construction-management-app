// src/pages/CustomerManagement.jsx
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import { PlusIcon, PencilSquareIcon, TrashIcon, XCircleIcon, MagnifyingGlassIcon, UsersIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import InputField from '../components/InputField';

const API_URL = process.env.REACT_APP_API_URL;
const ITEMS_PER_PAGE = 5;

const CustomerManagement = () => {
  const [customersData, setCustomersData] = useState({ customers: [], currentPage: 1, totalPages: 1, totalItems: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [formValues, setFormValues] = useState({ name: '', email: '', phone: '' });
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [apiFeedback, setApiFeedback] = useState({ type: '', message: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const token = localStorage.getItem("adminToken");
  const axiosConfig = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  const fetchCustomers = useCallback(async (page = 1, search = '') => {
    setIsLoading(true); setApiFeedback({type:'', message:''});
    try {
      const params = { page, limit: ITEMS_PER_PAGE, search };
      const res = await axios.get(`${API_URL}/api/customers`, { ...axiosConfig, params });
      setCustomersData(res.data);
    } catch (err) {
      setCustomersData({ customers: [], currentPage: 1, totalPages: 1, totalItems: 0 });
      setApiFeedback({ type: 'error', message: 'Lỗi tải danh sách khách hàng.' });
    } finally { setIsLoading(false); }
  }, [axiosConfig]);

  useEffect(() => { fetchCustomers(currentPage, searchTerm); }, [fetchCustomers, currentPage, searchTerm]);

  const handleInputChange = useCallback((e) => {
    setFormValues(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (formError) setFormError('');
  }, [formError]);

  const resetForm = useCallback(() => {
    setFormValues({ name: '', email: '', phone: '' });
    setEditingId(null); setFormError('');
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setApiFeedback({type:'', message:''});
    const { name, email, phone } = formValues;
    if (!name.trim() || !email.trim() || !phone.trim()) { setFormError('Vui lòng điền đủ thông tin.'); return; }
    // Thêm validation email cơ bản nếu muốn: !/^\S+@\S+\.\S+$/.test(email.trim())
    setFormError(''); setIsSubmitting(true);
    const payload = { name: name.trim(), email: email.trim(), phone: phone.trim() };

    try {
      const request = editingId
        ? axios.put(`${API_URL}/api/customers/${editingId}`, payload, axiosConfig)
        : axios.post(`${API_URL}/api/customers`, payload, axiosConfig);
      await request;
      setApiFeedback({ type: 'success', message: `Khách hàng đã được ${editingId ? 'cập nhật' : 'thêm mới'}!` });
      resetForm();
      fetchCustomers(editingId ? currentPage : 1, searchTerm); // Tải lại, về trang 1 nếu thêm mới
      if (!editingId && currentPage !== 1) setCurrentPage(1);
    } catch (err) {
      setApiFeedback({ type: 'error', message: err.response?.data?.error || 'Lỗi khi lưu khách hàng.' });
    } finally { setIsSubmitting(false); }
  };

  const handleEdit = useCallback((customer) => {
    setEditingId(customer._id);
    setFormValues({ name: customer.name, email: customer.email, phone: customer.phone });
    setFormError(''); setApiFeedback({type:'', message:''});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  
  const handleCancelEdit = useCallback(() => { resetForm(); setApiFeedback({type:'', message:''}); }, [resetForm]);

  const handleDelete = useCallback(async (id) => {
    if (!window.confirm('Xóa khách hàng này?')) return;
    setIsSubmitting(true); setApiFeedback({type:'', message:''});
    try {
      await axios.delete(`${API_URL}/api/customers/${id}`, axiosConfig);
      setApiFeedback({ type: 'success', message: 'Xóa khách hàng thành công.' });
      if (editingId === id) resetForm();
      const pageToFetch = (customersData.customers.length === 1 && currentPage > 1) ? currentPage - 1 : currentPage;
      fetchCustomers(pageToFetch, searchTerm);
      if (pageToFetch !== currentPage) setCurrentPage(pageToFetch);
    } catch (err) {
      setApiFeedback({ type: 'error', message: err.response?.data?.error || 'Lỗi khi xóa khách hàng.' });
    } finally { setIsSubmitting(false); }
  }, [axiosConfig, editingId, fetchCustomers, resetForm, customersData.customers.length, currentPage, searchTerm]);
  
  const handleSearchChange = (e) => { setSearchTerm(e.target.value); setCurrentPage(1); };

  const Pagination = () => { /* Giữ nguyên component Pagination từ ví dụ trước */
    if (customersData.totalPages <= 1) return null;
    return (
      <nav className="mt-6 flex items-center justify-between border-t border-slate-200 pt-3 sm:px-0">
        <div className="hidden sm:block"><p className="text-sm text-slate-700">Hiển thị <span className="font-medium">{(customersData.currentPage - 1) * ITEMS_PER_PAGE + 1}</span> - <span className="font-medium">{Math.min(customersData.currentPage * ITEMS_PER_PAGE, customersData.totalItems)}</span> / <span className="font-medium">{customersData.totalItems}</span></p></div>
        <div className="flex flex-1 justify-between sm:justify-end">
          <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={customersData.currentPage === 1 || isLoading} className="relative inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"><ChevronLeftIcon className="h-5 w-5 mr-1" /> Trước</button>
          <button onClick={() => setCurrentPage(p => Math.min(customersData.totalPages, p + 1))} disabled={customersData.currentPage === customersData.totalPages || isLoading} className="relative ml-3 inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Sau <ChevronRightIcon className="h-5 w-5 ml-1" /></button>
        </div>
      </nav>
    );
  };

  return (
    <div className="p-4 md:p-6 space-y-8">
      <header><h1 className="text-3xl font-bold tracking-tight text-slate-900">Quản lý khách hàng</h1></header>
      <div className="bg-white p-6 rounded-xl shadow-xl">
        <h2 className="text-xl font-semibold text-slate-800 mb-6">{editingId ? "Chỉnh sửa khách hàng" : "Thêm khách hàng mới"}</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <InputField name="name" label="Tên khách hàng" placeholder="Nhập tên đầy đủ" value={formValues.name} onChange={handleInputChange} required />
          <InputField name="email" label="Địa chỉ Email" type="email" placeholder="example@email.com" value={formValues.email} onChange={handleInputChange} required />
          <InputField name="phone" label="Số điện thoại" type="tel" placeholder="09xxxxxxxx" value={formValues.phone} onChange={handleInputChange} required />
          {formError && <p className="text-sm text-red-600 bg-red-100 p-3 rounded-md">{formError}</p>}
          {apiFeedback.message && <p className={`text-sm p-3 rounded-md ${apiFeedback.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{apiFeedback.message}</p>}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button type="submit" disabled={isSubmitting} className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-md font-semibold text-white transition-colors ${isSubmitting ? "bg-slate-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"}`}>
              {isSubmitting ? <><svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"></circle><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.96 7.96 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75"></path></svg>Đang xử lý...</> : <>{editingId ? <PencilSquareIcon className="h-5 w-5 mr-1"/> : <PlusIcon className="h-5 w-5 mr-1"/>}{editingId ? 'Cập nhật' : 'Thêm mới'}</>}
            </button>
            {editingId && <button type="button" onClick={handleCancelEdit} disabled={isSubmitting} className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-md font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300 disabled:opacity-50"><XCircleIcon className="h-5 w-5 mr-1" />Hủy</button>}
          </div>
        </form>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-xl">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
          <h2 className="text-xl font-semibold text-slate-800">Danh sách khách hàng</h2>
          <div className="relative w-full sm:w-72">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><MagnifyingGlassIcon className="h-5 w-5 text-slate-400" /></div>
            <input type="text" className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" placeholder="Tìm theo tên, email, SĐT..." value={searchTerm} onChange={handleSearchChange} />
          </div>
        </div>
        {isLoading ? <p className="text-center text-slate-500 py-8">Đang tải...</p>
         : customersData.customers.length === 0 ? (
          <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
            <UsersIcon className="w-12 h-12 text-slate-400 mx-auto mb-2" />
            <p className="text-slate-600 font-medium">{searchTerm ? "Không tìm thấy khách hàng." : "Chưa có khách hàng."}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm text-left text-slate-500">
                <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                  <tr>
                    <th className="px-4 py-3">#</th><th className="px-4 py-3">Tên khách hàng</th><th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Số điện thoại</th><th className="px-4 py-3 text-center">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {customersData.customers.map((c, i) => (
                    <tr key={c._id} className="bg-white border-b hover:bg-slate-50">
                      <td className="px-4 py-3">{(customersData.currentPage - 1) * ITEMS_PER_PAGE + i + 1}</td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{c.name}</td>
                      <td className="px-4 py-3">{c.email}</td><td className="px-4 py-3">{c.phone}</td>
                      <td className="px-4 py-3 flex items-center justify-center gap-2">
                        <button onClick={() => handleEdit(c)} disabled={isSubmitting} className="p-1.5 text-blue-600 hover:text-blue-800 rounded-full" title="Sửa"><PencilSquareIcon className="h-5 w-5" /></button>
                        <button onClick={() => handleDelete(c._id)} disabled={isSubmitting} className="p-1.5 text-red-600 hover:text-red-800 rounded-full" title="Xóa"><TrashIcon className="h-5 w-5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination />
          </>
        )}
        {apiFeedback.message && apiFeedback.message.includes('Lỗi tải') && <p className="mt-4 text-sm text-red-600 bg-red-100 p-3 rounded-md">{apiFeedback.message}</p>}
      </div>
    </div>
  );
};

export default CustomerManagement;