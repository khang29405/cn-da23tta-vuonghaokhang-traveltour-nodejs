import * as favoriteService from '../services/favorite.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

const customerId = (req) => req.user.ma_nguoi_dung;

export const getMyFavorites = async (req, res) =>
  sendSuccess(res, await favoriteService.getMyFavorites(customerId(req), req.query), 'Danh sách tour yêu thích');

export const addFavorite = async (req, res) => {
  const { created, favorite } = await favoriteService.addFavorite(customerId(req), parseId(req.params.tourId));
  if (created) sendSuccess(res, favorite, 'Đã thêm tour vào danh sách yêu thích', 201);
  else sendSuccess(res, favorite, 'Tour đã có trong danh sách yêu thích');
};

export const removeFavorite = async (req, res) => {
  const { removed, favorite } = await favoriteService.removeFavorite(customerId(req), parseId(req.params.tourId));
  sendSuccess(res, favorite, removed ? 'Đã bỏ tour khỏi danh sách yêu thích' : 'Tour không có trong danh sách yêu thích');
};
