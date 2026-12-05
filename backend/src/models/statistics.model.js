import { sql, getPool } from '../config/db.js';
import { ROLES, BOOKING_STATUS, DEPARTURE_STATUS } from '../utils/constants.js';

// Doanh thu là tiền đã thu thật (tổng phiếu thu THANH_TOAN), ghi nhận theo ngày khởi hành của đơn.
// Cộng phiếu thu theo từng đơn trước rồi mới nối, để so_luong_khach không bị nhân lên khi đơn có nhiều phiếu thu
const PAID_PER_BOOKING = '(SELECT ma_don, SUM(so_tien) AS da_thu FROM THANH_TOAN GROUP BY ma_don)';

const PAID_BOOKINGS_FROM = `
  FROM ${PAID_PER_BOOKING} thu
  JOIN DON_DAT_TOUR d   ON d.ma_don = thu.ma_don
  JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh`;

const createRequest = async () => new sql.Request(await getPool());

// Chỉ trả các tháng có doanh thu; service bù 0 cho đủ 12 tháng
export const sumRevenueByMonth = async (year) => {
  const request = await createRequest();
  const result = await request
    .input('start', sql.Date, `${year}-01-01`)
    .input('end', sql.Date, `${year + 1}-01-01`).query(`
      SELECT MONTH(l.ngay_khoi_hanh) AS thang, SUM(thu.da_thu) AS doanh_thu,
             COUNT(*) AS so_don, SUM(d.so_luong_khach) AS so_khach
      ${PAID_BOOKINGS_FROM}
      WHERE l.ngay_khoi_hanh >= @start AND l.ngay_khoi_hanh < @end
      GROUP BY MONTH(l.ngay_khoi_hanh)`);
  return result.recordset;
};

// Lấp đầy chỉ tính lịch chưa bị hủy; chỗ đã đặt gồm cả đơn chờ xác nhận vì đơn đó đang giữ chỗ.
// Tour có lịch trong khoảng mà chưa thu đồng nào vẫn hiện (doanh thu 0) để thấy tour bán chậm
export const sumRevenueByTour = async ({ from, to }) => {
  const request = await createRequest();
  const conditions = ['l.ma_tour = t.ma_tour'];
  if (from) {
    request.input('from', sql.Date, from);
    conditions.push('l.ngay_khoi_hanh >= @from');
  }
  if (to) {
    request.input('to', sql.Date, to);
    conditions.push('l.ngay_khoi_hanh <= @to');
  }
  const departureFilter = conditions.join(' AND ');
  const result = await request
    .input('cancelledDeparture', sql.VarChar(20), DEPARTURE_STATUS.CANCELLED)
    .input('cancelledBooking', sql.VarChar(20), BOOKING_STATUS.CANCELLED).query(`
      SELECT t.ma_tour, t.ten_tour,
             ISNULL(rev.doanh_thu, 0) AS doanh_thu, rev.so_don, ISNULL(rev.so_khach, 0) AS so_khach,
             ISNULL(seat.tong_so_cho, 0) AS tong_so_cho, ISNULL(seat.so_cho_da_dat, 0) AS so_cho_da_dat
      FROM TOUR t
      OUTER APPLY (
        SELECT SUM(thu.da_thu) AS doanh_thu, COUNT(*) AS so_don, SUM(d.so_luong_khach) AS so_khach
        ${PAID_BOOKINGS_FROM}
        WHERE ${departureFilter}
      ) rev
      OUTER APPLY (
        SELECT SUM(l.tong_so_cho) AS tong_so_cho, SUM(booked.so_khach) AS so_cho_da_dat
        FROM LICH_KHOI_HANH l
        OUTER APPLY (
          SELECT SUM(d.so_luong_khach) AS so_khach FROM DON_DAT_TOUR d
          WHERE d.ma_lich_khoi_hanh = l.ma_lich_khoi_hanh AND d.trang_thai_don <> @cancelledBooking
        ) booked
        WHERE ${departureFilter} AND l.trang_thai <> @cancelledDeparture
      ) seat
      WHERE rev.doanh_thu > 0 OR seat.tong_so_cho > 0
      ORDER BY doanh_thu DESC, t.ma_tour`);
  return result.recordset;
};

export const findOverview = async () => {
  const request = await createRequest();
  // Công nợ chỉ tính đơn đã xác nhận: đơn chờ xác nhận chưa chốt với khách, có thể còn bị hủy
  const result = await request
    .input('customerRole', sql.VarChar(20), ROLES.CUSTOMER)
    .input('confirmed', sql.VarChar(20), BOOKING_STATUS.CONFIRMED).query(`
    SELECT
      (SELECT ISNULL(SUM(so_tien), 0) FROM THANH_TOAN) AS tong_doanh_thu,
      debt.tien_con_phai_thu, debt.so_don_chua_thanh_toan_du,
      (SELECT COUNT(*) FROM DON_DAT_TOUR) AS so_don,
      (SELECT COUNT(*) FROM NGUOI_DUNG nd JOIN VAI_TRO vt ON vt.ma_vai_tro = nd.ma_vai_tro
        WHERE vt.ten_vai_tro = @customerRole) AS so_khach_hang,
      (SELECT COUNT(*) FROM TOUR) AS so_tour,
      (SELECT COUNT(*) FROM TOUR WHERE trang_thai_hien_thi = 1) AS so_tour_dang_hien
    FROM (
      SELECT ISNULL(SUM(d.tong_tien - ISNULL(thu.da_thu, 0)), 0) AS tien_con_phai_thu,
             COUNT(*) AS so_don_chua_thanh_toan_du
      FROM DON_DAT_TOUR d
      LEFT JOIN ${PAID_PER_BOOKING} thu ON thu.ma_don = d.ma_don
      WHERE d.trang_thai_don = @confirmed AND ISNULL(thu.da_thu, 0) < d.tong_tien
    ) debt`);
  return result.recordset[0];
};
