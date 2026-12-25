import * as notificationService from '../services/notification.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseId } from '../utils/validation.js';

const userId = (req) => req.user.ma_nguoi_dung;

export const getMyNotifications = async (req, res) =>
  sendSuccess(res, await notificationService.getMyNotifications(userId(req), req.query), 'Danh sách thông báo');

export const readNotification = async (req, res) =>
  sendSuccess(res, await notificationService.readNotification(userId(req), parseId(req.params.id)), 'Đã đánh dấu thông báo là đã đọc');

export const readAllNotifications = async (req, res) =>
  sendSuccess(res, await notificationService.readAllNotifications(userId(req)), 'Đã đánh dấu tất cả thông báo là đã đọc');
