import AppError from '../utils/AppError.js';
import * as notificationModel from '../models/notification.model.js';
import { parsePagination, buildPagination, toPaginatedData } from '../utils/pagination.js';
import { formatDate } from '../utils/date.js';
import { getMinimumDeposit, getPaymentDeadline, getDepositDeadline } from '../utils/bookingPolicy.js';
import { CANCELLED_BY, NOTIFICATION_TYPES } from '../utils/constants.js';

const formatMoney = (amount) => `${amount.toLocaleString('vi-VN')} đ`;
// Họ tên, lý do hủy có thể dài: cắt cho vừa cột để INSERT không lỗi làm hỏng cả thao tác chính
const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const build = (loai, booking, tieuDe, noiDung) => ({
  loai,
  maDon: booking.ma_don,
  tieuDe: clip(tieuDe, 150),
  noiDung: clip(noiDung, 500),
});

// Người đăng nhập chỉ xem, đánh dấu thông báo của chính mình

export const getMyNotifications = async (userId, query) => {
  const { tong, chua_doc: chuaDoc } = await notificationModel.countNotifications(userId);
  const pagination = buildPagination(parsePagination(query), tong);
  const items = await notificationModel.findNotifications(userId, pagination);
  return { ...toPaginatedData(items, pagination), chua_doc: chuaDoc };
};

// Thông báo của người khác trả 404 như không tồn tại
export const readNotification = async (userId, id) => {
  if (!(await notificationModel.markNotificationRead(userId, id))) {
    throw new AppError('Không tìm thấy thông báo', 404);
  }
  const { chua_doc: chuaDoc } = await notificationModel.countNotifications(userId);
  return { ma_thong_bao: id, chua_doc: chuaDoc };
};

export const readAllNotifications = async (userId) => ({
  so_da_doc: await notificationModel.markAllNotificationsRead(userId),
  chua_doc: 0,
});

// Các hàm tạo nhận transaction của thao tác chính: thao tác lỗi thì không sinh thông báo.
// Nội dung chỉ giữ việc cần làm và con số chính; mã đơn, tên tour giao diện lấy từ đơn nên không lặp lại ở đây

// Gửi mọi nhân viên, quản trị: khách vừa đặt, cần gọi xác nhận
export const createNewBookingNotification = (booking, transaction) =>
  notificationModel.insertStaffNotification(
    build(
      NOTIFICATION_TYPES.NEW_BOOKING,
      booking,
      'Đơn mới chờ xác nhận',
      `${booking.so_luong_khach} khách, đi ngày ${formatDate(booking.ngay_khoi_hanh)}. Gọi ${booking.ho_ten_lien_he} (${booking.so_dien_thoai_lien_he}) để xác nhận.`,
    ),
    transaction,
  );

// Ngày xác nhận là hôm nay nên hạn cọc tính được ngay, giống hạn hệ thống dùng để tự hủy (Bước 46)
export const createConfirmedNotification = (booking, today, transaction) => {
  const paymentDeadline = formatDate(getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat));
  const depositDeadline = getDepositDeadline({ ...booking, ngay_xac_nhan: today });
  const guide = depositDeadline
    ? `Đặt cọc tối thiểu ${formatMoney(getMinimumDeposit(booking.tong_tien))} chậm nhất ngày ${formatDate(depositDeadline)}, thanh toán đủ chậm nhất ngày ${paymentDeadline}.`
    : `Thanh toán đủ ${formatMoney(booking.tong_tien)} chậm nhất ngày ${paymentDeadline}.`;
  return notificationModel.insertNotification(
    booking.ma_khach_hang,
    build(NOTIFICATION_TYPES.BOOKING_CONFIRMED, booking, 'Đơn đã được xác nhận', guide),
    transaction,
  );
};

// paidTotal là tổng đã thu sau khoản vừa ghi
export const createPaymentNotification = (booking, { amount, method, paidTotal }, transaction) => {
  const remaining = booking.tong_tien - paidTotal;
  const detail =
    remaining <= 0
      ? `Đơn đã thanh toán đủ. Hẹn gặp bạn ngày ${formatDate(booking.ngay_khoi_hanh)}.`
      : `Còn ${formatMoney(remaining)}, thanh toán đủ chậm nhất ngày ${formatDate(getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat))}.`;
  return notificationModel.insertNotification(
    booking.ma_khach_hang,
    build(NOTIFICATION_TYPES.PAYMENT_RECORDED, booking, `Đã nhận ${formatMoney(amount)} (${method})`, detail),
    transaction,
  );
};

