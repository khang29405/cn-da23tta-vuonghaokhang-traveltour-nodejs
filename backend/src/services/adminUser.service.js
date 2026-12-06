import AppError from '../utils/AppError.js';
import { ROLES, ACCOUNT_STATUS, BOOKING_STATUS } from '../utils/constants.js';
import { parsePagination, buildPagination, toPaginatedData } from '../utils/pagination.js';
import { toKeyword, toLikePattern } from '../utils/queryFilter.js';
import { createAccount } from './auth.service.js';
import * as userModel from '../models/user.model.js';

// Giống các danh sách khác: giá trị lọc sai thì bỏ qua, không báo lỗi
const parseFilters = (query) => {
  const keyword = toKeyword(query.keyword);
  return {
    keyword: keyword ? toLikePattern(keyword) : null,
    status: Object.values(ACCOUNT_STATUS).includes(query.status) ? query.status : null,
  };
};

const getUsersByRole = async (role, query, openStatuses) => {
  const filters = parseFilters(query);
  const total = await userModel.countUsersByRole(role, filters);
  const pagination = buildPagination(parsePagination(query), total);
  const users = await userModel.findUsersByRole(role, filters, pagination, openStatuses);
  return toPaginatedData(users, pagination);
};

// Đơn chờ xác nhận, đã xác nhận đang giữ chỗ; khách bị khóa thì không tự xem hay hủy được nữa nên giao diện cần cảnh báo.
// Vẫn cho khóa (ví dụ khách đặt ảo), không chặn ở đây
const OPEN_BOOKING_STATUSES = [BOOKING_STATUS.PENDING, BOOKING_STATUS.CONFIRMED];

export const getCustomers = (query) => getUsersByRole(ROLES.CUSTOMER, query, OPEN_BOOKING_STATUSES);

// Chỉ tài khoản nhân viên; tài khoản quản trị không nằm trong danh sách này
export const getStaff = (query) => getUsersByRole(ROLES.STAFF, query);

export const createStaff = async (body) => userModel.findManagedUserById(await createAccount(body, ROLES.STAFF));

const findUserOrThrow = async (userId) => {
  const user = await userModel.findManagedUserById(userId);
  if (!user) throw new AppError('Không tìm thấy tài khoản', 404);
  return user;
};

// Khóa rồi thì token cũ cũng hết dùng được vì middleware authenticate đọc lại trạng thái ở mỗi request
export const lockUser = async (adminId, userId) => {
  if (userId === adminId) throw new AppError('Bạn không thể tự khóa tài khoản của mình', 400);
  const user = await findUserOrThrow(userId);
  // Chặn khóa quản trị để hệ thống không rơi vào cảnh không còn ai quản trị
  if (user.vai_tro === ROLES.ADMIN) throw new AppError('Không thể khóa tài khoản quản trị viên', 400);
  await userModel.updateAccountStatus(userId, ACCOUNT_STATUS.LOCKED);
  return { ...user, trang_thai_tai_khoan: ACCOUNT_STATUS.LOCKED };
};

export const unlockUser = async (userId) => {
  const user = await findUserOrThrow(userId);
  await userModel.updateAccountStatus(userId, ACCOUNT_STATUS.ACTIVE);
  return { ...user, trang_thai_tai_khoan: ACCOUNT_STATUS.ACTIVE };
};
