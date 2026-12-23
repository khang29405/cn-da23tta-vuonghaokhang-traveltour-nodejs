import crypto from 'node:crypto';

// Link thanh toán hết hạn sau số phút này; quá hạn khách phải tạo link mới
export const VNPAY_LINK_MINUTES = 15;

export const isVnpayConfigured = () =>
  Boolean(process.env.VNP_TMN_CODE && process.env.VNP_HASH_SECRET && process.env.VNP_URL && process.env.VNP_RETURN_URL);

const pad = (number) => String(number).padStart(2, '0');

// VNPay nhận thời gian dạng yyyyMMddHHmmss theo giờ Việt Nam (máy chủ chạy giờ Việt Nam, như utils/date.js)
const toVnpayTime = (date) =>
  `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
  `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;

// 20261223143005 → 2026-12-23T14:30:05, cùng dạng ngày giờ các API khác trả về
export const fromVnpayTime = (value) => {
  const match = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  return `${year}-${month}-${day}T${hour}:${minute}:${second}`;
};

// Theo tài liệu VNPay: xếp tham số theo tên, giá trị mã hóa kiểu form (dấu cách thành +), nối bằng &.
// Chuỗi này vừa để ký vừa làm query của link, lệch một ký tự là VNPay báo sai chữ ký
const toQueryString = (params) =>
  Object.keys(params)
    .sort()
    .map((key) => `${key}=${encodeURIComponent(params[key]).replace(/%20/g, '+')}`)
    .join('&');

const sign = (data) => crypto.createHmac('sha512', process.env.VNP_HASH_SECRET).update(data, 'utf8').digest('hex');

export const createPaymentUrl = ({ txnRef, amount, orderInfo, ipAddr, now = new Date() }) => {
  const expireAt = new Date(now.getTime() + VNPAY_LINK_MINUTES * 60_000);
  const params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: process.env.VNP_TMN_CODE,
    // VNPay tính theo đơn vị nhỏ nhất: nhân 100 (không có số lẻ vì tiền đồng)
    vnp_Amount: String(amount * 100),
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: 'other',
    vnp_Locale: 'vn',
    vnp_ReturnUrl: process.env.VNP_RETURN_URL,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: toVnpayTime(now),
    vnp_ExpireDate: toVnpayTime(expireAt),
  };
  const query = toQueryString(params);
  return {
    url: `${process.env.VNP_URL}?${query}&vnp_SecureHash=${sign(query)}`,
    expiresAt: fromVnpayTime(params.vnp_ExpireDate),
  };
};

// Ký lại mọi tham số vnp_ (trừ chính chữ ký) rồi so với vnp_SecureHash VNPay gửi kèm.
// Đúng chữ ký thì số tiền, mã đơn, kết quả trong query là do VNPay gửi, không bị ai sửa trên đường đi
export const verifySignature = (query) => {
  const { vnp_SecureHash: secureHash, vnp_SecureHashType: _hashType, ...rest } = query;
  const params = Object.fromEntries(Object.entries(rest).filter(([key]) => key.startsWith('vnp_')));
  // Tham số lặp lại (?vnp_Amount=1&vnp_Amount=2) thành mảng: coi như không hợp lệ
  if (typeof secureHash !== 'string' || Object.values(params).some((value) => typeof value !== 'string')) return false;

  const expected = Buffer.from(sign(toQueryString(params)), 'utf8');
  const received = Buffer.from(secureHash.toLowerCase(), 'utf8');
  // timingSafeEqual: so sánh mất cùng thời gian dù sai ở ký tự nào, không đoán dần được chữ ký
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
};
