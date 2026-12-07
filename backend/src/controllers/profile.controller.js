import * as profileService from '../services/profile.service.js';
import { sendSuccess } from '../utils/response.js';

const userId = (req) => req.user.ma_nguoi_dung;

export const getProfile = async (req, res) =>
  sendSuccess(res, await profileService.getProfile(userId(req)), 'Thông tin hồ sơ');

export const updateProfile = async (req, res) =>
  sendSuccess(res, await profileService.updateProfile(userId(req), req.body ?? {}), 'Đã cập nhật hồ sơ');

export const changePassword = async (req, res) => {
  await profileService.changePassword(userId(req), req.body ?? {});
  sendSuccess(res, null, 'Đã đổi mật khẩu');
};
