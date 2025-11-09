// src/components/ProductList.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import { PlusCircleIcon, MagnifyingGlassIcon, ChevronLeftIcon, ChevronRightIcon, PhotoIcon } from "@heroicons/react/24/solid"; // PhotoIcon cho placeholder ảnh
// Không cần InputField chung ở đây nếu ô tìm kiếm được style riêng

const API_URL = process.env.REACT_APP_API_URL;
const ITEMS_PER_PAGE_PRODUCT_LIST = 4; // Số sản phẩm mỗi trang, có thể là 4 hoặc 6 tùy giao diện

// Helper function để tạo URL đầy đủ cho ảnh (nếu cần)
const getFullImageUrl = (imageUrl) => {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return imageUrl;
  return `${API_URL}/${imageUrl.startsWith('uploads/') ? '' : 'uploads/'}${imageUrl}`;
};


const ProductList = ({ onAddToQuotation, quotationItems, refreshFlag }) => {
  const [productsData, setProductsData] = useState({ products: [], currentPage: 1, totalPages: 1, totalItems: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = localStorage.getItem("adminToken"); // Giả sử API có thể cần token
  const axiosConfig = useMemo(() => (token ? { headers: { Authorization: `Bearer ${token}` } } : {}), [token]);


  const fetchProducts = useCallback(async (pageToFetch = 1, currentSearchTerm = '') => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pageToFetch,
        limit: ITEMS_PER_PAGE_PRODUCT_LIST,
        search: currentSearchTerm,
      };
      const res = await axios.get(`${API_URL}/api/products`, { ...axiosConfig, params });
      setProductsData(res.data); // Backend trả về { products, currentPage, totalPages, totalItems }
    } catch (err) {
      console.error("Error fetching products:", err);
      setProductsData({ products: [], currentPage: 1, totalPages: 1, totalItems: 0 });
      setError("Không thể tải danh sách vật tư.");
    } finally {
      setLoading(false);
    }
  }, [axiosConfig]); // Chỉ phụ thuộc vào axiosConfig

  useEffect(() => {
    // Debounce searchTerm có thể hữu ích ở đây nếu API call tốn kém
    fetchProducts(currentPage, searchTerm);
  }, [fetchProducts, currentPage, searchTerm, refreshFlag]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset về trang 1 khi thực hiện tìm kiếm mới
  };
  
  const ProductCard = ({ product }) => {
    const isAdded = quotationItems.some(item => item._id === product._id);
    const canBeAdded = product.availableStock > 0;
    const imageUrl = getFullImageUrl(product.imageUrl);

    return (
      <div className={`rounded-lg shadow-md overflow-hidden transition-all duration-300 flex flex-col ${(isAdded || !canBeAdded) ? "bg-indigo-50 ring-1 ring-indigo-200" : "bg-slate-50 hover:shadow-lg"}`}>
        <div className="p-3 flex-grow">
          <div className="flex items-start justify-between mb-1.5">
            <h3 className="text-[0.9rem] font-semibold text-slate-700 leading-tight flex-1 pr-2 line-clamp-2" title={product.name}>{product.name}</h3>
            <div className="w-12 h-12 bg-slate-200 rounded flex items-center justify-center shrink-0 ml-2">
                {imageUrl ? (
                    <img src={imageUrl} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                    <PhotoIcon className="w-6 h-6 text-slate-400" />
                )}
            </div>
          </div>
          <p className="text-xs text-slate-500">ĐVT: {product.unit}</p>
          <p className="text-sm font-medium text-indigo-600 mt-1">{product.price.toLocaleString('vi-VN')} VNĐ</p>
          <p className={`text-xs mt-1 ${canBeAdded ? 'text-green-600' : 'text-red-600'}`}>
            Khả dụng: {product.availableStock.toLocaleString('vi-VN')}
            {/* {product.availableStock === 0 && <span className="italic"> (Hết hàng)</span>} */}
          </p>
        </div>
        <button
          className={`w-full px-3 py-2 text-xs font-medium flex items-center justify-center gap-1 ${(isAdded || !canBeAdded) ? "bg-slate-300 text-slate-500 cursor-not-allowed" : "bg-indigo-500 text-white hover:bg-indigo-600"}`}
          onClick={() => !isAdded && onAddToQuotation(product)}
          disabled={isAdded || !canBeAdded}
        >
          <PlusCircleIcon className="h-4 w-4" />{isAdded ? "Đã thêm" : canBeAdded ? "Thêm vào báo giá" : "Hết hàng"}
        </button>
      </div>
    );
  };

  const PaginationControls = () => {
    if (productsData.totalPages <= 1) return null;
    return (
        <div className="mt-4 flex justify-center items-center space-x-2">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={productsData.currentPage === 1 || loading} className="p-1.5 rounded-md hover:bg-slate-200 disabled:opacity-50"><ChevronLeftIcon className="h-5 w-5 text-slate-600"/></button>
            <span className="text-sm text-slate-700">Trang {productsData.currentPage} / {productsData.totalPages}</span>
            <button onClick={() => setCurrentPage(p => Math.min(productsData.totalPages, p + 1))} disabled={productsData.currentPage === productsData.totalPages || loading} className="p-1.5 rounded-md hover:bg-slate-200 disabled:opacity-50"><ChevronRightIcon className="h-5 w-5 text-slate-600"/></button>
        </div>
    );
  };

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow-lg">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-3">
        <h2 className="text-xl md:text-2xl font-semibold text-slate-800 whitespace-nowrap">Vật tư</h2>
        {/* Ô tìm kiếm được style lại */}
        <div className="relative w-full sm:max-w-xs"> {/* Giới hạn chiều rộng của ô tìm kiếm */}
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-4 w-4 text-slate-400" />
            </div>
            <input 
                type="text"
                placeholder="Tìm kiếm"
                value={searchTerm}
                onChange={handleSearchChange}
                className="block w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md leading-5 bg-white placeholder-slate-400 focus:outline-none focus:placeholder-slate-300 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
        </div>
      </div>

      {loading && <div className="p-4 text-center text-slate-500">Đang tải danh sách vật tư...</div>}
      {!loading && error && <div className="p-4 text-center text-red-500">{error}</div>}
      
      {!loading && !error && productsData.products.length === 0 ? (
        <p className="text-slate-500 text-sm text-center py-5">
          {searchTerm ? `Không tìm thấy vật tư nào khớp với "${searchTerm}".` : "Không có vật tư nào."}
        </p>
      ) : !loading && !error && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"> {/* Giữ 2 cột trên sm */}
            {productsData.products.map(product => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
          <PaginationControls />
        </>
      )}
    </div>
  );
};

export default ProductList;