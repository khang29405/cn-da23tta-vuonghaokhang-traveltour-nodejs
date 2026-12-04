import AppError from '../utils/AppError.js';
import * as favoriteModel from '../models/favorite.model.js';
import * as tourModel from '../models/tour.model.js';
import { getToday } from '../utils/date.js';
import { parsePagination, buildPagination, toPaginatedData } from '../utils/pagination.js';
import { CARD_GRID_LIMIT } from './publicTour.service.js';

const SQL_DUPLICATE_KEY_ERRORS = [2601, 2627];

export const getMyFavorites = async (userId, query) => {
  const total = await favoriteModel.countFavorites(userId);
  const pagination = buildPagination(parsePagination(query, CARD_GRID_LIMIT), total);
  const tours = await tourModel.findFavoriteTourCards(getToday(), userId, pagination);
  return toPaginatedData(tours, pagination);
};

// Gọi lặp lại không báo lỗi (bấm trái tim hai lần); created cho controller biết trả 201 hay 200.
// Tour đang ẩn trả 404 giống trang chi tiết tour để khách không biết được tour ẩn
export const addFavorite = async (userId, tourId) => {
  const tour = await tourModel.findTourById(tourId);
  if (!tour || !tour.trang_thai_hien_thi) throw new AppError('Không tìm thấy tour', 404);

  let created;
  try {
    created = await favoriteModel.insertFavorite(userId, tourId);
  } catch (err) {
    // Hai lần gửi cùng lúc: lần sau vướng UNIQUE(ma_nguoi_dung, ma_tour), nghĩa là tour đã có trong yêu thích
    if (!SQL_DUPLICATE_KEY_ERRORS.includes(err.number)) throw err;
    created = false;
  }
  return { created, favorite: { ma_tour: tourId, da_yeu_thich: true } };
};

// Không kiểm tra tour còn hiện hay không để khách vẫn bỏ được tour đã bị ẩn; bỏ tour chưa yêu thích cũng không báo lỗi
export const removeFavorite = async (userId, tourId) => {
  const removed = await favoriteModel.deleteFavorite(userId, tourId);
  return { removed, favorite: { ma_tour: tourId, da_yeu_thich: false } };
};
