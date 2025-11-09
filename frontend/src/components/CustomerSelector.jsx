// src/components/CustomerSelector.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import debounce from 'lodash/debounce'; // Hoặc dùng hook useDebounce
import { MagnifyingGlassIcon, XCircleIcon } from '@heroicons/react/24/outline';

const API_URL = process.env.REACT_APP_API_URL;

const CustomerSelector = ({ selectedCustomer, setSelectedCustomer }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const token = localStorage.getItem("adminToken"); // Giả sử API cần token

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSearch = useCallback(
    debounce(async (term) => {
      if (term.length < 2) { // Chỉ tìm khi có ít nhất 2 ký tự
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }
      setIsLoading(true);
      try {
        const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
        const res = await axios.get(`${API_URL}/api/customers`, {
          ...config,
          params: { search: term, limit: 5 } // Giới hạn kết quả tìm kiếm
        });
        setSearchResults(res.data.customers || []); // Backend trả về {customers: []}
        setShowDropdown(true);
      } catch (error) {
        console.error('Lỗi tìm kiếm khách hàng:', error);
        setSearchResults([]);
      }
      setIsLoading(false);
    }, 500), // Thời gian debounce 500ms
    [token] // Thêm token vào dependency nếu cần
  );

  useEffect(() => {
    if (searchTerm) {
      debouncedSearch(searchTerm);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
      debouncedSearch.cancel(); // Hủy debounce nếu searchTerm rỗng
    }
    return () => debouncedSearch.cancel(); // Cleanup debounce khi unmount
  }, [searchTerm, debouncedSearch]);

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setSearchTerm(customer.name); // Hiển thị tên khách hàng đã chọn trong input
    setShowDropdown(false);
    setSearchResults([]);
  };

  const handleClearSelection = () => {
    setSelectedCustomer(null);
    setSearchTerm('');
    setSearchResults([]);
    setShowDropdown(false);
  };

  // Hiển thị tên khách hàng đã chọn nếu có, và không đang gõ tìm kiếm
  useEffect(() => {
    if (selectedCustomer && !searchTerm && !showDropdown) {
        setSearchTerm(selectedCustomer.name);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCustomer]);


  return (
    <div className="relative">
      <h2 className="text-xl md:text-2xl mb-3 font-semibold text-slate-800 whitespace-nowrap">
        Khách hàng
      </h2>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MagnifyingGlassIcon className="h-5 w-5 text-slate-400" aria-hidden="true" />
        </div>
        <input
          type="text"
          id="customerSearch"
          className="w-full pl-10 pr-10 py-2 border border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          placeholder="Nhập tên, email hoặc SĐT..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (selectedCustomer) setSelectedCustomer(null); // Xóa selection cũ khi bắt đầu gõ mới
          }}
          onFocus={() => searchTerm && searchResults.length > 0 && setShowDropdown(true)}
          onBlur={() => setTimeout(() => setShowDropdown(false), 150)} // Delay để cho phép click vào dropdown
        />
        {searchTerm && (
          <button
            type="button"
            onClick={handleClearSelection}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
            title="Xóa tìm kiếm / bỏ chọn"
          >
            <XCircleIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-slate-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {isLoading ? (
            <div className="p-3 text-sm text-slate-500">Đang tìm kiếm...</div>
          ) : searchResults.length > 0 ? (
            searchResults.map((customer) => (
              <div
                key={customer._id}
                className="p-3 hover:bg-indigo-50 cursor-pointer text-sm"
                onClick={() => handleSelectCustomer(customer)}
              >
                <p className="font-medium text-slate-700">{customer.name}</p>
                <p className="text-xs text-slate-500">{customer.email} - {customer.phone}</p>
              </div>
            ))
          ) : (
            searchTerm.length >=2 && <div className="p-3 text-sm text-slate-500">Không tìm thấy khách hàng.</div>
          )}
        </div>
      )}
      {!selectedCustomer && !showDropdown && searchTerm === '' && (
         <p className="mt-2 text-xs text-slate-500">
            Hoặc bạn có thể nhập thông tin khách hàng mới trực tiếp trong bảng báo giá.
        </p>
      )}
    </div>
  );
};

export default CustomerSelector;