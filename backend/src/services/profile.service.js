import bcrypt from 'bcrypt';
import AppError from '../utils/AppError.js';
import { requireText, optionalText, requirePhone, requirePassword } from '../utils/validation.js';
import { hashPassword } from './auth.service.js';
import * as userModel from '../models/user.model.js';

export const getProfile = (userId) => userModel.findUserById(userId);

// Trường không gửi thì giữ giá trị cũ, để gọi API chỉ với ho_ten không vô tình xóa số điện thoại, địa chỉ.
// Gửi chuỗi rỗng thì xóa. email, vai_tro gửi lên bị bỏ qua (không đổi được)
export const updateProfile = async (userId, body) => {
  const current = await userModel.findUserById(userId);
  const pick = (field) => (body[field] === undefined ? current[field] ?? '' : body[field]);

  const hoTen = requireText(pick('ho_ten'), 'họ tên', 100);
  const phone = typeof pick('so_dien_thoai') === 'string' ? pick('so_dien_thoai').trim() : '';
  const soDienThoai = phone ? requirePhone(phone, 'số điện thoại') : null;
  const diaChi = optionalText(pick('dia_chi'), 'địa chỉ', 255);

  await userModel.updateProfile(userId, { hoTen, soDienThoai, diaChi });
  return userModel.findUserById(userId);
};

export const changePassword = async (userId, body) => {
  const matKhauCu = typeof body.mat_khau_cu === 'string' ? body.mat_khau_cu : '';
  if (!matKhauCu) throw new AppError('Vui lòng nhập mật khẩu hiện tại', 400);
  const matKhauMoi = requirePassword(body.mat_khau_moi, 'mật khẩu mới');

  // Sai mật khẩu cũ trả 400, không trả 401: giao diện gặp 401 sẽ tự đăng xuất người dùng
  const matKhauBam = await userModel.findPasswordHashById(userId);
  if (!(await bcrypt.compare(matKhauCu, matKhauBam))) {
    throw new AppError('Mật khẩu hiện tại không đúng', 400);
  }
  if (matKhauMoi === matKhauCu) throw new AppError('Mật khẩu mới phải khác mật khẩu hiện tại', 400);

  await userModel.updatePassword(userId, await hashPassword(matKhauMoi));
};
