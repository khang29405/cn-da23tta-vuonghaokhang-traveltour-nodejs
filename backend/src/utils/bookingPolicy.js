import bookingPolicy from '../config/bookingPolicy.js';
import { addDaysToDate } from './date.js';

// Cùng cách tính với frontend/src/utils/bookingPolicy.js để số tiền VNPay khớp số khách thấy ở khung chuyển khoản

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
