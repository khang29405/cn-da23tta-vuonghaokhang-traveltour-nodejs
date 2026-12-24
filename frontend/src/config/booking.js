import { faBuildingColumns, faMoneyBillWave } from '@fortawesome/free-solid-svg-icons';

// Giá trị khớp với backend (utils/constants.js); badge là lớp màu status-badge--... trong global.css
export const BOOKING_STATUS = {
  cho_xac_nhan: { label: 'Chờ xác nhận', badge: 'warning' },
  da_xac_nhan: { label: 'Đã xác nhận', badge: 'info' },
  hoan_tat: { label: 'Hoàn tất', badge: 'visible' },
  da_huy: { label: 'Đã hủy', badge: 'hidden' },
};

export const PAYMENT_STATUS = {
  chua_thanh_toan: { label: 'Chưa thanh toán', badge: 'hidden' },
  da_dat_coc: { label: 'Đã đặt cọc', badge: 'info' },
  da_thanh_toan: { label: 'Đã thanh toán', badge: 'visible' },
};

// Ai hủy đơn (backend: CANCELLED_BY). Đơn hủy trước Bước 46 đã được điền theo việc đơn có nhân viên xử lý hay không
export const CANCELLED_BY = {
  khach_hang: { staffLabel: 'Khách tự hủy', customerLabel: 'Bạn đã hủy đơn' },
  nhan_vien: { staffLabel: 'Nhân viên hủy', customerLabel: 'Nhân viên đã hủy đơn' },
  he_thong: { staffLabel: 'Hệ thống tự hủy', customerLabel: 'Hệ thống đã tự hủy đơn' },
};

// Giá trị lọc gộp chưa thanh toán và đã đặt cọc (backend: NOT_FULLY_PAID_FILTER), không phải trạng thái lưu trong CSDL
export const NOT_FULLY_PAID_FILTER = 'chua_tra_du';

// Icon giống cột Thanh toán ở Footer
export const PAYMENT_METHODS = [
  { value: 'Chuyển khoản', note: 'Khi đơn được xác nhận, chi tiết đơn có mã QR chuyển khoản và nút thanh toán qua VNPay', icon: faBuildingColumns },
  { value: 'Tiền mặt', note: 'Thanh toán tại văn phòng công ty', icon: faMoneyBillWave },
];

export const MY_BOOKINGS_PATH = '/don-cua-toi';
export const FAVORITES_PATH = '/tour-yeu-thich';

export const myBookingPath = (bookingId) => `${MY_BOOKINGS_PATH}/${bookingId}`;

// Phải trùng VNP_RETURN_URL trong backend/.env: VNPay đưa khách về đây kèm kết quả giao dịch
export const PAYMENT_RESULT_PATH = '/thanh-toan/ket-qua';

export const bookingPath = (tourId, departureId) =>
  departureId ? `/tour/${tourId}/dat-tour?lich=${departureId}` : `/tour/${tourId}/dat-tour`;
