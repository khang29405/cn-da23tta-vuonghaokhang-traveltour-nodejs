import {
  faChartLine,
  faMapLocationDot,
  faTags,
  faClipboardList,
  faStar,
  faUsers,
  faUserTie,
} from '@fortawesome/free-solid-svg-icons';

// path rỗng là trang mặc định của khu. Mục có ghi bước bên cạnh đang là trang tạm, bước đó sẽ thay bằng trang thật
// (gắn trang thật trong AppRouter.jsx).
export const adminMenu = [
  { path: '', label: 'Tổng quan', icon: faChartLine }, // Bước 33
  { path: 'tour', label: 'Tour', icon: faMapLocationDot },
  { path: 'danh-muc', label: 'Loại tour', icon: faTags },
  { path: 'don-dat-tour', label: 'Đơn đặt tour', icon: faClipboardList },
  { path: 'danh-gia', label: 'Đánh giá', icon: faStar }, // Bước 28
  { path: 'khach-hang', label: 'Khách hàng', icon: faUsers }, // Bước 35
  { path: 'nhan-vien', label: 'Nhân viên', icon: faUserTie }, // Bước 35
];

// Nhân viên chỉ xử lý đơn, không có các mục quản lý tour, khách hàng, nhân viên, thống kê.
// Cùng đường dẫn don-dat-tour với khu quản trị để trang chi tiết đơn (don-dat-tour/:id) vẫn sáng mục menu;
// vào /nhan-vien thì AppRouter chuyển sang mục này.
export const staffMenu = [{ path: 'don-dat-tour', label: 'Đơn đặt tour', icon: faClipboardList }];
