import * as publicTourService from '../services/publicTour.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

// /api/tours (công khai, không cần đăng nhập; req.user có khi gửi kèm token hợp lệ)

export const getHomeTours = async (req, res) =>
  sendSuccess(res, await publicTourService.getHomeTours(req.user), 'Dữ liệu trang chủ');

export const getTourDestinations = async (req, res) =>
  sendSuccess(res, await publicTourService.getTourDestinations(), 'Danh sách điểm đến có tour');

export const getTours = async (req, res) =>
  sendSuccess(res, await publicTourService.getTours(req.query, req.user), 'Danh sách tour');

export const getTourById = async (req, res) =>
  sendSuccess(res, await publicTourService.getTourDetail(parseId(req.params.id), req.user), 'Chi tiết tour');
