import AppError from '../utils/AppError.js';
import * as notificationModel from '../models/notification.model.js';
import { parsePagination, buildPagination, toPaginatedData } from '../utils/pagination.js';
import { formatDate } from '../utils/date.js';
import { toBookingCode } from '../utils/bookingCode.js';
import { getMinimumDeposit, getPaymentDeadline, getDepositDeadline } from '../utils/bookingPolicy.js';
import { CANCELLED_BY, NOTIFICATION_TYPES } from '../utils/constants.js';

const formatMoney = (amount) => `${amount.toLocaleString('vi-VN')} đ`;
const codeOf = (booking) => toBookingCode(booking.ma_don, booking.ngay_dat);
// Tên tour do quản trị nhập có thể dài, cắt cho vừa cột để INSERT không lỗi làm hỏng cả thao tác chính
const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const build = (loai, booking, tieuDe, noiDung) => ({
  loai,
  maDon: booking.ma_don,
  tieuDe: clip(tieuDe, 150),
  noiDung: clip(noiDung, 500),
});

const tripOf = (booking) => `${booking.ten_tour}, khởi hành ngày ${formatDate(booking.ngay_khoi_hanh)}`;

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

// Các hàm tạo nhận transaction của thao tác chính: thao tác lỗi thì không sinh thông báo

// Gửi mọi nhân viên, quản trị: khách vừa đặt, cần gọi xác nhận
export const createNewBookingNotification = (booking, transaction) =>
  notificationModel.insertStaffNotification(
    build(
      NOTIFICATION_TYPES.NEW_BOOKING,
      booking,
      `Đơn mới ${codeOf(booking)} chờ xác nhận`,
      `${tripOf(booking)}, ${booking.so_luong_khach} khách. Người liên hệ: ${booking.ho_ten_lien_he}. Gọi khách để xác nhận đơn.`,
    ),
    transaction,
  );

// Ngày xác nhận là hôm nay nên hạn cọc tính được ngay, giống hạn hệ thống dùng để tự hủy (Bước 46)
export const createConfirmedNotification = (booking, today, transaction) => {
  const paymentDeadline = formatDate(getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat));
  const depositDeadline = getDepositDeadline({ ...booking, ngay_xac_nhan: today });
  const guide = depositDeadline
    ? `Vui lòng đặt cọc ít nhất ${formatMoney(getMinimumDeposit(booking.tong_tien))} chậm nhất ngày ${formatDate(depositDeadline)} và thanh toán đủ chậm nhất ngày ${paymentDeadline}.`
    : `Vui lòng thanh toán đủ ${formatMoney(booking.tong_tien)} chậm nhất ngày ${paymentDeadline}.`;
  return notificationModel.insertNotification(
    booking.ma_khach_hang,
    build(NOTIFICATION_TYPES.BOOKING_CONFIRMED, booking, `Đơn ${codeOf(booking)} đã được xác nhận`, `${tripOf(booking)}. ${guide}`),
    transaction,
  );
};

// paidTotal là tổng đã thu sau khoản vừa ghi
export const createPaymentNotification = (booking, { amount, method, paidTotal }, transaction) => {
  const remaining = booking.tong_tien - paidTotal;
  const detail =
    remaining <= 0
      ? `Đơn đã thanh toán đủ ${formatMoney(booking.tong_tien)}. Hẹn gặp bạn ngày khởi hành ${formatDate(booking.ngay_khoi_hanh)}.`
      : `Còn lại ${formatMoney(remaining)}, cần thanh toán đủ chậm nhất ngày ${formatDate(getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat))}.`;
  return notificationModel.insertNotification(
    booking.ma_khach_hang,
    build(
      NOTIFICATION_TYPES.PAYMENT_RECORDED,
      booking,
      `Đã ghi nhận ${formatMoney(amount)} cho đơn ${codeOf(booking)}`,
      `Hình thức: ${method}. ${detail}`,
    ),
    transaction,
  );
};

// Chỉ gọi khi hệ thống hoặc nhân viên hủy; khách tự hủy thì không cần báo lại chính khách
export const createCancelledNotification = (booking, { nguoiHuy, lyDoHuy = null, paid }, transaction) => {
  const who = nguoiHuy === CANCELLED_BY.SYSTEM ? 'Hệ thống' : 'Nhân viên';
  const refund =
    paid > 0
      ? ` Khoản ${formatMoney(paid)} bạn đã thanh toán được xử lý theo chính sách hủy, nhân viên sẽ liên hệ báo số tiền được hoàn (nếu có).`
      : '';
  return notificationModel.insertNotification(
    booking.ma_khach_hang,
    build(
      NOTIFICATION_TYPES.BOOKING_CANCELLED,
      booking,
      `Đơn ${codeOf(booking)} đã bị hủy`,
      `${who} đã hủy đơn ${booking.ten_tour}.${lyDoHuy ? ` Lý do: ${lyDoHuy}.` : ''}${refund}`,
    ),
    transaction,
  );
};

export const createReviewInviteNotification = (booking, transaction) =>
  notificationModel.insertNotificationOnce(
    booking.ma_khach_hang,
    build(
      NOTIFICATION_TYPES.REVIEW_INVITE,
      booking,
      'Mời đánh giá chuyến đi',
      `Chuyến ${booking.ten_tour} khởi hành ngày ${formatDate(booking.ngay_khoi_hanh)} đã hoàn tất. Chia sẻ cảm nhận của bạn để giúp khách khác chọn tour.`,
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
  const action = isDeposit ? 'đặt cọc' : 'thanh toán đủ';
  return notificationModel.insertNotificationOnce(
    booking.ma_khach_hang,
    build(
      isDeposit ? NOTIFICATION_TYPES.DEPOSIT_REMINDER : NOTIFICATION_TYPES.FULL_PAYMENT_REMINDER,
      booking,
      `Nhắc hạn ${action} đơn ${codeOf(booking)}`,
      `${isDeposit ? 'Số tiền cọc tối thiểu' : 'Số tiền còn lại'} ${formatMoney(amount)}, hạn chậm nhất ngày ${formatDate(deadline)}. Quá hạn mà chưa ${action}, hệ thống sẽ tự hủy đơn.`,
    ),
  );
};

// Lịch bị hủy mà đơn đã xác nhận (có thể đã thu tiền) thì hệ thống không tự hủy, nhắc nhân viên liên hệ khách
export const createDepartureCancelledNotification = (booking, transaction) =>
  notificationModel.insertStaffNotification(
    build(
      NOTIFICATION_TYPES.DEPARTURE_CANCELLED,
      booking,
      `Lịch ${formatDate(booking.ngay_khoi_hanh)} bị hủy: đơn ${codeOf(booking)} cần xử lý`,
      `${booking.ten_tour}. Đơn đã xác nhận, ${booking.tong_da_thu > 0 ? `đã thu ${formatMoney(booking.tong_da_thu)}` : 'chưa thu tiền'}. Liên hệ ${booking.ho_ten_lien_he} (${booking.so_dien_thoai_lien_he}) để hủy đơn và hoàn tiền theo chính sách.`,
    ),
    transaction,
  );
