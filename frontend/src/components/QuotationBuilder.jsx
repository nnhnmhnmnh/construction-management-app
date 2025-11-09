// src/components/QuotationBuilder.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { PaperAirplaneIcon, TrashIcon, ShoppingCartIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import InputField from '../components/InputField';

const API_URL = process.env.REACT_APP_API_URL;

const QuotationBuilder = ({ quotationItems, setQuotationItems, selectedCustomer, onCustomerCreated, onQuotationSubmitted }) => {
  const [customerDetails, setCustomerDetails] = useState({ name: "", email: "", phone: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const token = localStorage.getItem("adminToken"); // Cần token để tạo khách hàng và báo giá

  useEffect(() => {
    if (selectedCustomer) {
      setCustomerDetails({
        name: selectedCustomer.name,
        email: selectedCustomer.email,
        phone: selectedCustomer.phone,
      });
    } else {
      // Giữ lại thông tin đã nhập nếu người dùng bỏ chọn khách hàng có sẵn
      // setCustomerDetails({ name: "", email: "", phone: "" });
    }
  }, [selectedCustomer]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCustomerDetails(prev => ({ ...prev, [name]: value }));
  };

  const handleQuantityChange = (id, quantity, availableStock) => {
    const numQuantity = Number(quantity);
    if ((numQuantity < 1 || numQuantity > availableStock) && quantity !== "") return;
    setQuotationItems(prev =>
      prev.map(item => item._id === id ? { ...item, quantity: numQuantity } : item)
    );
  };

  const handleRemoveItem = (id) => setQuotationItems(prev => prev.filter(item => item._id !== id));
  const calculateTotal = () => quotationItems.reduce((total, item) => total + (item.price * (item.quantity || 1)), 0);

  const handleSubmit = async () => {
    if (!customerDetails.email.trim() || !customerDetails.name.trim() || !customerDetails.phone.trim()) {
      alert("Vui lòng nhập đầy đủ thông tin khách hàng."); return;
    }
    if (!/^\S+@\S+\.\S+$/.test(customerDetails.email.trim())) {
      alert("Địa chỉ email không hợp lệ."); return;
    }
    if (quotationItems.length === 0) {
      alert("Vui lòng thêm ít nhất một vật tư vào báo giá."); return;
    }

    setIsSubmitting(true);
    let customerToSubmit = { ...customerDetails };
    let newCustomerId = selectedCustomer?._id || null;

    // 1. Nếu không có selectedCustomer (tức là nhập mới), thì tạo khách hàng mới trước
    if (!selectedCustomer && token) { // Chỉ tạo KH mới nếu có token (admin)
      try {
        const customerPayload = {
          name: customerDetails.name.trim(),
          email: customerDetails.email.trim(),
          phone: customerDetails.phone.trim(),
        };
        const customerRes = await axios.post(`${API_URL}/api/customers`, customerPayload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        newCustomerId = customerRes.data._id; // Lấy ID của khách hàng vừa tạo
        customerToSubmit.id = newCustomerId;
        if(onCustomerCreated) onCustomerCreated(customerRes.data); // Thông báo KH mới đã được tạo
        console.log("Khách hàng mới đã được tạo:", customerRes.data);
      } catch (customerErr) {
        console.error("Lỗi khi tạo khách hàng mới:", customerErr.response?.data || customerErr.message);
        // Quyết định có dừng lại không nếu không tạo được KH?
        // Hiện tại vẫn tiếp tục gửi báo giá với thông tin KH đã nhập
        // alert(`Không thể tạo khách hàng mới: ${customerErr.response?.data?.error || 'Lỗi không xác định'}. Báo giá sẽ được gửi với thông tin đã nhập.`);
        // Hoặc dừng hẳn:
        // setIsSubmitting(false);
        // return;
      }
    } else if (selectedCustomer) {
        customerToSubmit.id = selectedCustomer._id;
    }


    // 2. Tạo và gửi báo giá
    const quotationPayload = {
      customer: { // Backend quotationController cần xử lý customer.id hoặc customer object
        id: newCustomerId, // ID của khách hàng (mới hoặc đã chọn)
        name: customerDetails.name.trim(),
        email: customerDetails.email.trim(),
        phone: customerDetails.phone.trim(),
      },
      items: quotationItems.map(item => ({
        productId: item._id,
        name: item.name,
        quantity: item.quantity || 1,
        unit: item.unit,
        unitPrice: item.price,
        total: item.price * (item.quantity || 1)
      })),
      totalAmount: calculateTotal(),
    };

    try {
      const quotationConfig = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      await axios.post(`${API_URL}/api/quotations/send`, quotationPayload, quotationConfig);
      alert("Báo giá đã được tạo và gửi qua email thành công!");
      setQuotationItems([]);
      // Chỉ reset form KH nếu không phải là KH đã được chọn từ CustomerSelector
      if (!selectedCustomer) {
        setCustomerDetails({ name: "", email: "", phone: "" });
      }

      if (typeof onQuotationSubmitted === "function") {
        onQuotationSubmitted(); // Báo cho cha là đã tạo xong
      }
    } catch (err) {
      console.error("Lỗi khi tạo báo giá:", err.response?.data || err.message);
      alert(`Có lỗi xảy ra khi tạo báo giá: ${err.response?.data?.message || err.message}.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ... (Phần JSX giữ nguyên hoặc tùy chỉnh lại một chút nếu cần)
  // Ví dụ: thêm icon UserPlusIcon vào nút submit nếu là tạo khách hàng mới
  const submitButtonText = editingId => {
    if (isSubmitting) return "Đang xử lý...";
    if (!selectedCustomer && customerDetails.name && customerDetails.email && customerDetails.phone) {
        return <> <UserPlusIcon className="h-5 w-5 mr-1" /> Tạo KH & Gửi báo giá</>;
    }
    return <> <PaperAirplaneIcon className="h-5 w-5 mr-1" /> Gửi báo giá </>;
  };


  return (
    <div className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-2xl font-semibold text-slate-800 mb-6">Chi tiết Báo giá</h2>
      {/* Customer Information */}
      <div className="mb-6 p-4 border border-slate-200 rounded-lg bg-slate-50">
        <h3 className="text-lg font-medium text-slate-700 mb-3">Thông tin khách hàng</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Tên khách hàng" name="name" placeholder="Nhập tên khách hàng" value={customerDetails.name} onChange={handleInputChange} disabled={!!selectedCustomer && !!token} required />
          <InputField label="Email nhận báo giá" type="email" name="email" placeholder="Nhập email" value={customerDetails.email} onChange={handleInputChange} disabled={!!selectedCustomer && !!token} required />
          <div className="md:col-span-2">
             <InputField label="Số điện thoại" name="phone" placeholder="Nhập số điện thoại" value={customerDetails.phone} onChange={handleInputChange} disabled={!!selectedCustomer && !!token} required />
          </div>
        </div>
      </div>

      {/* Quotation Items */}
      <h3 className="text-lg font-medium text-slate-700 mb-3">Vật tư trong báo giá</h3>
      {quotationItems.length === 0 ? (
        <div className="text-center py-10 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50">
          <ShoppingCartIcon className="h-12 w-12 text-slate-400 mx-auto mb-2" />
          <p className="text-slate-500">Chưa có vật tư nào được thêm.</p>
          <p className="text-sm text-slate-400 mt-1">Hãy chọn vật tư từ danh sách.</p>
        </div>
      ) : (
        <div className="space-y-3 mb-6 max-h-[300px] overflow-y-auto pr-2"> {/* Giới hạn chiều cao và cho phép cuộn */}
          {quotationItems.map(item => (
            <div key={item._id} className="flex items-center gap-x-3 p-3 border border-slate-200 rounded-md hover:bg-slate-50 text-sm">
              <div className="flex-grow min-w-0"> {/* min-w-0 để truncate hoạt động */}
                <p className="font-medium text-slate-700 truncate" title={item.name}>{item.name}</p>
                <p className="text-xs text-slate-500">ĐVT: {item.unit}</p>
              </div>
              <input type="number" min="1" max={item.availableStock} className="w-16 px-2 py-1 border border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-center" value={item.quantity || 1} onChange={e => handleQuantityChange(item._id, e.target.value, item.availableStock)} onBlur={e => { if (e.target.value === "" || Number(e.target.value) < 1) handleQuantityChange(item._id, 1, item.availableStock);}} />
              <p className="text-slate-600 w-24 text-right shrink-0">× {item.price.toLocaleString('vi-VN')}</p>
              <p className="font-semibold text-indigo-600 w-28 text-right shrink-0">{(item.price * (item.quantity || 1)).toLocaleString('vi-VN')} VNĐ</p>
              <button onClick={() => handleRemoveItem(item._id)} className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 shrink-0" title="Xóa"><TrashIcon className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}

      {/* Total and Submit */}
      {quotationItems.length > 0 && (
        <div className="mt-8 pt-6 border-t border-slate-200">
          <div className="flex justify-end items-center mb-6">
            <span className="text-lg text-slate-600 mr-2">Tổng cộng:</span>
            <span className="text-2xl font-bold text-indigo-700">{calculateTotal().toLocaleString('vi-VN')} VNĐ</span>
          </div>
          <button
            className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold text-white transition-colors duration-150 ease-in-out ${isSubmitting ? "bg-slate-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"}`}
            onClick={handleSubmit}
            disabled={isSubmitting || quotationItems.length === 0}
          >
            {submitButtonText()}
          </button>
        </div>
      )}
    </div>
  );
};

export default QuotationBuilder;