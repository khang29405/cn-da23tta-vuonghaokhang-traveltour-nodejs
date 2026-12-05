import * as statisticsService from '../services/statistics.service.js';
import { sendSuccess } from '../utils/response.js';

export const getRevenueByMonth = async (req, res) =>
  sendSuccess(res, await statisticsService.getRevenueByMonth(req.query), 'Doanh thu theo tháng');

export const getRevenueByTour = async (req, res) =>
  sendSuccess(res, await statisticsService.getRevenueByTour(req.query), 'Doanh thu theo tour');

export const getOverview = async (req, res) =>
  sendSuccess(res, await statisticsService.getOverview(), 'Số liệu tổng quan');
