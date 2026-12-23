import {
  faChartLine,
  faMapLocationDot,
  faTags,
  faClipboardList,
  faHeadset,
  faStar,
  faUsers,
  faUserTie,
} from '@fortawesome/free-solid-svg-icons';

// countKey: mục có số nhắc việc bên cạnh nhãn, DashboardLayout lấy số theo khóa này
export const NEW_CONTACT_REQUESTS = 'newContactRequests';

// path rỗng là trang mặc định của khu. Trang của từng mục gắn trong AppRouter.jsx.
export const adminMenu = [
  { path: '', label: 'Tổng quan', icon: faChartLine },
  { path: 'tour', label: 'Tour', icon: faMapLocationDot },
  { path: 'danh-muc', label: 'Loại tour', icon: faTags },
  { path: 'don-dat-tour', label: 'Đơn đặt tour', icon: faClipboardList },
  { path: 'yeu-cau-tu-van', label: 'Yêu cầu tư vấn', icon: faHeadset, countKey: NEW_CONTACT_REQUESTS },
  { path: 'danh-gia', label: 'Đánh giá', icon: faStar },
  { path: 'khach-hang', label: 'Khách hàng', icon: faUsers },
  { path: 'nhan-vien', label: 'Nhân viên', icon: faUserTie },
];

// Nhân viên chỉ xử lý đơn và yêu cầu tư vấn, không có các mục quản lý tour, khách hàng, nhân viên, thống kê.
// Cùng đường dẫn don-dat-tour với khu quản trị để trang chi tiết đơn (don-dat-tour/:id) vẫn sáng mục menu;
// vào /nhan-vien thì AppRouter chuyển sang mục này.
export const staffMenu = [
  { path: 'don-dat-tour', label: 'Đơn đặt tour', icon: faClipboardList },
  { path: 'yeu-cau-tu-van', label: 'Yêu cầu tư vấn', icon: faHeadset, countKey: NEW_CONTACT_REQUESTS },
];
