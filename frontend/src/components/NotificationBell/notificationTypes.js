import {
  faBan,
  faCalendarXmark,
  faCartPlus,
  faCircleCheck,
  faHourglassEnd,
  faHourglassHalf,
  faStar,
  faWallet,
} from '@fortawesome/free-solid-svg-icons';
import { ROLES, ADMIN_PATH, STAFF_PATH } from '../../config/roles.js';
import { myBookingPath } from '../../config/booking.js';

// Khóa khớp cột THONG_BAO.loai ở backend. Mỗi loại một icon và lời gọi hành động riêng; màu (tone) theo chức năng,
// trùng màu nhãn trạng thái đơn: chờ xác nhận cam, đã xác nhận xanh dương, đã thanh toán xanh lá, hủy đỏ
export const NOTIFICATION_TYPES = {
  nhac_coc: { icon: faHourglassHalf, tone: 'warning', action: 'Đặt cọc' },
  nhac_tra_du: { icon: faHourglassEnd, tone: 'warning', action: 'Thanh toán' },
  xac_nhan_don: { icon: faCircleCheck, tone: 'primary', action: 'Thanh toán' },
  ghi_nhan_thanh_toan: { icon: faWallet, tone: 'success', action: 'Xem đơn' },
  huy_don: { icon: faBan, tone: 'danger', action: 'Xem đơn' },
  moi_danh_gia: { icon: faStar, tone: 'rating', action: 'Viết đánh giá' },
  don_moi: { icon: faCartPlus, tone: 'warning', action: 'Xác nhận đơn' },
  lich_bi_huy: { icon: faCalendarXmark, tone: 'danger', action: 'Xử lý đơn' },
};

export const DEFAULT_TYPE = { icon: faWallet, tone: 'primary', action: 'Xem đơn' };

// CSDL chỉ lưu mã đơn; trang mở ra tùy vai trò người xem (quản trị xem đơn trong khu quản trị)
export const getNotificationLink = (notification, role) => {
  if (!notification.ma_don) return null;
  if (role === ROLES.CUSTOMER) return myBookingPath(notification.ma_don);
  return `${role === ROLES.ADMIN ? ADMIN_PATH : STAFF_PATH}/don-dat-tour/${notification.ma_don}`;
};
