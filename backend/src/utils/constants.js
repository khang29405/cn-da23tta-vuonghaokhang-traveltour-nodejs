// Giá trị cố định khớp với CHECK trong database/schema.sql

export const ROLES = {
  CUSTOMER: 'khach_hang',
  STAFF: 'nhan_vien',
  ADMIN: 'quan_tri',
};

export const ACCOUNT_STATUS = {
  ACTIVE: 'hoat_dong',
  LOCKED: 'bi_khoa',
};

export const DEPARTURE_STATUS = {
  OPEN: 'mo',
  FULL: 'het_cho',
  DEPARTED: 'da_khoi_hanh',
  CANCELLED: 'da_huy',
};

export const BOOKING_STATUS = {
  PENDING: 'cho_xac_nhan',
  CONFIRMED: 'da_xac_nhan',
  CANCELLED: 'da_huy',
  COMPLETED: 'hoan_tat',
};

// Ai hủy đơn (cột nguoi_huy): khách tự hủy, nhân viên hủy, hoặc tác vụ tự động của hệ thống
export const CANCELLED_BY = {
  CUSTOMER: 'khach_hang',
  STAFF: 'nhan_vien',
  SYSTEM: 'he_thong',
};

export const PAYMENT_STATUS = {
  UNPAID: 'chua_thanh_toan',
  DEPOSITED: 'da_dat_coc',
  PAID: 'da_thanh_toan',
};

// Loại thông báo trên web (THONG_BAO.loai, Bước 47); 2 loại cuối gửi cho nhân viên và quản trị
export const NOTIFICATION_TYPES = {
  DEPOSIT_REMINDER: 'nhac_coc',
  FULL_PAYMENT_REMINDER: 'nhac_tra_du',
  BOOKING_CONFIRMED: 'xac_nhan_don',
  PAYMENT_RECORDED: 'ghi_nhan_thanh_toan',
  BOOKING_CANCELLED: 'huy_don',
  REVIEW_INVITE: 'moi_danh_gia',
  NEW_BOOKING: 'don_moi',
  DEPARTURE_CANCELLED: 'lich_bi_huy',
};

export const CONTACT_REQUEST_STATUS = {
  NEW: 'moi',
  IN_PROGRESS: 'dang_xu_ly',
  DONE: 'da_xu_ly',
};

// Giá trị lọc (không lưu trong CSDL) của trang xử lý đơn: gộp chưa thanh toán và đã đặt cọc, tức đơn còn nợ
export const NOT_FULLY_PAID_FILTER = 'chua_tra_du';

// Khách chọn khi đặt tour; mỗi phiếu thu cũng ghi một trong các cách này
export const PAYMENT_METHODS = ['Tiền mặt', 'Chuyển khoản'];

// Phiếu thu VNPay chỉ do hệ thống ghi sau khi kiểm tra chữ ký; không nằm trong PAYMENT_METHODS
// để nhân viên không ghi tay được một khoản VNPay không có giao dịch thật
export const VNPAY_METHOD = 'VNPay';

// Khách chọn trả bao nhiêu qua VNPay; số tiền backend tự tính theo đơn và chính sách
export const VNPAY_PAYMENT_TYPES = {
  DEPOSIT: 'dat_coc',
  FULL: 'tra_du',
};
