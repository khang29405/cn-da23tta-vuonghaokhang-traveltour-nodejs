import bookingPolicy from '../config/bookingPolicy.js';
import { addDays, daysBetween } from './format.js';

const percentOf = (amount, percent) => Math.round((amount * percent) / 100);

export const getMinimumDeposit = (total) => percentOf(total, bookingPolicy.depositPercent);

const latestDate = (...dates) => dates.reduce((a, b) => (a > b ? a : b));
const earliestDate = (...dates) => dates.reduce((a, b) => (a < b ? a : b));

// Hạn thanh toán đủ = ngày khởi hành − số ngày hạn, nhưng luôn chừa ít nhất lateBookingPaymentDays kể từ ngày đặt
// (không quá ngày trước ngày đi) để đơn đặt sát ngày không bị quá hạn ngay hôm sau; đặt sát hơn nữa thì hạn là ngày đặt
export const getPaymentDeadline = (departureDate, bookedAt) => {
  const bookedOn = bookedAt.slice(0, 10);
  const normal = addDays(departureDate, -bookingPolicy.fullPaymentDaysBefore);
  const lateBooking = earliestDate(addDays(bookedOn, bookingPolicy.lateBookingPaymentDays), addDays(departureDate, -1));
  return latestDate(normal, lateBooking, bookedOn);
};

// Đơn sát ngày: hạn trả đủ rơi vào trong số ngày cho phép cọc (tính từ ngày đặt) thì không còn ý nghĩa cọc,
// chỉ yêu cầu trả đủ. Tính theo ngày đặt, giống backend
export const isLateBooking = (departureDate, bookedAt) =>
  getPaymentDeadline(departureDate, bookedAt) < addDays(bookedAt.slice(0, 10), bookingPolicy.depositDays);

// Giống getDepositDeadline ở backend (hạn hệ thống tự hủy đơn chưa cọc): ngày xác nhận + depositDays, không muộn hơn hạn trả đủ.
// Đơn xác nhận trước Bước 46 không có ngày xác nhận và đơn sát ngày không có cọc: trả về null
export const getDepositDeadline = (booking) => {
  if (!booking.ngay_xac_nhan || isLateBooking(booking.ngay_khoi_hanh, booking.ngay_dat)) return null;
  return earliestDate(
    addDays(booking.ngay_xac_nhan.slice(0, 10), bookingPolicy.depositDays),
    getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat),
  );
};

// Còn mời cọc khi chưa đủ cọc, không phải đơn sát ngày và chưa tới hạn trả đủ (tới hạn thì phải trả đủ luôn)
export const canPayDeposit = (booking, paid, today) =>
  paid < getMinimumDeposit(booking.tong_tien) &&
  !isLateBooking(booking.ngay_khoi_hanh, booking.ngay_dat) &&
  getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat) > today;

// Chỉ đơn đã xác nhận còn nợ mới cần nhắc; đơn chờ xác nhận chưa được hướng dẫn thanh toán
export const getPaymentReminder = (booking, today) => {
  if (booking.trang_thai_don !== 'da_xac_nhan' || booking.trang_thai_thanh_toan === 'da_thanh_toan') return null;
  const deadline = getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat);
  const daysLeft = daysBetween(today, deadline);
  if (daysLeft < 0) return { type: 'overdue', deadline, daysLeft };
  // Đúng ngày hạn tách riêng: khách vẫn trả được trong ngày, nhưng nhân viên cần gọi ngay
  if (daysLeft === 0) return { type: 'due_today', deadline, daysLeft };
  if (daysLeft <= bookingPolicy.reminderDays) return { type: 'due_soon', deadline, daysLeft };
  return { type: 'normal', deadline, daysLeft };
};

export const getReturnDate = (booking) => addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1);

// Cùng điều kiện backend kiểm tra khi hoàn tất (manageBooking.service.js): hệ thống không tự hoàn tất, chỉ nhắc nhân viên
export const isReadyToComplete = (booking, today) =>
  booking.trang_thai_don === 'da_xac_nhan' &&
  booking.trang_thai_thanh_toan === 'da_thanh_toan' &&
  getReturnDate(booking) < today;

// Phí chỉ phụ thuộc số ngày còn lại trước khởi hành; hoàn = đã thu − phí, âm thì 0 (khách chỉ mất phần đã trả)
export const getCancellationEstimate = (booking, paid, today) => {
  const daysLeft = daysBetween(today, booking.ngay_khoi_hanh);
  const level = bookingPolicy.cancellationFees.find((item) => daysLeft >= item.minDays);
  const fee = percentOf(booking.tong_tien, level.percent);
  return { daysLeft, percent: level.percent, fee, refund: Math.max(0, paid - fee) };
};
