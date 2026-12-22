import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import AppError from '../utils/AppError.js';
import { ROLES, ACCOUNT_STATUS } from '../utils/constants.js';
import { signToken, verifyToken } from '../utils/token.js';
import { requirePassword } from '../utils/validation.js';
import { sendMail, isMailConfigured } from '../config/mailer.js';
import { passwordResetMail } from '../utils/mailTemplates.js';
import {
  findUserByEmail,
  findUserById,
  createUser,
  savePasswordResetToken,
  clearPasswordResetToken,
  findSecondsSinceResetRequest,
  findUserByResetToken,
  resetPasswordByToken,
} from '../models/user.model.js';

// Giống giá trị trong scripts/hash-password.js
const SALT_ROUNDS = 10;

// Dùng chung cho tạo tài khoản và đổi mật khẩu (hồ sơ cá nhân)
export const hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Số điện thoại Việt Nam: 10 chữ số, bắt đầu bằng 0
const PHONE_PATTERN = /^0\d{9}$/;

// Mã lỗi SQL Server khi vi phạm UNIQUE (hai người đăng ký cùng email cùng lúc)
const SQL_DUPLICATE_KEY_ERRORS = [2601, 2627];

const LOCKED_MESSAGE = 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ hotline để được hỗ trợ';

const toText = (value) => (typeof value === 'string' ? value.trim() : '');

// Bỏ mã băm mật khẩu trước khi trả về client
const toPublicUser = ({ mat_khau, ...user }) => user;

const validateRegisterInput = (body) => {
  const hoTen = toText(body.ho_ten);
  const email = toText(body.email).toLowerCase();
  const soDienThoai = toText(body.so_dien_thoai) || null;
  const diaChi = toText(body.dia_chi) || null;

  if (!hoTen) throw new AppError('Vui lòng nhập họ tên', 400);
  if (hoTen.length > 100) throw new AppError('Họ tên tối đa 100 ký tự', 400);
  if (!EMAIL_PATTERN.test(email) || email.length > 100) throw new AppError('Email không hợp lệ', 400);
  const matKhau = requirePassword(body.mat_khau);
  if (soDienThoai && !PHONE_PATTERN.test(soDienThoai)) {
    throw new AppError('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0', 400);
  }
  if (diaChi && diaChi.length > 255) throw new AppError('Địa chỉ tối đa 255 ký tự', 400);

  return { hoTen, email, matKhau, soDienThoai, diaChi };
};

// Dùng chung cho đăng ký (khách hàng) và quản trị thêm nhân viên; vai trò do server truyền vào,
// không lấy từ dữ liệu client gửi lên. Trả về mã người dùng vừa tạo
export const createAccount = async (body, vaiTro) => {
  const { hoTen, email, matKhau, soDienThoai, diaChi } = validateRegisterInput(body);

  if (await findUserByEmail(email)) {
    throw new AppError('Email đã được sử dụng', 409);
  }

  const matKhauBam = await hashPassword(matKhau);

  try {
    return await createUser({ hoTen, email, matKhauBam, soDienThoai, diaChi, vaiTro });
  } catch (err) {
    if (SQL_DUPLICATE_KEY_ERRORS.includes(err.number)) {
      throw new AppError('Email đã được sử dụng', 409);
    }
    throw err;
  }
};

export const register = async (body) => findUserById(await createAccount(body, ROLES.CUSTOMER));

export const login = async (body) => {
  const email = toText(body.email).toLowerCase();
  const matKhau = typeof body.mat_khau === 'string' ? body.mat_khau : '';

  if (!email || !matKhau) {
    throw new AppError('Vui lòng nhập email và mật khẩu', 400);
  }

  const user = await findUserByEmail(email);
  // Cùng một thông báo cho "sai email" và "sai mật khẩu" để không lộ email nào đã đăng ký
  const isMatch = user ? await bcrypt.compare(matKhau, user.mat_khau) : false;
  if (!isMatch) {
    throw new AppError('Email hoặc mật khẩu không đúng', 401);
  }

  if (user.trang_thai_tai_khoan === ACCOUNT_STATUS.LOCKED) {
    throw new AppError(LOCKED_MESSAGE, 403);
  }

  const nguoiDung = toPublicUser(user);
  return { token: signToken(nguoiDung), nguoi_dung: nguoiDung };
};

// Dùng cho middleware authenticate: đọc lại người dùng từ CSDL ở mỗi request,
// nhờ vậy token cũ của tài khoản đã bị xóa hoặc bị khóa không dùng được nữa
export const getUserFromToken = async (token) => {
  const payload = verifyToken(token);
  if (!payload) {
    throw new AppError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn, vui lòng đăng nhập lại', 401);
  }

  const user = await findUserById(payload.ma_nguoi_dung);
  if (!user) {
    throw new AppError('Tài khoản không còn tồn tại, vui lòng đăng nhập lại', 401);
  }
  if (user.trang_thai_tai_khoan === ACCOUNT_STATUS.LOCKED) {
    throw new AppError(LOCKED_MESSAGE, 403);
  }

  return user;
};

