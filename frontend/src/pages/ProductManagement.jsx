// src/pages/ProductManagement.jsx
import React, { useEffect, useState, useCallback, useMemo, useRef } from "react"; // Thêm useRef
import axios from "axios";
import { PlusIcon, PencilSquareIcon, TrashIcon, XCircleIcon, MagnifyingGlassIcon, CubeIcon, ChevronLeftIcon, ChevronRightIcon, PhotoIcon, ArrowUpTrayIcon } from '@heroicons/react/24/outline';
import InputField from '../components/InputField';

const API_URL = process.env.REACT_APP_API_URL; // Đổi tên biến để rõ ràng hơn
const ITEMS_PER_PAGE = 5;

// Helper function để tạo URL đầy đủ cho ảnh
const getFullImageUrl = (imageUrl) => {
  if (!imageUrl) return null;
  // Nếu imageUrl đã là URL đầy đủ (ví dụ từ Cloudinary), thì trả về luôn
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  // Nếu là đường dẫn tương đối từ server
  return `${API_URL}/${imageUrl.startsWith('uploads/') ? '' : 'uploads/'}${imageUrl}`;
};


const ProductManagement = () => {
  const [productsData, setProductsData] = useState({ products: [], currentPage: 1, totalPages: 1, totalItems: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  
  const initialFormValues = useMemo(() => ({ name: "", unit: "", price: "", stockQuantity: "" }), []);
  const [formValues, setFormValues] = useState(initialFormValues);
  const [selectedFile, setSelectedFile] = useState(null); // State cho file ảnh được chọn
  const [previewImage, setPreviewImage] = useState(null); // State cho URL xem trước ảnh
  const [removeCurrentImage, setRemoveCurrentImage] = useState(false); // State để đánh dấu xóa ảnh hiện tại khi sửa

  const [editingId, setEditingId] = useState(null);
  const [editingProductImageUrl, setEditingProductImageUrl] = useState(null); // Lưu URL ảnh của sản phẩm đang sửa

  const [formError, setFormError] = useState('');
  const [apiFeedback, setApiFeedback] = useState({ type: '', message: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef(null); // Ref cho input file

  const token = localStorage.getItem("adminToken");
  const axiosConfig = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);
  // Config cho FormData (upload file)
  const axiosFormConfig = useMemo(() => ({
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'multipart/form-data',
    }
  }), [token]);


  const fetchProducts = useCallback(async (pageToFetch = 1, currentSearchTerm = '') => {
    setIsLoading(true);
    setApiFeedback({type: '', message: ''});
    try {
      const params = { page: pageToFetch, limit: ITEMS_PER_PAGE, search: currentSearchTerm };
      const res = await axios.get(`${API_URL}/api/products`, { ...axiosConfig, params });
      setProductsData(res.data);
    } catch (err) {
      setProductsData({ products: [], currentPage: 1, totalPages: 1, totalItems: 0 });
      setApiFeedback({ type: 'error', message: 'Không thể tải danh sách vật tư.' });
    } finally {
      setIsLoading(false);
    }
  }, [axiosConfig]);

  useEffect(() => {
    fetchProducts(currentPage, searchTerm);
  }, [fetchProducts, currentPage, searchTerm]);

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormValues(prev => ({ ...prev, [name]: value }));
    if (formError) setFormError('');
  }, [formError]);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewImage(URL.createObjectURL(file)); // Tạo URL tạm thời để xem trước
      setRemoveCurrentImage(false); // Nếu chọn file mới, không xóa ảnh hiện tại (nếu có) trừ khi submit
    } else {
      setSelectedFile(null);
      setPreviewImage(null);
    }
  };

  const resetForm = useCallback(() => {
    setFormValues(initialFormValues);
    setSelectedFile(null);
    setPreviewImage(null);
    setEditingId(null);
    setEditingProductImageUrl(null);
    setFormError('');
    setRemoveCurrentImage(false);
    if (fileInputRef.current) { // Reset input file
        fileInputRef.current.value = "";
    }
  }, [initialFormValues]);

  const handleSave = async (e) => {
    e.preventDefault();
    setApiFeedback({ type: '', message: '' });
    const { name, unit, price, stockQuantity } = formValues;
    
    if (!name.trim() || !unit.trim() || price === "" || stockQuantity === "") {
      setFormError('Tên, đơn vị, giá và tồn kho là bắt buộc.'); return;
    }
    const priceNumber = parseFloat(price);
    const stockNumer = parseInt(stockQuantity, 10);
    if (isNaN(priceNumber) || priceNumber < 0 || isNaN(stockNumer) || stockNumer < 0) {
      setFormError('Giá và tồn kho phải là số không âm.'); return;
    }
    setFormError('');
    setIsSubmitting(true);

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('unit', unit.trim());
    formData.append('price', priceNumber);
    formData.append('stockQuantity', stockNumer);
    if (selectedFile) {
      formData.append('productImage', selectedFile);
    }
    if (editingId && removeCurrentImage && !selectedFile) { // Chỉ gửi nếu đang sửa, muốn xóa và không có file mới
      formData.append('removeCurrentImage', 'true');
    }

    try {
      if (editingId) {
        await axios.put(`${API_URL}/api/products/${editingId}`, formData, axiosFormConfig);
        setApiFeedback({ type: 'success', message: 'Cập nhật thành công!' });
      } else {
        await axios.post(`${API_URL}/api/products`, formData, axiosFormConfig);
        setApiFeedback({ type: 'success', message: 'Thêm thành công!' });
      }
      resetForm();
      fetchProducts(editingId ? currentPage : 1, searchTerm);
    } catch (err) {
      const errMsg = err.response?.data?.error || err.response?.data?.message || 'Lỗi khi lưu.';
      setApiFeedback({ type: 'error', message: errMsg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = useCallback((product) => {
    setEditingId(product._id);
    setFormValues({
      name: product.name,
      unit: product.unit,
      price: product.price.toString(),
      stockQuantity: product.stockQuantity.toString(),
    });
    setSelectedFile(null); // Reset file đã chọn
    setPreviewImage(product.imageUrl ? getFullImageUrl(product.imageUrl) : null); // Hiển thị ảnh hiện tại của sản phẩm
    setEditingProductImageUrl(product.imageUrl ? getFullImageUrl(product.imageUrl) : null);
    setFormError('');
    setApiFeedback({ type: '', message: '' });
    setRemoveCurrentImage(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCancelEdit = useCallback(() => { resetForm(); setApiFeedback({ type: '', message: '' }); }, [resetForm]);

  const handleDelete = useCallback(async (id) => {
    if (!window.confirm("Xóa vật tư này?")) return;
    setIsSubmitting(true); setApiFeedback({ type: '', message: '' });
    try {
      await axios.delete(`${API_URL}/api/products/${id}`, axiosConfig);
      setApiFeedback({ type: 'success', message: 'Xóa thành công!' });
      if (editingId === id) resetForm();
      const isLast = productsData.products.length === 1 && currentPage > 1;
      const page = isLast ? currentPage - 1 : currentPage;
      fetchProducts(page, searchTerm);
      if (page !== currentPage) setCurrentPage(page);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Lỗi khi xóa.';
      setApiFeedback({ type: 'error', message: errMsg });
    } finally {
      setIsSubmitting(false);
    }
  }, [axiosConfig, editingId, fetchProducts, resetForm, productsData.products.length, currentPage, searchTerm]);
  
  const handleSearchChange = (e) => { setSearchTerm(e.target.value); setCurrentPage(1); };

  const Pagination = () => { /* ... (Giữ nguyên như trước) ... */ 
    if (productsData.totalPages <= 1) return null;
    return (
      <nav className="mt-6 flex items-center justify-between border-t border-slate-200 pt-3 sm:px-0" aria-label="Pagination">
        <div className="hidden sm:block"><p className="text-sm text-slate-700">Hiển thị <span className="font-medium">{(productsData.currentPage - 1) * ITEMS_PER_PAGE + 1}</span> - <span className="font-medium">{Math.min(productsData.currentPage * ITEMS_PER_PAGE, productsData.totalItems)}</span> / <span className="font-medium">{productsData.totalItems}</span></p></div>
        <div className="flex flex-1 justify-between sm:justify-end">
          <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={productsData.currentPage === 1 || isLoading} className="relative inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"><ChevronLeftIcon className="h-5 w-5 mr-1" /> Trước</button>
          <button onClick={() => setCurrentPage(p => Math.min(productsData.totalPages, p + 1))} disabled={productsData.currentPage === productsData.totalPages || isLoading} className="relative ml-3 inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Sau <ChevronRightIcon className="h-5 w-5 ml-1" /></button>
        </div>
      </nav>
    );
  };
  
  // ------ JSX START ------
  return (
    <div className="p-4 md:p-6 space-y-8">
      <header><h1 className="text-3xl font-bold tracking-tight text-slate-900">Quản lý vật tư</h1></header>
      <div className="bg-white p-6 rounded-xl shadow-xl">
        <h2 className="text-xl font-semibold text-slate-800 mb-6">{editingId ? "Chỉnh sửa vật tư" : "Thêm vật tư mới"}</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <InputField name="name" label="Tên vật tư" placeholder="VD: Thép hộp 50x100" value={formValues.name} onChange={handleInputChange} required />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField name="unit" label="Đơn vị tính" placeholder="VD: Cây, Kg" value={formValues.unit} onChange={handleInputChange} required />
            <InputField name="price" label="Đơn giá (VNĐ)" type="text" placeholder="VD: 150000" value={formValues.price} onChange={handleInputChange} required />
            <InputField name="stockQuantity" label="Tồn kho" type="number" value={formValues.stockQuantity} onChange={handleInputChange} min="0" required />
          </div>
          {/* <InputField name="description" label="Mô tả (Tùy chọn)" type="textarea" placeholder="Thông tin thêm về vật tư..." value={formValues.description} onChange={handleInputChange} rows="3" /> */}
          
          {/* Phần upload ảnh */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ảnh vật tư</label>
            <div className="mt-1 flex items-center gap-4">
                <span className="inline-block h-24 w-24 rounded-md overflow-hidden bg-slate-100 flex items-center justify-center">
                    {previewImage ? (
                        <img src={previewImage} alt="Xem trước" className="h-full w-full object-cover" />
                    ) : editingId && editingProductImageUrl ? (
                         <img src={editingProductImageUrl} alt="Ảnh hiện tại" className="h-full w-full object-cover" />
                    ) : (
                        <PhotoIcon className="h-12 w-12 text-slate-300" />
                    )}
                </span>
                <div className="flex flex-col">
                    <input
                        type="file"
                        id="productImage"
                        name="productImage"
                        accept="image/png, image/jpeg, image/gif, image/webp"
                        onChange={handleFileChange}
                        className="sr-only" // Ẩn input gốc
                        ref={fileInputRef}
                    />
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()} // Mở dialog chọn file
                        className="px-3 py-2 text-sm font-semibold text-indigo-600 bg-white rounded-md border border-indigo-300 hover:border-indigo-500 hover:text-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                        <ArrowUpTrayIcon className="h-5 w-5 inline-block mr-1.5 -ml-0.5" />
                        {selectedFile ? 'Thay đổi ảnh' : 'Tải ảnh lên'}
                    </button>
                    {selectedFile && (
                        <button type="button" onClick={() => { setSelectedFile(null); setPreviewImage(editingId ? editingProductImageUrl : null); if(fileInputRef.current) fileInputRef.current.value = "";}} className="mt-2 text-xs text-slate-500 hover:text-red-600">Hủy chọn</button>
                    )}
                    {/* Nút xóa ảnh hiện tại khi đang sửa */}
                    {editingId && editingProductImageUrl && !selectedFile && !removeCurrentImage && (
                        <button type="button" onClick={() => { setRemoveCurrentImage(true); setPreviewImage(null);}} className="mt-2 text-xs text-red-500 hover:text-red-700">Xóa ảnh hiện tại</button>
                    )}
                    {editingId && removeCurrentImage && (
                         <button type="button" onClick={() => { setRemoveCurrentImage(false); setPreviewImage(editingProductImageUrl);}} className="mt-2 text-xs text-slate-500 hover:text-slate-700">Hoàn tác xóa ảnh</button>
                    )}
                </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">Ảnh PNG, JPG, GIF, WEBP. Tối đa 5MB.</p>
          </div>


          {formError && <p className="text-sm text-red-600 bg-red-100 p-3 rounded-md">{formError}</p>}
          {apiFeedback.message && <p className={`text-sm p-3 rounded-md ${apiFeedback.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{apiFeedback.message}</p>}
          {/* ... (Nút submit và hủy) ... */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button type="submit" disabled={isSubmitting} className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-md font-semibold text-white transition-colors ${isSubmitting ? "bg-slate-400" : "bg-indigo-600 hover:bg-indigo-700"}`}>
              {isSubmitting ? <><svg className="animate-spin -ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"></circle><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.96 7.96 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75"></path></svg>Đang xử lý...</> : <>{editingId ? <PencilSquareIcon className="h-5 w-5 mr-1"/> : <PlusIcon className="h-5 w-5 mr-1"/>}{editingId ? 'Cập nhật' : 'Thêm vật tư'}</>}
            </button>
            {editingId && <button type="button" onClick={handleCancelEdit} disabled={isSubmitting} className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-md font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300"><XCircleIcon className="h-5 w-5 mr-1" />Hủy</button>}
          </div>
        </form>
      </div>
      {/* Table Section */}
      <div className="bg-white p-6 rounded-xl shadow-xl">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
          <h2 className="text-xl font-semibold text-slate-800">Danh sách vật tư</h2>
          <div className="relative w-full sm:w-72"> {/* Search input */}
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><MagnifyingGlassIcon className="h-5 w-5 text-slate-400" /></div>
            <input type="text" placeholder="Tìm theo tên vật tư..." value={searchTerm} onChange={handleSearchChange} className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
          </div>
        </div>
        {isLoading ? <p className="text-center text-slate-500 py-8">Đang tải...</p>
         : productsData.products.length === 0 ? ( /* Empty state */
          <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
            <CubeIcon className="w-12 h-12 text-slate-400 mx-auto mb-2" />
            <p className="text-slate-600 font-medium">{searchTerm ? "Không tìm thấy vật tư." : "Chưa có vật tư."}</p>
          </div>
        ) : ( /* Table and Pagination */
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[768px] text-sm text-left text-slate-500"> {/* min-w cho responsive */}
                <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                  <tr>
                    <th className="px-4 py-3 w-12">#</th>
                    <th className="px-4 py-3 w-20 text-center">Ảnh</th>
                    <th className="px-4 py-3">Tên vật tư</th>
                    <th className="px-4 py-3">Đơn vị tính</th>
                    <th className="px-4 py-3 text-right">Đơn giá</th>
                    <th className="px-3 py-2 text-right">Tồn kho</th>
                    <th className="px-3 py-2 text-right">Đã đặt trước</th>
                    <th className="px-3 py-2 text-right">Khả dụng</th>
                    <th className="px-4 py-3 text-center">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {productsData.products.map((p, i) => (
                    <tr key={p._id} className="bg-white border-b hover:bg-slate-50">
                      <td className="px-4 py-3">{(productsData.currentPage - 1) * ITEMS_PER_PAGE + i + 1}</td>
                      <td className="px-4 py-3">
                        <div className="w-12 h-12 rounded-md overflow-hidden bg-slate-100 mx-auto flex items-center justify-center">
                          {p.imageUrl ? (
                            <img src={getFullImageUrl(p.imageUrl)} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <PhotoIcon className="w-6 h-6 text-slate-300" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{p.name}</td>
                      <td className="px-4 py-3">{p.unit}</td>
                      <td className="px-4 py-3 text-right">{Number(p.price).toLocaleString('vi-VN')} VNĐ</td>
                      <td className="px-3 py-2 text-right">{p.stockQuantity.toLocaleString('vi-VN')}</td>
                      <td className="px-3 py-2 text-right">{p.reservedQuantity.toLocaleString('vi-VN')}</td>
                      <td className={`px-3 py-2 text-right font-semibold ${p.availableStock > 0 ? 'text-green-600' : 'text-red-600'}`}>{p.availableStock.toLocaleString('vi-VN')}</td>
                      <td className="px-4 py-3 flex items-center justify-center gap-2 h-full"> {/* h-full để căn giữa button */}
                        <button onClick={() => handleEdit(p)} disabled={isSubmitting} className="p-1.5 text-blue-600 hover:text-blue-800 rounded-full" title="Sửa"><PencilSquareIcon className="h-5 w-5" /></button>
                        <button onClick={() => handleDelete(p._id)} disabled={isSubmitting} className="p-1.5 text-red-600 hover:text-red-800 rounded-full" title="Xóa"><TrashIcon className="h-5 w-5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination />
          </>
        )}
        {apiFeedback.message && apiFeedback.message.includes('Không thể tải') && <p className="mt-4 text-sm text-red-600 p-3 rounded-md">{apiFeedback.message}</p>}
      </div>
    </div>
  );
};

export default ProductManagement;