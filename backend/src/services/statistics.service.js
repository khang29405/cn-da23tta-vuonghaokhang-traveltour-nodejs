import AppError from '../utils/AppError.js';
import * as statisticsModel from '../models/statistics.model.js';
import * as bookingModel from '../models/booking.model.js';
import { requireInteger, requireDate } from '../utils/validation.js';
import { BOOKING_STATUS } from '../utils/constants.js';

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

// Khác các bộ lọc danh sách (giá trị sai thì bỏ qua): thống kê báo 400 để không hiện nhầm số của năm/khoảng khác
const optionalDate = (value, label) => (value === undefined || value === '' ? null : requireDate(value, label));

// Không gửi năm thì lấy năm hiện tại
const parseYear = (value) =>
  value === undefined || value === ''
    ? new Date().getFullYear()
    : requireInteger(value, 'năm', { min: 2000, max: 2100 });

export const getRevenueByMonth = async (query) => {
  const year = parseYear(query.year);
  const rows = await statisticsModel.sumRevenueByMonth(year);

  const months = MONTHS.map(
    (month) => rows.find((row) => row.thang === month) ?? { thang: month, doanh_thu: 0, so_don: 0, so_khach: 0 },
  );
  return {
    nam: year,
    tong_doanh_thu: months.reduce((sum, month) => sum + month.doanh_thu, 0),
    thang: months,
  };
};

export const getRevenueByTour = async (query) => {
  const from = optionalDate(query.from, 'ngày khởi hành từ');
  const to = optionalDate(query.to, 'ngày khởi hành đến');
  if (from && to && from > to) {
    throw new AppError('Ngày khởi hành từ phải trước hoặc bằng ngày khởi hành đến', 400);
  }

  const rows = await statisticsModel.sumRevenueByTour({ from, to });
  // Tỉ lệ lấp đầy tính theo %, 1 chữ số thập phân; tour chỉ có doanh thu từ lịch đã hủy thì không có tỉ lệ (null)
  const tours = rows.map((tour) => ({
    ...tour,
    ty_le_lap_day: tour.tong_so_cho > 0 ? Math.round((tour.so_cho_da_dat / tour.tong_so_cho) * 1000) / 10 : null,
  }));
  return {
    tu_ngay: from,
    den_ngay: to,
    tong_doanh_thu: tours.reduce((sum, tour) => sum + tour.doanh_thu, 0),
    tours,
  };
};

export const getOverview = async () => {
  const [overview, statusRows] = await Promise.all([
    statisticsModel.findOverview(),
    bookingModel.countAllBookingsByStatus(),
  ]);
  const byStatus = Object.fromEntries(Object.values(BOOKING_STATUS).map((value) => [value, 0]));
  for (const row of statusRows) byStatus[row.trang_thai_don] = row.total;
  return { ...overview, so_don_theo_trang_thai: byStatus };
};
