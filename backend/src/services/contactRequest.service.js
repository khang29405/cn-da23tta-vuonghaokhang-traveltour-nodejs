import AppError from '../utils/AppError.js';
import * as contactRequestModel from '../models/contactRequest.model.js';
import * as tourModel from '../models/tour.model.js';
import { parsePagination, buildPagination, toPaginatedData } from '../utils/pagination.js';
import { toKeyword, toLikePattern } from '../utils/queryFilter.js';
import { requireText, optionalText, requirePhone, optionalEmail, requireId } from '../utils/validation.js';
import { CONTACT_REQUEST_STATUS, ROLES } from '../utils/constants.js';

const STATUSES = Object.values(CONTACT_REQUEST_STATUS);

// Khách vãng lai gửi được; đang đăng nhập bằng tài khoản khách thì gắn tài khoản để nhân viên biết là khách quen.
// Tour đang ẩn báo 404 như trang chi tiết tour để khách không biết được tour ẩn
export const createContactRequest = async (body, user) => {
  const hoTen = requireText(body.ho_ten, 'họ tên', 100);
  const soDienThoai = requirePhone(body.so_dien_thoai, 'số điện thoại');
  const email = optionalEmail(body.email, 'email');
  const noiDung = requireText(body.noi_dung, 'nội dung cần tư vấn', 1000);

  let maTour = null;
  if (body.ma_tour !== undefined && body.ma_tour !== null && body.ma_tour !== '') {
    maTour = requireId(body.ma_tour, 'tour');
    const tour = await tourModel.findTourById(maTour);
    if (!tour || !tour.trang_thai_hien_thi) throw new AppError('Không tìm thấy tour', 404);
  }

  const maKhachHang = user?.vai_tro === ROLES.CUSTOMER ? user.ma_nguoi_dung : null;
  const id = await contactRequestModel.insertContactRequest({ hoTen, soDienThoai, email, noiDung, maTour, maKhachHang });
  // Khách chỉ cần biết đã gửi được; trạng thái, ghi chú xử lý là thông tin nội bộ
  const { ma_yeu_cau, ho_ten, so_dien_thoai, email: savedEmail, noi_dung, ngay_gui, ma_tour, ten_tour } =
    await contactRequestModel.findContactRequestById(id);
  return { ma_yeu_cau, ho_ten, so_dien_thoai, email: savedEmail, noi_dung, ngay_gui, ma_tour, ten_tour };
};

// counts tính trên mọi yêu cầu (không theo bộ lọc) để các tab trạng thái luôn hiện đủ số lượng như trang xử lý đơn
export const getContactRequests = async (query) => {
  const keyword = toKeyword(query.keyword);
  const filters = {
    keyword: keyword ? toLikePattern(keyword) : null,
    status: STATUSES.includes(query.status) ? query.status : null,
  };
  const [total, statusRows] = await Promise.all([
    contactRequestModel.countContactRequests(filters),
    contactRequestModel.countAllContactRequestsByStatus(),
  ]);
  const pagination = buildPagination(parsePagination(query), total);
  const items = await contactRequestModel.findContactRequests(filters, pagination);

  const counts = Object.fromEntries(STATUSES.map((value) => [value, 0]));
  for (const row of statusRows) counts[row.trang_thai] = row.total;
  counts.all = statusRows.reduce((sum, row) => sum + row.total, 0);

  return { ...toPaginatedData(items, pagination), filter: { keyword: keyword || null, status: filters.status }, counts };
};

// Đổi qua lại giữa các trạng thái đều được (gọi lại lần hai, khách đổi ý...); ghi lại ai cập nhật gần nhất
export const updateContactRequest = async (staffId, id, body) => {
  if (!STATUSES.includes(body.trang_thai)) throw new AppError('Trạng thái yêu cầu không hợp lệ', 400);
  const note = optionalText(body.ghi_chu_xu_ly, 'ghi chú xử lý', 500);

  if (!(await contactRequestModel.findContactRequestById(id))) {
    throw new AppError('Không tìm thấy yêu cầu tư vấn', 404);
  }
  await contactRequestModel.updateContactRequest(id, { status: body.trang_thai, note, staffId });
  return contactRequestModel.findContactRequestById(id);
};