// Chỉ gọi khi hệ thống hoặc nhân viên hủy; khách tự hủy thì không cần báo lại chính khách
export const createCancelledNotification = (booking, { nguoiHuy, lyDoHuy = null, paid }, transaction) => {
  const parts = [
    lyDoHuy && `Lý do: ${lyDoHuy}.`,
    paid > 0 && `Nhân viên sẽ liên hệ về khoản ${formatMoney(paid)} bạn đã trả (hoàn theo chính sách hủy).`,
  ].filter(Boolean);
  return notificationModel.insertNotification(
    booking.ma_khach_hang,
    build(
      NOTIFICATION_TYPES.BOOKING_CANCELLED,
      booking,
      `${nguoiHuy === CANCELLED_BY.SYSTEM ? 'Hệ thống' : 'Nhân viên'} đã hủy đơn`,
      parts.length ? parts.join(' ') : 'Đơn chưa thanh toán nên không mất phí hủy.',
    ),
    transaction,
  );
};

// Cùng câu chữ với lời mời tạo sẵn trong add-notifications.sql
export const createReviewInviteNotification = (booking, transaction) =>
  notificationModel.insertNotificationOnce(
    booking.ma_khach_hang,
    build(
      NOTIFICATION_TYPES.REVIEW_INVITE,
      booking,
      'Mời đánh giá chuyến đi',
      `Chuyến đi ngày ${formatDate(booking.ngay_khoi_hanh)} đã hoàn tất. Chia sẻ cảm nhận để giúp khách khác chọn tour.`,
    ),
    transaction,
  );

export const markReviewInviteRead = (bookingId) =>
  notificationModel.markBookingNotificationsRead(bookingId, [NOTIFICATION_TYPES.REVIEW_INVITE]);

// Một nhân viên đã xác nhận hoặc hủy đơn thì thông báo "đơn mới", "lịch bị hủy" của đơn đó hết việc với mọi người
export const markStaffNotificationsHandled = (bookingId, transaction) =>
  notificationModel.markBookingNotificationsRead(
    bookingId,
    [NOTIFICATION_TYPES.NEW_BOOKING, NOTIFICATION_TYPES.DEPARTURE_CANCELLED],
    transaction,
  );

// Cùng mốc với email nhắc hạn (Bước 46); mỗi mốc chỉ một thông báo dù email gửi lỗi rồi gửi lại
export const createPaymentReminderNotification = (booking, { kind, amount, deadline }) => {
  const isDeposit = kind === 'dat_coc';
  return notificationModel.insertNotificationOnce(
    booking.ma_khach_hang,
    build(
      isDeposit ? NOTIFICATION_TYPES.DEPOSIT_REMINDER : NOTIFICATION_TYPES.FULL_PAYMENT_REMINDER,
      booking,
      isDeposit ? 'Sắp hết hạn đặt cọc' : 'Sắp hết hạn thanh toán đủ',
      `${isDeposit ? 'Đặt cọc tối thiểu' : 'Thanh toán nốt'} ${formatMoney(amount)} chậm nhất ngày ${formatDate(deadline)}, quá hạn đơn sẽ tự hủy.`,
    ),
  );
};

// Lịch bị hủy mà đơn đã xác nhận (có thể đã thu tiền) thì hệ thống không tự hủy, nhắc nhân viên liên hệ khách
export const createDepartureCancelledNotification = (booking, transaction) =>
  notificationModel.insertStaffNotification(
    build(
      NOTIFICATION_TYPES.DEPARTURE_CANCELLED,
      booking,
      `Lịch ${formatDate(booking.ngay_khoi_hanh)} bị hủy, đơn cần xử lý`,
      `${booking.tong_da_thu > 0 ? `Đã thu ${formatMoney(booking.tong_da_thu)}` : 'Chưa thu tiền'}. Gọi ${booking.ho_ten_lien_he} (${booking.so_dien_thoai_lien_he}) để hủy đơn và hoàn tiền.`,
    ),
    transaction,
  );
