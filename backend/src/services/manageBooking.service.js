import AppError from '../utils/AppError.js';
import * as bookingModel from '../models/booking.model.js';
import { cancelBookingAndRestoreSeats } from './booking.service.js';
import * as notificationService from './notification.service.js';
import { notifyBookingCancelled } from './bookingNotification.service.js';
import { runInTransaction } from '../utils/transaction.js';
import { getToday, formatDate, addDaysToDate } from '../utils/date.js';
import { parsePagination, buildPagination, toPaginatedData } from '../utils/pagination.js';
import { toKeyword, toLikePattern } from '../utils/queryFilter.js';
import { requireInteger, requireDate } from '../utils/validation.js';
import {
  BOOKING_STATUS,
  DEPARTURE_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHODS,
  NOT_FULLY_PAID_FILTER,
  CANCELLED_BY,
} from '../utils/constants.js';

const BOOKING_NOT_FOUND = 'Không tìm thấy đơn đặt tour';
const { PENDING, CONFIRMED, CANCELLED, COMPLETED } = BOOKING_STATUS;

const formatMoney = (amount) => `${amount.toLocaleString('vi-VN')} đ`;

const optionalDate = (value, label) => (value === undefined || value === '' ? null : requireDate(value, label));

// "12" hoặc "#12": tìm thêm đơn số 12; "DH261128-0012" (mã hiển thị trên giao diện): chỉ đơn 12 đặt ngày 28/11/2026.
// Nhận cả "DH2611280012", "DH261128 0012" vì nhiều app ngân hàng bỏ dấu gạch trong nội dung chuyển khoản
const parseBookingCode = (keyword) => {
  const plain = /^#?(\d{1,9})$/.exec(keyword);
  if (plain) return { id: Number(plain[1]) };
  const full = /^DH(\d{2})(\d{2})(\d{2})[-\s]?(\d{1,9})$/i.exec(keyword);
  if (!full) return null;
  const [, yy, mm, dd, id] = full;
  return { id: Number(id), bookedOn: `20${yy}-${mm}-${dd}` };
};

// Giống các danh sách khác: trạng thái, sắp xếp sai thì bỏ qua; riêng ngày sai định dạng thì 400 để giao diện báo ô nhập sai
const parseManageFilters = (query) => {
  const keyword = toKeyword(query.keyword);
  return {
    keyword: keyword ? toLikePattern(keyword) : null,
    bookingCode: keyword ? parseBookingCode(keyword) : null,
    status: Object.values(BOOKING_STATUS).includes(query.status) ? query.status : null,
    paymentStatus: [...Object.values(PAYMENT_STATUS), NOT_FULLY_PAID_FILTER].includes(query.paymentStatus)
      ? query.paymentStatus
      : null,
    departureFrom: optionalDate(query.departureFrom, 'ngày khởi hành từ'),
    departureTo: optionalDate(query.departureTo, 'ngày khởi hành đến'),
    bookedFrom: optionalDate(query.bookedFrom, 'ngày đặt từ'),
    bookedTo: optionalDate(query.bookedTo, 'ngày đặt đến'),
    sort: bookingModel.MANAGE_SORTS.includes(query.sort) ? query.sort : 'newest',
  };
};

// counts tính trên mọi đơn (không theo bộ lọc) để các tab trạng thái luôn hiện đủ số lượng
export const getBookings = async (query) => {
  const filters = parseManageFilters(query);
  const [total, statusRows] = await Promise.all([
    bookingModel.countManageBookings(filters),
    bookingModel.countAllBookingsByStatus(),
  ]);
  const pagination = buildPagination(parsePagination(query), total);
  const bookings = await bookingModel.findManageBookings(filters, pagination);

  const counts = Object.fromEntries(Object.values(BOOKING_STATUS).map((value) => [value, 0]));
  for (const row of statusRows) counts[row.trang_thai_don] = row.total;
  counts.all = statusRows.reduce((sum, row) => sum + row.total, 0);

  const { keyword, bookingCode, ...filter } = filters;
  return { ...toPaginatedData(bookings, pagination), filter: { ...filter, keyword: toKeyword(query.keyword) || null }, counts };
};

export const getBookingDetail = async (id) => {
  const booking = await bookingModel.findManageBookingById(id);
  if (!booking) throw new AppError(BOOKING_NOT_FOUND, 404);
  return { ...booking, thanh_toan: await bookingModel.findPaymentsByBooking(id) };
};

// Khóa dòng đơn suốt thao tác: hai nhân viên bấm cùng lúc thì người sau đọc trạng thái mới và nhận lỗi đúng
const withLockedBooking = async (id, work) => {
  await runInTransaction(async (transaction) => {
    const booking = await bookingModel.findBookingForUpdate(id, transaction);
    if (!booking) throw new AppError(BOOKING_NOT_FOUND, 404);
    await work(booking, transaction);
  });
  return getBookingDetail(id);
};

// Lỗi khi trạng thái hiện tại không cho thao tác; trạng thái không có trong bảng thì được phép
const ensureStatus = (booking, errors) => {
  const message = errors[booking.trang_thai_don];
  if (message) throw new AppError(message, 400);
};

const CONFIRM_ERRORS = {
  [CONFIRMED]: 'Đơn đã được xác nhận trước đó',
  [CANCELLED]: 'Đơn đã hủy, không thể xác nhận',
  [COMPLETED]: 'Đơn đã hoàn tất, không thể xác nhận',
};

const CANCEL_ERRORS = {
  [CANCELLED]: 'Đơn này đã được hủy trước đó',
  [COMPLETED]: 'Đơn đã hoàn tất, không thể hủy',
};

const COMPLETE_ERRORS = {
  [PENDING]: 'Đơn chưa được xác nhận, không thể chuyển sang hoàn tất',
  [CANCELLED]: 'Đơn đã hủy, không thể chuyển sang hoàn tất',
  [COMPLETED]: 'Đơn đã hoàn tất trước đó',
};

const PAYMENT_ERRORS = {
  [PENDING]: 'Đơn chưa được xác nhận, vui lòng xác nhận đơn trước khi ghi nhận thanh toán',
  [CANCELLED]: 'Đơn đã hủy, không thể ghi nhận thanh toán',
  [COMPLETED]: 'Đơn đã hoàn tất, không thể ghi nhận thanh toán',
};

// Không xác nhận đơn của lịch đã bị hủy hoặc đã qua ngày đi: nhân viên nên hủy đơn và báo khách
export const confirmBooking = (staffId, id) =>
  withLockedBooking(id, async (booking, transaction) => {
    ensureStatus(booking, CONFIRM_ERRORS);
    if (booking.trang_thai_lich === DEPARTURE_STATUS.CANCELLED) {
      throw new AppError('Lịch khởi hành của đơn đã bị hủy, không thể xác nhận', 400);
    }
    if (booking.ngay_khoi_hanh < getToday()) {
      throw new AppError(`Đã qua ngày khởi hành ${formatDate(booking.ngay_khoi_hanh)}, không thể xác nhận đơn`, 400);
    }
    await bookingModel.markBookingConfirmed(booking.ma_don, staffId, transaction);
    await notificationService.createConfirmedNotification(booking, getToday(), transaction);
    await notificationService.markStaffNotificationsHandled(booking.ma_don, transaction);
  });

// Hủy được đơn chờ xác nhận và đã xác nhận; phiếu thu đã có giữ nguyên làm lịch sử, tiền hoàn xử lý ngoài hệ thống
export const cancelBooking = async (staffId, id) => {
  const detail = await withLockedBooking(id, async (booking, transaction) => {
    ensureStatus(booking, CANCEL_ERRORS);
    await bookingModel.assignStaffIfEmpty(booking.ma_don, staffId, transaction);
    await cancelBookingAndRestoreSeats(booking, transaction, { nguoiHuy: CANCELLED_BY.STAFF });
  });
  // Gửi sau khi đã hủy xong và không chờ thư đi: nhân viên nhận phản hồi ngay, thư lỗi chỉ ghi log
  notifyBookingCancelled(id, { nguoiHuy: CANCELLED_BY.STAFF });
  return detail;
};

// Hoàn tất khi chuyến đã kết thúc và đã thu đủ tiền, để khách không đánh giá chuyến chưa đi và doanh thu không tính đơn còn nợ
export const completeBooking = (id) =>
  withLockedBooking(id, async (booking, transaction) => {
    ensureStatus(booking, COMPLETE_ERRORS);
    const returnDate = addDaysToDate(booking.ngay_khoi_hanh, booking.so_ngay - 1);
    if (returnDate >= getToday()) {
      throw new AppError(`Chuyến đi kết thúc ngày ${formatDate(returnDate)}, chỉ chuyển sang hoàn tất sau ngày này`, 400);
    }
    if (booking.trang_thai_thanh_toan !== PAYMENT_STATUS.PAID) {
      const paid = await bookingModel.sumPaymentsByBooking(booking.ma_don, transaction);
      throw new AppError(
        `Đơn chưa thanh toán đủ (còn thiếu ${formatMoney(booking.tong_tien - paid)}), không thể chuyển sang hoàn tất`,
        400,
      );
    }
    await bookingModel.markBookingCompleted(booking.ma_don, transaction);
    await notificationService.createReviewInviteNotification(booking, transaction);
  });

const parsePayment = (body) => {
  const { phuong_thuc: phuongThuc } = body;
  if (phuongThuc === undefined || phuongThuc === null || phuongThuc === '') {
    throw new AppError('Vui lòng chọn phương thức thanh toán', 400);
  }
  if (!PAYMENT_METHODS.includes(phuongThuc)) {
    throw new AppError(`Phương thức thanh toán chỉ nhận: ${PAYMENT_METHODS.join(', ')}`, 400);
  }
  return { phuongThuc, soTien: requireInteger(body.so_tien, 'số tiền', { min: 1 }) };
};

// Ghi phiếu thu không giới hạn theo ngày (thu nốt tại điểm hẹn vào ngày đi vẫn ghi được).
// Trạng thái thanh toán của đơn luôn tính lại từ tổng phiếu thu, không tin số client gửi
export const addPayment = (id, body) => {
  const payment = parsePayment(body);
  return withLockedBooking(id, async (booking, transaction) => {
    ensureStatus(booking, PAYMENT_ERRORS);
    const paid = await bookingModel.sumPaymentsByBooking(booking.ma_don, transaction);
    const remaining = booking.tong_tien - paid;
    if (remaining <= 0) throw new AppError('Đơn đã thanh toán đủ, không cần ghi nhận thêm', 400);
    if (payment.soTien > remaining) {
      throw new AppError(`Số tiền vượt quá số còn phải thu (${formatMoney(remaining)})`, 400);
    }
    await bookingModel.insertPayment(booking.ma_don, payment, transaction);
    const status = payment.soTien === remaining ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.DEPOSITED;
    await bookingModel.setPaymentStatus(booking.ma_don, status, transaction);
    await notificationService.createPaymentNotification(
      booking,
      { amount: payment.soTien, method: payment.phuongThuc, paidTotal: paid + payment.soTien },
      transaction,
    );
  });
};
