import * as paymentService from '../services/payment.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

// VNPay bắt buộc gửi IP người mua; chạy local Node trả ::1 hoặc ::ffff:127.0.0.1, đổi về dạng IPv4 cho chắc
const clientIp = (req) => {
  const ip = (req.ip ?? '').replace(/^::ffff:/, '');
  return !ip || ip === '::1' ? '127.0.0.1' : ip;
};

export const createVnpayPayment = async (req, res) =>
  sendSuccess(
    res,
    await paymentService.createVnpayPayment(req.user.ma_nguoi_dung, parseId(req.params.id), req.body ?? {}, clientIp(req)),
    'Đã tạo link thanh toán VNPay',
  );

export const vnpayReturn = async (req, res) => {
  const { message, data } = await paymentService.handleVnpayReturn(req.query);
  sendSuccess(res, data, message);
};

// IPN do máy chủ VNPay gọi nên trả đúng dạng VNPay quy định ({ RspCode, Message }), không theo { success, message, data }
export const vnpayIpn = async (req, res) => res.status(200).json(await paymentService.handleVnpayIpn(req.query));