const RESET_TOKEN_MINUTES = 15;
// Chặn bấm gửi liên tục làm đầy hộp thư người nhận và bị Gmail coi là gửi thư rác
const RESEND_WAIT_SECONDS = 60;
const INVALID_RESET_TOKEN_MESSAGE = 'Link đặt lại mật khẩu không hợp lệ hoặc đã được sử dụng, vui lòng gửi yêu cầu mới';
const EXPIRED_RESET_TOKEN_MESSAGE = `Link đặt lại mật khẩu đã hết hạn (chỉ dùng được trong ${RESET_TOKEN_MINUTES} phút), vui lòng gửi yêu cầu mới`;
const MAIL_UNAVAILABLE_MESSAGE =
  'Hệ thống tạm thời chưa gửi được email, vui lòng thử lại sau ít phút hoặc gọi hotline để được hỗ trợ';

// CSDL chỉ lưu bản băm nên lộ bảng NGUOI_DUNG cũng không dùng được link. Mã là 32 byte ngẫu nhiên,
// không đoán dò được như mật khẩu, nên SHA-256 là đủ, không cần bcrypt
const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const getFrontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');

// Sinh viên đã chốt ở Bước 41: báo rõ email chưa đăng ký (trang đăng ký vốn đã báo "Email đã được sử dụng")
export const forgotPassword = async (body) => {
  const email = toText(body.email).toLowerCase();
  if (!email) throw new AppError('Vui lòng nhập email', 400);
  if (!EMAIL_PATTERN.test(email) || email.length > 100) throw new AppError('Email không hợp lệ', 400);
  if (!isMailConfigured()) throw new AppError(MAIL_UNAVAILABLE_MESSAGE, 503);

  const user = await findUserByEmail(email);
  if (!user) throw new AppError('Email này chưa đăng ký tài khoản', 404);
  if (user.trang_thai_tai_khoan === ACCOUNT_STATUS.LOCKED) throw new AppError(LOCKED_MESSAGE, 403);

  const secondsSinceLast = await findSecondsSinceResetRequest(user.ma_nguoi_dung, RESET_TOKEN_MINUTES);
  if (secondsSinceLast !== null && secondsSinceLast < RESEND_WAIT_SECONDS) {
    throw new AppError(
      `Link vừa được gửi tới email này, vui lòng chờ ${RESEND_WAIT_SECONDS - secondsSinceLast} giây rồi gửi lại`,
      429,
    );
  }

  const token = crypto.randomBytes(32).toString('hex');
  await savePasswordResetToken(user.ma_nguoi_dung, hashResetToken(token), RESET_TOKEN_MINUTES);

  const siteUrl = getFrontendUrl();
  const mail = passwordResetMail({
    hoTen: user.ho_ten,
    email: user.email,
    link: `${siteUrl}/dat-lai-mat-khau?token=${token}`,
    minutes: RESET_TOKEN_MINUTES,
    siteUrl,
  });
  try {
    await sendMail({ to: user.email, ...mail });
  } catch {
    // Thư không đi được thì bỏ mã vừa tạo, để người dùng gửi lại ngay mà không bị chặn 60 giây
    await clearPasswordResetToken(user.ma_nguoi_dung);
    throw new AppError(MAIL_UNAVAILABLE_MESSAGE, 503);
  }

  return { email: user.email, hieu_luc_phut: RESET_TOKEN_MINUTES, gui_lai_sau_giay: RESEND_WAIT_SECONDS };
};

export const resetPassword = async (body) => {
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  // Mã do server sinh luôn là 64 ký tự hex; sai dạng thì khỏi tra CSDL
  if (!/^[0-9a-f]{64}$/.test(token)) throw new AppError(INVALID_RESET_TOKEN_MESSAGE, 400);

  const tokenHash = hashResetToken(token);
  const user = await findUserByResetToken(tokenHash);
  if (!user) throw new AppError(INVALID_RESET_TOKEN_MESSAGE, 400);
  if (user.da_het_han) throw new AppError(EXPIRED_RESET_TOKEN_MESSAGE, 400);
  // Tài khoản bị khóa sau khi đã nhận link
  if (user.trang_thai_tai_khoan === ACCOUNT_STATUS.LOCKED) throw new AppError(LOCKED_MESSAGE, 403);

  const matKhau = requirePassword(body.mat_khau, 'mật khẩu mới');
  if (!(await resetPasswordByToken(tokenHash, await hashPassword(matKhau)))) {
    throw new AppError(INVALID_RESET_TOKEN_MESSAGE, 400);
  }
};
