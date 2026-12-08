import * as contactRequestService from '../services/contactRequest.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

export const createContactRequest = async (req, res) =>
  sendSuccess(
    res,
    await contactRequestService.createContactRequest(req.body ?? {}, req.user),
    'Đã gửi yêu cầu tư vấn, nhân viên sẽ gọi lại cho bạn trong giờ làm việc',
    201,
  );

export const getContactRequests = async (req, res) =>
  sendSuccess(res, await contactRequestService.getContactRequests(req.query), 'Danh sách yêu cầu tư vấn');

export const updateContactRequest = async (req, res) =>
  sendSuccess(
    res,
    await contactRequestService.updateContactRequest(req.user.ma_nguoi_dung, parseId(req.params.id), req.body ?? {}),
    'Đã cập nhật yêu cầu tư vấn',
  );
