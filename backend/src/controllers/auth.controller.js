import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';

// POST /api/auth/register
export const register = async (req, res) => {
  const nguoiDung = await authService.register(req.body ?? {});
  sendSuccess(res, nguoiDung, 'Đăng ký thành công, mời bạn đăng nhập', 201);
};

// POST /api/auth/login
export const login = async (req, res) => {
  const result = await authService.login(req.body ?? {});
  sendSuccess(res, result, 'Đăng nhập thành công');
};

// GET /api/auth/me: req.user đã được middleware authenticate đọc từ CSDL
export const getMe = (req, res) => sendSuccess(res, req.user, 'Thông tin tài khoản');

// POST /api/auth/forgot-password
export const forgotPassword = async (req, res) => {
  const result = await authService.forgotPassword(req.body ?? {});
  sendSuccess(
    res,
    result,
    `Đã gửi link đặt lại mật khẩu tới ${result.email}. Link dùng được trong ${result.hieu_luc_phut} phút, nếu không thấy thư hãy xem cả mục Thư rác`,
  );
};

// POST /api/auth/reset-password
export const resetPassword = async (req, res) => {
  await authService.resetPassword(req.body ?? {});
  sendSuccess(res, null, 'Đặt lại mật khẩu thành công, mời bạn đăng nhập bằng mật khẩu mới');
};
