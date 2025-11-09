// src/pages/QuotationBuilderPage.jsx
import React, { useState } from "react";
import ProductList from "../components/ProductList";
import QuotationBuilder from "../components/QuotationBuilder";
import CustomerSelector from "../components/CustomerSelector";

const QuotationBuilderPage = () => {
  const [quotationItems, setQuotationItems] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [refreshProductsFlag, setRefreshProductsFlag] = useState(false); // Cập nhật stockQuantity

  const handleQuotationSubmitted = () => {
    // Toggle để ProductList nhận biết và gọi lại fetch
    setRefreshProductsFlag(prev => !prev);
  };

  const handleAddToQuotation = (productToAdd) => {
    setQuotationItems((prevItems) => {
      const existingItem = prevItems.find((item) => item._id === productToAdd._id);
      if (existingItem) {
        alert(`${productToAdd.name} đã có trong báo giá.`);
        return prevItems;
      }
      return [...prevItems, { ...productToAdd, quantity: 1 }];
    });
  };
  
  // Callback khi khách hàng mới được tạo trong QuotationBuilder
  const handleCustomerCreated = (newCustomer) => {
    // Có thể bạn muốn cập nhật lại danh sách khách hàng trong CustomerSelector nếu nó cache dữ liệu
    // Hoặc chỉ đơn giản là chọn khách hàng vừa tạo
    setSelectedCustomer(newCustomer);
    console.log("Khách hàng mới đã được tạo và chọn:", newCustomer);
  };


  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Tạo Báo Giá Nhanh
        </h1>
        <p className="mt-2 text-lg text-slate-600">
          Chọn vật tư, khách hàng và gửi báo giá chuyên nghiệp.
        </p>
      </header>

      <div className="max-w-7xl mx-auto">
        <div className="lg:grid lg:grid-cols-12 lg:gap-x-8 lg:items-start"> {/* items-start để các cột không bị kéo dài bằng nhau */}
          {/* Left Column: Products and Customer Selector */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-8">
            <div className="bg-white p-6 rounded-xl shadow-lg sticky top-8 z-20"> {/* sticky để form chọn KH cố định khi cuộn */}
               <CustomerSelector
                 selectedCustomer={selectedCustomer}
                 setSelectedCustomer={setSelectedCustomer}
               />
            </div>
            <div className="mt-8 lg:mt-0"> {/* Thêm khoảng cách nếu cần, hoặc bỏ mt-8 lg:mt-0 này */}
                <ProductList
                  onAddToQuotation={handleAddToQuotation}
                  quotationItems={quotationItems}
                  refreshFlag={refreshProductsFlag} // Cập nhật stockQuantity
                />
            </div>
          </div>

          {/* Right Column: Quotation Builder */}
          <div className="mt-8 lg:mt-0 lg:col-span-7 xl:col-span-8">
            <QuotationBuilder
              quotationItems={quotationItems}
              setQuotationItems={setQuotationItems}
              selectedCustomer={selectedCustomer}
              onCustomerCreated={handleCustomerCreated} // Truyền callback
              onQuotationSubmitted={handleQuotationSubmitted} // Cập nhật stockQuantity
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuotationBuilderPage;