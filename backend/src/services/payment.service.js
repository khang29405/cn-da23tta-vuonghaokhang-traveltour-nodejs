import AppError from '../utils/AppError.js';
import * as bookingModel from '../models/booking.model.js';
import * as notificationService from './notification.service.js';
import { runInTransaction } from '../utils/transaction.js';
import { getToday, formatDate } from '../utils/date.js';
import { toBookingCode } from '../utils/bookingCode.js';
import { canPayDeposit, getMinimumDeposit, getPaymentDeadline } from '../utils/bookingPolicy.js';
import { isVnpayConfigured, createPaymentUrl, verifySignature, fromVnpayTime } from '../config/vnpay.js';
import {
  BOOKING_STATUS,
  DEPARTURE_STATUS,
  PAYMENT_STATUS,
  VNPAY_METHOD,
  VNPAY_PAYMENT_TYPES,
} from '../utils/constants.js';

const BOOKING_NOT_FOUND = 'Không tìm thấy đơn đặt tour';
// Giới hạn mỗi giao dịch của VNPay; ngoài khoảng này VNPay báo lỗi ngay trên trang thanh toán
const VNPAY_MIN_AMOUNT = 5_000;
const VNPAY_MAX_AMOUNT = 999_999_999;

const formatMoney = (amount) => `${amount.toLocaleString('vi-VN')} đ`;

// Mã tham chiếu gửi VNPay = mã đơn + thời điểm tạo link: VNPay không nhận trùng mã, mỗi lần bấm thanh toán là một mã mới,
// và lúc nhận kết quả đọc lại được mã đơn từ đây. Chỉ dùng chữ và số theo yêu cầu của VNPay
const toTxnRef = (bookingId) => `${bookingId}T${Date.now()}`;
const parseTxnRef = (txnRef) => {
  const match = /^(\d{1,9})T\d+$/.exec(txnRef ?? '');
  return match ? Number(match[1]) : null;
};

const CREATE_ERRORS = {
  [BOOKING_STATUS.PENDING]: 'Đơn chưa được nhân viên xác nhận. Nhân viên sẽ gọi xác nhận đơn, sau đó bạn mới thanh toán',
  [BOOKING_STATUS.CANCELLED]: 'Đơn đã hủy, không thể thanh toán',
  [BOOKING_STATUS.COMPLETED]: 'Đơn đã hoàn tất, không cần thanh toán thêm',
};

const parsePaymentType = (value) => {
  const types = Object.values(VNPAY_PAYMENT_TYPES);
  if (value === undefined || value === null || value === '') {
    throw new AppError(`Vui lòng chọn số tiền muốn thanh toán (loai: ${types.join(' hoặc ')})`, 400);
  }
  if (!types.includes(value)) throw new AppError(`Loại thanh toán chỉ nhận: ${types.join(', ')}`, 400);
  return value;
};

// Đặt cọc chỉ khi chính sách còn cho cọc (giống lựa chọn ở khung chuyển khoản); báo rõ lý do để khách chọn trả đủ
const ensureDepositAllowed = (booking, paid, today) => {
  if (canPayDeposit(booking, paid, today)) return;
  if (paid >= getMinimumDeposit(booking.tong_tien)) {
    throw new AppError('Đơn đã đặt cọc đủ, vui lòng chọn trả phần còn lại (tra_du)', 400);
  }
  const deadline = formatDate(getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat));
  throw new AppError(
    `Đơn cần thanh toán đủ chậm nhất ngày ${deadline}, không áp dụng đặt cọc; vui lòng chọn trả phần còn lại (tra_du)`,
    400,
  );
};

// Số tiền do backend tính từ đơn và chính sách, client chỉ chọn loại; link chưa ghi gì vào CSDL,
// phiếu thu chỉ có khi VNPay báo đã trả thành công
export const createVnpayPayment = async (customerId, bookingId, body, ipAddr) => {
  const loai = parsePaymentType(body.loai);
  const booking = await bookingModel.findBookingForUpdate(bookingId);
  if (!booking || booking.ma_khach_hang !== customerId) throw new AppError(BOOKING_NOT_FOUND, 404);
  const statusError = CREATE_ERRORS[booking.trang_thai_don];
  if (statusError) throw new AppError(statusError, 400);
  if (booking.trang_thai_lich === DEPARTURE_STATUS.CANCELLED) {
    throw new AppError('Lịch khởi hành của đơn đã bị hủy, vui lòng liên hệ tổng đài để được hỗ trợ', 400);
  }

  const paid = await bookingModel.sumPaymentsByBooking(booking.ma_don);
  const remaining = booking.tong_tien - paid;
  if (remaining <= 0) throw new AppError('Đơn đã thanh toán đủ, không cần thanh toán thêm', 400);
  if (loai === VNPAY_PAYMENT_TYPES.DEPOSIT) ensureDepositAllowed(booking, paid, getToday());

  const amount = loai === VNPAY_PAYMENT_TYPES.DEPOSIT ? getMinimumDeposit(booking.tong_tien) - paid : remaining;
  if (amount < VNPAY_MIN_AMOUNT || amount > VNPAY_MAX_AMOUNT) {
    throw new AppError(
      `VNPay chỉ nhận mỗi giao dịch từ ${formatMoney(VNPAY_MIN_AMOUNT)} đến dưới 1 tỷ đồng, vui lòng chuyển khoản hoặc liên hệ tổng đài`,
      400,
    );
  }
  if (!isVnpayConfigured()) {
    throw new AppError('Chưa cấu hình thanh toán VNPay, vui lòng chuyển khoản theo thông tin trong đơn', 503);
  }

  const bookingCode = toBookingCode(booking.ma_don, booking.ngay_dat);
  const txnRef = toTxnRef(booking.ma_don);
  const { url, expiresAt } = createPaymentUrl({
    txnRef,
    amount,
    // VNPay yêu cầu nội dung tiếng Việt không dấu, không ký tự đặc biệt
    orderInfo: `Thanh toan ${loai === VNPAY_PAYMENT_TYPES.DEPOSIT ? 'dat coc ' : ''}don ${bookingCode}`,
    ipAddr,
  });
  return { url_thanh_toan: url, ma_don: booking.ma_don, loai, so_tien: amount, ma_tham_chieu: txnRef, het_han: expiresAt };
};

const VNPAY_RESPONSE_MESSAGES = {
  '07': 'Giao dịch bị nghi ngờ gian lận, vui lòng liên hệ tổng đài',
  '09': 'Thẻ/tài khoản chưa đăng ký dịch vụ Internet Banking',
  '10': 'Xác thực thông tin thẻ/tài khoản sai quá 3 lần',
  '11': 'Đã hết hạn chờ thanh toán',
  '12': 'Thẻ/tài khoản bị khóa',
  '13': 'Nhập sai mã OTP',
  '24': 'Bạn đã hủy giao dịch',
  '51': 'Tài khoản không đủ số dư',
  '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày',
  '75': 'Ngân hàng thanh toán đang bảo trì',
  '79': 'Nhập sai mật khẩu thanh toán quá số lần quy định',
};

const NOT_PAYABLE_REASONS = {
  [BOOKING_STATUS.PENDING]: 'đơn chưa được xác nhận',
  [BOOKING_STATUS.CANCELLED]: 'đơn đã hủy',
  [BOOKING_STATUS.COMPLETED]: 'đơn đã hoàn tất',
};

// Lỗi trùng khóa của SQL Server (chỉ mục duy nhất ma_giao_dich)
const isDuplicateKeyError = (err) => err?.number === 2601 || err?.number === 2627;

// Dùng chung cho return URL và IPN: VNPay có thể gửi kết quả qua cả hai đường, đường nào tới trước thì ghi,
// đường tới sau gặp mã giao dịch đã có nên không ghi lần hai. Trả về loại kết quả, mỗi nơi tự đổi sang dạng trả lời của mình
const processVnpayResult = async (query, source) => {
  if (!isVnpayConfigured()) return { result: 'not_configured' };
  if (!verifySignature(query)) {
    console.warn(`[VNPay] ${source}: sai chữ ký, bỏ qua (mã tham chiếu ${query.vnp_TxnRef ?? 'không có'})`);
    return { result: 'invalid_signature' };
  }

  const bookingId = parseTxnRef(query.vnp_TxnRef);
  const amount = Number(query.vnp_Amount) / 100;
  const isPaid = query.vnp_ResponseCode === '00' && query.vnp_TransactionStatus === '00';
  const info = {
    ma_don: bookingId,
    so_tien: amount,
    thanh_cong: isPaid,
    // Giao dịch không thành công VNPay gửi mã 0
    ma_giao_dich: query.vnp_TransactionNo && query.vnp_TransactionNo !== '0' ? query.vnp_TransactionNo : null,
    ma_ngan_hang: query.vnp_BankCode ?? null,
    thoi_gian_thanh_toan: fromVnpayTime(query.vnp_PayDate),
  };
  if (!bookingId) return { result: 'not_found', info };
  if (!isPaid) return { result: 'failed', info, responseCode: query.vnp_ResponseCode };
  if (!Number.isSafeInteger(amount) || amount <= 0 || !info.ma_giao_dich || info.ma_giao_dich.length > 50) {
    return { result: 'invalid_amount', info };
  }

  try {
    return await runInTransaction(async (transaction) => {
      // Khóa đơn như khi nhân viên ghi phiếu thu: return và IPN tới cùng lúc thì bên sau chờ rồi thấy phiếu thu đã có
      const booking = await bookingModel.findBookingForUpdate(bookingId, transaction);
      if (!booking) return { result: 'not_found', info };
      if (await bookingModel.findPaymentByTransaction(info.ma_giao_dich, transaction)) {
        return { result: 'duplicate', info: { ...info, trang_thai_thanh_toan: booking.trang_thai_thanh_toan } };
      }

      const reason = NOT_PAYABLE_REASONS[booking.trang_thai_don];
      const paid = await bookingModel.sumPaymentsByBooking(bookingId, transaction);
      const remaining = booking.tong_tien - paid;
      // Đơn bị hủy hoặc đã trả đủ bằng cách khác trong lúc khách đang ở trang VNPay: không ghi, nhân viên hoàn tiền ngoài hệ thống
      if (reason || amount > remaining) {
        const detail =
          reason ?? (remaining <= 0 ? 'đơn đã thanh toán đủ' : `vượt số còn phải trả ${formatMoney(remaining)}`);
        console.warn(`[VNPay] ${source}: đơn #${bookingId} không nhận khoản ${formatMoney(amount)} (${detail}), giao dịch ${info.ma_giao_dich}`);
        return { result: 'not_payable', info, detail };
      }

      await bookingModel.insertPayment(
        bookingId,
        { phuongThuc: VNPAY_METHOD, soTien: amount, maGiaoDich: info.ma_giao_dich },
        transaction,
      );
      const status = amount === remaining ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.DEPOSITED;
      await bookingModel.setPaymentStatus(bookingId, status, transaction);
      await notificationService.createPaymentNotification(
        booking,
        { amount, method: VNPAY_METHOD, paidTotal: paid + amount },
        transaction,
      );
      console.log(`[VNPay] ${source}: đã ghi phiếu thu ${formatMoney(amount)} cho đơn #${bookingId}, giao dịch ${info.ma_giao_dich}`);
      return { result: 'recorded', info: { ...info, trang_thai_thanh_toan: status } };
    });
  } catch (err) {
    // Chỉ mục duy nhất chặn lần ghi thứ hai nếu hai lần gửi vẫn lọt qua bước kiểm tra
    if (isDuplicateKeyError(err)) return { result: 'duplicate', info };
    throw err;
  }
};

// Trang /thanh-toan/ket-qua (Bước 45) gửi nguyên query VNPay trả về để backend kiểm tra và ghi nhận
export const handleVnpayReturn = async (query) => {
  const { result, info, responseCode, detail } = await processVnpayResult(query, 'return');
  switch (result) {
    case 'not_configured':
      throw new AppError('Chưa cấu hình thanh toán VNPay trên máy chủ, chưa kiểm tra được kết quả giao dịch', 503);
    case 'invalid_signature':
      throw new AppError('Kết quả thanh toán không hợp lệ (sai chữ ký), đơn không được cập nhật', 400);
    case 'not_found':
      throw new AppError(BOOKING_NOT_FOUND, 404);
    case 'invalid_amount':
      throw new AppError('Kết quả thanh toán có số tiền hoặc mã giao dịch không hợp lệ, đơn không được cập nhật', 400);
    case 'not_payable':
      throw new AppError(
        `VNPay đã nhận ${formatMoney(info.so_tien)} nhưng ${detail} nên khoản này chưa được ghi vào đơn. Vui lòng liên hệ tổng đài để được hỗ trợ hoàn tiền`,
        409,
      );
    case 'failed':
      return {
        message: `Thanh toán không thành công: ${VNPAY_RESPONSE_MESSAGES[responseCode] ?? `giao dịch lỗi (mã ${responseCode})`}`,
        data: { ...info, ma_phan_hoi: responseCode },
      };
    case 'duplicate':
      return { message: 'Giao dịch này đã được ghi nhận vào đơn trước đó', data: { ...info, da_ghi_nhan_truoc: true } };
    default:
      return {
        message: `Thanh toán thành công, đã ghi nhận ${formatMoney(info.so_tien)} vào đơn`,
        data: { ...info, da_ghi_nhan_truoc: false },
      };
  }
};

// Mã trả lời theo tài liệu IPN của VNPay; VNPay chưa nhận 00/02 thì sẽ gọi lại IPN vài lần
const IPN_RESPONSES = {
  recorded: { RspCode: '00', Message: 'Confirm Success' },
  failed: { RspCode: '00', Message: 'Confirm Success' },
  duplicate: { RspCode: '02', Message: 'Order already confirmed' },
  not_payable: { RspCode: '02', Message: 'Order already confirmed' },
  not_found: { RspCode: '01', Message: 'Order not found' },
  invalid_amount: { RspCode: '04', Message: 'Invalid amount' },
  invalid_signature: { RspCode: '97', Message: 'Invalid signature' },
};
const IPN_UNKNOWN_ERROR = { RspCode: '99', Message: 'Unknown error' };

export const handleVnpayIpn = async (query) => {
  try {
    const { result } = await processVnpayResult(query, 'IPN');
    return IPN_RESPONSES[result] ?? IPN_UNKNOWN_ERROR;
  } catch (err) {
    console.error(`[VNPay] IPN: lỗi khi ghi nhận giao dịch: ${err.message}`);
    return IPN_UNKNOWN_ERROR;
  }
};
