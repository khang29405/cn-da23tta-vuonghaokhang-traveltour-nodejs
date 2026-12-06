import * as adminUserService from '../services/adminUser.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

export const getCustomers = async (req, res) =>
  sendSuccess(res, await adminUserService.getCustomers(req.query), 'Danh sách khách hàng');

export const getStaff = async (req, res) =>
  sendSuccess(res, await adminUserService.getStaff(req.query), 'Danh sách nhân viên');

export const createStaff = async (req, res) =>
  sendSuccess(res, await adminUserService.createStaff(req.body ?? {}), 'Đã thêm tài khoản nhân viên', 201);

export const lockUser = async (req, res) =>
  sendSuccess(
    res,
    await adminUserService.lockUser(req.user.ma_nguoi_dung, parseId(req.params.id)),
    'Đã khóa tài khoản',
  );

export const unlockUser = async (req, res) =>
  sendSuccess(res, await adminUserService.unlockUser(parseId(req.params.id)), 'Đã mở khóa tài khoản');
