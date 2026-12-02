import * as reviewService from '../services/review.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

const customerId = (req) => req.user.ma_nguoi_dung;

export const getTourReviews = async (req, res) =>
  sendSuccess(res, await reviewService.getTourReviews(parseId(req.params.id), req.query), 'Đánh giá của tour');

export const createReview = async (req, res) =>
  sendSuccess(
    res,
    await reviewService.createReview(customerId(req), parseId(req.params.id), req.body ?? {}),
    'Cảm ơn bạn đã đánh giá chuyến đi',
    201,
  );

export const updateReview = async (req, res) =>
  sendSuccess(
    res,
    await reviewService.updateReview(customerId(req), parseId(req.params.id), req.body ?? {}),
    'Đã cập nhật đánh giá',
  );

export const deleteReview = async (req, res) => {
  await reviewService.deleteReview(customerId(req), parseId(req.params.id));
  sendSuccess(res, null, 'Đã xóa đánh giá');
};

export const getAdminReviews = async (req, res) =>
  sendSuccess(res, await reviewService.getAdminReviews(req.query), 'Danh sách đánh giá');

export const setReviewVisibility = async (req, res) => {
  const review = await reviewService.setReviewVisibility(parseId(req.params.id), req.body ?? {});
  sendSuccess(res, review, review.trang_thai_hien_thi ? 'Đã hiện đánh giá' : 'Đã ẩn đánh giá');
};
