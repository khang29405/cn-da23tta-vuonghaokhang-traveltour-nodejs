import { Navigate, Routes, Route } from 'react-router-dom';
import Layout from '../components/Layout/Layout.jsx';
import DashboardLayout from '../components/DashboardLayout/DashboardLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import GuestRoute from './GuestRoute.jsx';
import HomePage from '../pages/public/HomePage.jsx';
import ToursPage from '../pages/public/ToursPage.jsx';
import TourDetailPage from '../pages/public/TourDetailPage.jsx';
import LoginPage from '../pages/public/LoginPage.jsx';
import RegisterPage from '../pages/public/RegisterPage.jsx';
import ForgotPasswordPage from '../pages/public/ForgotPasswordPage.jsx';
import ResetPasswordPage from '../pages/public/ResetPasswordPage.jsx';
import NotFoundPage from '../pages/public/NotFoundPage.jsx';
import PolicyPage from '../pages/public/PolicyPage.jsx';
import DestinationsPage from '../pages/public/DestinationsPage.jsx';
import ContactPage from '../pages/public/ContactPage.jsx';
import BookingPage from '../pages/customer/BookingPage.jsx';
import BookingSuccessPage from '../pages/customer/BookingSuccessPage.jsx';
import MyBookingsPage from '../pages/customer/MyBookingsPage.jsx';
import MyBookingDetailPage from '../pages/customer/MyBookingDetailPage.jsx';
import PaymentResultPage from '../pages/customer/PaymentResultPage.jsx';
import FavoritesPage from '../pages/customer/FavoritesPage.jsx';
import ProfilePage from '../pages/customer/ProfilePage.jsx';
import ManageBookingsPage from '../pages/staff/ManageBookingsPage.jsx';
import ContactRequestsPage from '../pages/staff/ContactRequestsPage.jsx';
import ReviewListPage from '../pages/admin/review/ReviewListPage.jsx';
import StatisticsPage from '../pages/admin/statistics/StatisticsPage.jsx';
import CustomerListPage from '../pages/admin/user/CustomerListPage.jsx';
import StaffListPage from '../pages/admin/user/StaffListPage.jsx';
import ManageBookingDetailPage from '../pages/staff/ManageBookingDetailPage.jsx';
import CategoryPage from '../pages/admin/category/CategoryPage.jsx';
import TourListPage from '../pages/admin/tour/TourListPage.jsx';
import TourFormPage from '../pages/admin/tour/TourFormPage.jsx';
import { ROLES, ADMIN_PATH, STAFF_PATH, PROFILE_PATH } from '../config/roles.js';
import { adminMenu, staffMenu } from '../config/dashboardMenus.js';
import { PAYMENT_RESULT_PATH } from '../config/booking.js';

// Thêm mục vào dashboardMenus.js thì phải khai báo trang của mục đó ở đây
const adminPages = {
  '': StatisticsPage,
  tour: TourListPage,
  'danh-muc': CategoryPage,
  'don-dat-tour': ManageBookingsPage,
  'danh-gia': ReviewListPage,
  'yeu-cau-tu-van': ContactRequestsPage,
  'khach-hang': CustomerListPage,
  'nhan-vien': StaffListPage,
};

const staffPages = {
  'don-dat-tour': ManageBookingsPage,
  'yeu-cau-tu-van': ContactRequestsPage,
};

const renderMenuRoutes = (menu, pages) =>
  menu.map(({ path }) => {
    const Page = pages[path];
    return path ? <Route key={path} path={path} element={<Page />} /> : <Route key="index" index element={<Page />} />;
  });

const AppRouter = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path="tour" element={<ToursPage />} />
      <Route path="tour/:tourId" element={<TourDetailPage />} />
      <Route path="diem-den" element={<DestinationsPage />} />
      <Route path="lien-he" element={<ContactPage />} />
      <Route path="chinh-sach" element={<PolicyPage />} />
      {/* Không bắt đăng nhập: hết phiên trong lúc ở trang VNPay thì kết quả vẫn được gửi về backend ghi nhận */}
      <Route path={PAYMENT_RESULT_PATH.slice(1)} element={<PaymentResultPage />} />
      <Route element={<GuestRoute />}>
        <Route path="dang-nhap" element={<LoginPage />} />
        <Route path="dang-ky" element={<RegisterPage />} />
        <Route path="quen-mat-khau" element={<ForgotPasswordPage />} />
        <Route path="dat-lai-mat-khau" element={<ResetPasswordPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Route>

    {/* ProtectedRoute đứng ngoài Layout vì trang 403 của nó đã tự bọc Layout */}
    <Route element={<ProtectedRoute roles={[ROLES.CUSTOMER]} />}>
      <Route element={<Layout />}>
        <Route path="tour/:tourId/dat-tour" element={<BookingPage />} />
        <Route path="dat-tour/thanh-cong/:bookingId" element={<BookingSuccessPage />} />
        <Route path="don-cua-toi" element={<MyBookingsPage />} />
        <Route path="don-cua-toi/:bookingId" element={<MyBookingDetailPage />} />
        <Route path="tour-yeu-thich" element={<FavoritesPage />} />
      </Route>
    </Route>

    {/* Hồ sơ dành cho mọi vai trò đã đăng nhập nên không giới hạn roles */}
    <Route element={<ProtectedRoute />}>
      <Route element={<Layout />}>
        <Route path={PROFILE_PATH} element={<ProfilePage />} />
      </Route>
    </Route>

    {/* Quản trị viên kế thừa quyền nhân viên nên vào được cả khu nhân viên */}
    <Route element={<ProtectedRoute roles={[ROLES.STAFF, ROLES.ADMIN]} />}>
      <Route path={STAFF_PATH} element={<DashboardLayout title="Nhân viên" basePath={STAFF_PATH} menu={staffMenu} />}>
        <Route index element={<Navigate to="don-dat-tour" replace />} />
        {renderMenuRoutes(staffMenu, staffPages)}
        <Route path="don-dat-tour/:bookingId" element={<ManageBookingDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
      <Route path={ADMIN_PATH} element={<DashboardLayout title="Quản trị" basePath={ADMIN_PATH} menu={adminMenu} />}>
        {renderMenuRoutes(adminMenu, adminPages)}
        <Route path="tour/them" element={<TourFormPage />} />
        <Route path="tour/:tourId" element={<TourFormPage />} />
        <Route path="don-dat-tour/:bookingId" element={<ManageBookingDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
);

export default AppRouter;
