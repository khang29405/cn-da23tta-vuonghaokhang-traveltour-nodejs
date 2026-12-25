import AppError from '../utils/AppError.js';
import * as reviewModel from '../models/review.model.js';
import * as tourModel from '../models/tour.model.js';
import { markReviewInviteRead } from './notification.service.js';
import { parsePagination, buildPagination, toPaginatedData } from '../utils/pagination.js';
import { toFilterId } from '../utils/queryFilter.js';
import { requireInteger, optionalText, optionalBoolean } from '../utils/validation.js';
import { BOOKING_STATUS } from '../utils/constants.js';

const REVIEW_NOT_FOUND = 'Không tìm thấy đánh giá';
const BOOKING_NOT_FOUND = 'Không tìm thấy đơn đặt tour';
const MAX_CONTENT = 1000;
const SQL_DUPLICATE_KEY_ERRORS = [2601, 2627];

const STARS = [5, 4, 3, 2, 1];

// Trang công khai chỉ hiện tên đã che bớt: giữ tên gọi (chữ cuối), các chữ trước còn chữ cái đầu.
// "Phạm Gia Bảo" → "P. G. Bảo"; tên một chữ giữ nguyên
export const maskName = (fullName) => {
  const words = fullName.trim().split(/\s+/);
  const givenName = words.pop();
  return [...words.map((word) => `${word.charAt(0).toUpperCase()}.`), givenName].join(' ');
};

// so_sao 1–5; nội dung không bắt buộc, cắt khoảng trắng, gộp dòng trống thừa, tối đa 1000 ký tự
const parseReview = (body) => {
  const soSao = requireInteger(body.so_sao, 'số sao', { min: 1, max: 5 });
  const text = typeof body.noi_dung === 'string' ? body.noi_dung.replace(/\n{3,}/g, '\n\n') : body.noi_dung;
  return { soSao, noiDung: optionalText(text, 'nội dung đánh giá', MAX_CONTENT) };
};

/* ---------- Công khai ---------- */

// Tour đang ẩn trả 404 giống trang chi tiết tour
export const getTourReviews = async (tourId, query) => {
  const tour = await tourModel.findTourById(tourId);
  if (!tour || !tour.trang_thai_hien_thi) throw new AppError('Không tìm thấy tour', 404);

  const [rating, starRows] = await Promise.all([
    reviewModel.findTourRating(tourId),
    reviewModel.countVisibleReviewsByStar(tourId),
  ]);
  const pagination = buildPagination(parsePagination(query), rating.so_luot_danh_gia);
  const rows = await reviewModel.findVisibleReviewsByTour(tourId, pagination);
  const items = rows.map(({ ho_ten: hoTen, ...review }) => ({ ...review, ten_nguoi_danh_gia: maskName(hoTen) }));

  const byStar = Object.fromEntries(STARS.map((star) => [star, 0]));
  for (const row of starRows) byStar[row.so_sao] = row.total;

  return {
    ...toPaginatedData(items, pagination),
    tong_hop: { ...rating, theo_so_sao: byStar },
  };
};

/* ---------- Khách hàng ---------- */

// ma_khach_hang chỉ dùng để kiểm tra quyền, không trả về
const toReviewResponse = ({ ma_khach_hang: _maKhachHang, ...review }) => review;

// Đơn của người khác trả 404 như đơn không tồn tại (cùng cách với xem, hủy đơn ở Bước 22–23)
export const createReview = async (customerId, bookingId, body) => {
  const review = parseReview(body);
  const booking = await reviewModel.findBookingForReview(bookingId);
  if (!booking || booking.ma_khach_hang !== customerId) throw new AppError(BOOKING_NOT_FOUND, 404);
  if (booking.trang_thai_don !== BOOKING_STATUS.COMPLETED) {
    throw new AppError('Chỉ đánh giá được đơn đã hoàn tất (chuyến đi đã kết thúc)', 400);
  }
  if (booking.ma_danh_gia) throw new AppError('Đơn này đã được đánh giá, bạn có thể sửa đánh giá đã gửi', 409);

  let reviewId;
  try {
    reviewId = await reviewModel.insertReview(bookingId, review);
  } catch (err) {
    // Hai lần gửi cùng lúc: lần sau vướng ràng buộc UNIQUE(ma_don)
    if (SQL_DUPLICATE_KEY_ERRORS.includes(err.number)) {
      throw new AppError('Đơn này đã được đánh giá, bạn có thể sửa đánh giá đã gửi', 409);
    }
    throw err;
  }
  await markReviewInviteRead(bookingId);
  return toReviewResponse(await reviewModel.findReviewById(reviewId));
};

const findOwnReview = async (customerId, id) => {
  const review = await reviewModel.findReviewById(id);
  if (!review || review.ma_khach_hang !== customerId) throw new AppError(REVIEW_NOT_FOUND, 404);
  return review;
};

export const updateReview = async (customerId, id, body) => {
  const review = parseReview(body);
  await findOwnReview(customerId, id);
  await reviewModel.updateReview(id, review);
  return toReviewResponse(await reviewModel.findReviewById(id));
};

export const deleteReview = async (customerId, id) => {
  await findOwnReview(customerId, id);
  await reviewModel.deleteReview(id);
};

/* ---------- Quản trị ---------- */

const VISIBILITY_FILTERS = { visible: true, hidden: false };

// Giống các danh sách khác: giá trị lọc sai thì bỏ qua, không báo lỗi
const parseAdminFilters = (query) => {
  const rating = toFilterId(query.rating);
  return {
    tourId: toFilterId(query.tourId),
    rating: rating && rating <= 5 ? rating : null,
    visible: Object.hasOwn(VISIBILITY_FILTERS, query.visibility) ? VISIBILITY_FILTERS[query.visibility] : null,
  };
};

export const getAdminReviews = async (query) => {
  const filters = parseAdminFilters(query);
  const total = await reviewModel.countAdminReviews(filters);
  const pagination = buildPagination(parsePagination(query), total);
  const reviews = await reviewModel.findAdminReviews(filters, pagination);
  return toPaginatedData(reviews, pagination);
};

export const setReviewVisibility = async (id, body) => {
  const visible = optionalBoolean(body.trang_thai_hien_thi, 'trạng thái hiển thị', null);
  if (visible === null) throw new AppError('Vui lòng chọn trạng thái hiển thị (true/false)', 400);

  const review = await reviewModel.findReviewById(id);
  if (!review) throw new AppError(REVIEW_NOT_FOUND, 404);
  await reviewModel.setReviewVisibility(id, visible);
  return toReviewResponse(await reviewModel.findReviewById(id));
};
