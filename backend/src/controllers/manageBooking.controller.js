import * as manageBookingService from '../services/manageBooking.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

const staffId = (req) => req.user.ma_nguoi_dung;

export const getBookings = async (req, res) =>
  sendSuccess(res, await manageBookingService.getBookings(req.query), 'Danh sách đơn đặt tour');

export const getBookingById = async (req, res) =>
  sendSuccess(res, await manageBookingService.getBookingDetail(parseId(req.params.id)), 'Chi tiết đơn đặt tour');

export const confirmBooking = async (req, res) =>
  sendSuccess(res, await manageBookingService.confirmBooking(staffId(req), parseId(req.params.id)), 'Đã xác nhận đơn');

export const cancelBooking = async (req, res) =>
  sendSuccess(
    res,
    await manageBookingService.cancelBooking(staffId(req), parseId(req.params.id)),
    'Đã hủy đơn, số chỗ đã được trả lại',
  );

export const completeBooking = async (req, res) =>
  sendSuccess(res, await manageBookingService.completeBooking(parseId(req.params.id)), 'Đơn đã chuyển sang hoàn tất');

export const addPayment = async (req, res) =>
  sendSuccess(
    res,
    await manageBookingService.addPayment(parseId(req.params.id), req.body ?? {}),
    'Đã ghi nhận thanh toán',
    201,
  );
