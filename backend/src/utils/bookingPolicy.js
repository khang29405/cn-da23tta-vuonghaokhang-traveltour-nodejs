import bookingPolicy from '../config/bookingPolicy.js';
import { addDaysToDate, formatDate } from './date.js';

// Cùng cách tính với frontend/src/utils/bookingPolicy.js để số tiền VNPay và hạn tự hủy khớp số khách thấy trên giao diện

export const getMinimumDeposit = (total) => Math.round((total * bookingPolicy.depositPercent) / 100);

const latestDate = (...dates) => dates.reduce((a, b) => (a > b ? a : b));
const earliestDate = (...dates) => dates.reduce((a, b) => (a < b ? a : b));

// Hạn trả đủ = khởi hành − số ngày hạn, nhưng đơn đặt sát ngày vẫn được chừa ít nhất lateBookingPaymentDays kể từ ngày đặt
export const getPaymentDeadline = (departureDate, bookedOn) =>
  latestDate(
    addDaysToDate(departureDate, -bookingPolicy.fullPaymentDaysBefore),
    earliestDate(addDaysToDate(bookedOn, bookingPolicy.lateBookingPaymentDays), addDaysToDate(departureDate, -1)),
    bookedOn,
  );

// Hạn trả đủ rơi vào trong số ngày cho phép cọc thì không còn cọc, chỉ nhận trả đủ
const isLateBooking = (departureDate, bookedOn) =>
  getPaymentDeadline(departureDate, bookedOn) < addDaysToDate(bookedOn, bookingPolicy.depositDays);

export const canPayDeposit = (booking, paid, today) =>
  paid < getMinimumDeposit(booking.tong_tien) &&
  !isLateBooking(booking.ngay_khoi_hanh, booking.ngay_dat) &&
  getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat) > today;

// Hạn cọc = ngày xác nhận + depositDays, không muộn hơn hạn trả đủ. Đơn xác nhận trước Bước 46 không lưu ngày xác nhận
// (null) và đơn sát ngày không có cọc: chỉ còn hạn trả đủ
export const getDepositDeadline = (booking) => {
  if (!booking.ngay_xac_nhan || isLateBooking(booking.ngay_khoi_hanh, booking.ngay_dat)) return null;
  return earliestDate(
    addDaysToDate(booking.ngay_xac_nhan, bookingPolicy.depositDays),
    getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat),
  );
};

// Hạn là ngày cuối còn được trả, qua hết ngày đó (deadline < today) mới tính là quá hạn.
// Trả về lý do hủy (ghi vào ly_do_huy và email báo khách), null nếu đơn chưa quá hạn
export const getOverdueReason = (booking, paid, today) => {
  const depositDeadline = getDepositDeadline(booking);
  if (paid === 0 && depositDeadline && depositDeadline < today) {
    return `Quá hạn đặt cọc (${formatDate(depositDeadline)}) mà chưa thanh toán`;
  }
  const paymentDeadline = getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat);
  if (paid < booking.tong_tien && paymentDeadline < today) {
    return `Quá hạn thanh toán đủ (${formatDate(paymentDeadline)})`;
  }
  return null;
};
