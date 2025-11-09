// src/components/AdminLayout.jsx
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  CubeIcon,
  ClipboardDocumentListIcon,
  UsersIcon,
  ClockIcon,
  ChartPieIcon,            // Icon cho Tổng quan (Dashboard)
  ArchiveBoxIcon,          // Icon cho Đơn hàng (Orders)
  CalendarDaysIcon,        // Icon cho Lịch giao hàng
  // DocumentTextIcon, 
  ArrowLeftOnRectangleIcon,
  BuildingStorefrontIcon, // Icon ví dụ cho logo/tên panel
} from "@heroicons/react/24/outline"; // Hoặc dùng 'solid' tùy sở thích

const AdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path || (path !== "/" && location.pathname.startsWith(path));

  const navLinks = [
    { to: "/products", text: "Quản lý vật tư", icon: CubeIcon },
    { to: "/quotation-builder", text: "Tạo báo giá", icon: ClipboardDocumentListIcon },
    { to: "/customers", text: "Quản lý khách hàng", icon: UsersIcon },
    { to: "/dashboard", text: "Tổng quan", icon: ChartPieIcon },
    { to: "/quotation-history", text: "Lịch sử báo giá", icon: ClockIcon },
    { to: "/orders", text: "Đơn hàng", icon: ArchiveBoxIcon },
    { to: "/delivery-calendar", text: "Lịch giao hàng", icon: CalendarDaysIcon },
    // Thêm các link khác nếu cần
  ];

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    navigate("/login"); // Sử dụng navigate thay vì window.location.href để SPA hoạt động tốt hơn
  };

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 p-4 flex flex-col space-y-2 shadow-lg">
        {/* Logo/Panel Name */}
        <div className="flex items-center space-x-3 px-3 py-4 mb-4 border-b border-slate-700">
          <BuildingStorefrontIcon className="h-8 w-8 text-sky-500" />
          <h1 className="text-xl font-semibold text-white">PHU QUY</h1>
        </div>

        {/* Navigation Links */}
        <nav className="flex-grow">
          {navLinks.map((link) => {
            const IconComponent = link.icon;
            const active = isActive(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`
                  flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors duration-150 ease-in-out
                  ${
                    active
                      ? "bg-sky-600 text-white font-medium shadow-md"
                      : "hover:bg-slate-700 hover:text-sky-400"
                  }
                `}
              >
                <IconComponent className={`h-5 w-5 ${active ? 'text-white' : 'text-slate-400 group-hover:text-sky-400'}`} />
                <span>{link.text}</span>
              </Link>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className="mt-auto pt-4 border-t border-slate-700">
          <button
            onClick={handleLogout}
            className="
              flex items-center space-x-3 w-full px-3 py-3 rounded-lg 
              text-slate-300 hover:bg-red-600 hover:text-white 
              transition-colors duration-150 ease-in-out group
            "
          >
            <ArrowLeftOnRectangleIcon className="h-5 w-5 text-slate-400 group-hover:text-white" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;