import { sql, getPool } from '../config/db.js';
import { BOOKING_STATUS, DEPARTURE_STATUS, PAYMENT_STATUS, NOT_FULLY_PAID_FILTER } from '../utils/constants.js';

const createRequest = async (transaction) => new sql.Request(transaction ?? (await getPool()));

// UPDLOCK giữ dòng lịch tới hết transaction: hai người cùng đặt chỗ cuối thì người sau phải chờ và đọc số chỗ mới
export const findDepartureForBooking = async (id, transaction) => {
  const request = await createRequest(transaction);
  const result = await request.input('id', sql.Int, id).query(`
    SELECT l.ma_lich_khoi_hanh, CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh,
           l.so_cho_con_lai, l.trang_thai, t.gia, t.trang_thai_hien_thi, t.ten_tour
    FROM LICH_KHOI_HANH l WITH (UPDLOCK, ROWLOCK)
    JOIN TOUR t ON t.ma_tour = l.ma_tour
    WHERE l.ma_lich_khoi_hanh = @id`);
  return result.recordset[0] ?? null;
};

export const insertBooking = async (booking, transaction) => {
  const request = await createRequest(transaction);
  const result = await request
    .input('soKhach', sql.Int, booking.soLuongKhach)
    .input('donGia', sql.Decimal(12, 0), booking.donGia)
    .input('tongTien', sql.Decimal(12, 0), booking.tongTien)
    .input('hoTen', sql.NVarChar(100), booking.hoTenLienHe)
    .input('soDienThoai', sql.VarChar(15), booking.soDienThoaiLienHe)
    .input('ghiChu', sql.NVarChar(500), booking.ghiChu)
    .input('phuongThuc', sql.NVarChar(50), booking.phuongThuc)
    .input('lichId', sql.Int, booking.maLichKhoiHanh)
    .input('khachId', sql.Int, booking.maKhachHang).query(`
      INSERT INTO DON_DAT_TOUR (so_luong_khach, don_gia, tong_tien, ho_ten_lien_he, so_dien_thoai_lien_he,
                                ghi_chu, phuong_thuc_thanh_toan, ma_lich_khoi_hanh, ma_khach_hang)
      OUTPUT inserted.ma_don
      VALUES (@soKhach, @donGia, @tongTien, @hoTen, @soDienThoai, @ghiChu, @phuongThuc, @lichId, @khachId)`);
  return result.recordset[0].ma_don;
};

// Điều kiện so_cho_con_lai >= @soKhach là chốt chặn cuối: nếu lỡ thiếu khóa dòng thì cũng không trừ ra số âm
export const takeSeats = async (departureId, soKhach, transaction) => {
  const request = await createRequest(transaction);
  const result = await request
    .input('id', sql.Int, departureId)
    .input('soKhach', sql.Int, soKhach)
    .input('full', sql.VarChar(20), DEPARTURE_STATUS.FULL).query(`
      UPDATE LICH_KHOI_HANH
      SET so_cho_con_lai = so_cho_con_lai - @soKhach,
          trang_thai = CASE WHEN so_cho_con_lai = @soKhach THEN @full ELSE trang_thai END
      WHERE ma_lich_khoi_hanh = @id AND so_cho_con_lai >= @soKhach`);
  return result.rowsAffected[0] === 1;
};

// Khóa dòng đơn tới hết transaction: khách hủy đúng lúc nhân viên xác nhận thì bên sau phải chờ và đọc trạng thái mới
export const findBookingForUpdate = async (id, transaction) => {
  const request = await createRequest(transaction);
  const result = await request.input('id', sql.Int, id).query(`
    SELECT d.ma_don, d.ma_khach_hang, d.trang_thai_don, d.trang_thai_thanh_toan, d.so_luong_khach, d.tong_tien,
           d.ma_lich_khoi_hanh, CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh,
           CONVERT(CHAR(10), d.ngay_dat, 23) AS ngay_dat, CONVERT(CHAR(10), d.ngay_xac_nhan, 23) AS ngay_xac_nhan,
           l.trang_thai AS trang_thai_lich, t.so_ngay, t.ten_tour
    FROM DON_DAT_TOUR d WITH (UPDLOCK, ROWLOCK)
    JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
    JOIN TOUR t ON t.ma_tour = l.ma_tour
    WHERE d.ma_don = @id`);
  return result.recordset[0] ?? null;
};

// nguoiHuy: khách, nhân viên hay hệ thống (CANCELLED_BY); lyDoHuy chỉ hệ thống ghi, để khách và nhân viên biết vì sao đơn bị hủy
export const markBookingCancelled = async (id, { nguoiHuy, lyDoHuy = null }, transaction) => {
  const request = await createRequest(transaction);
  await request
    .input('id', sql.Int, id)
    .input('cancelled', sql.VarChar(20), BOOKING_STATUS.CANCELLED)
    .input('nguoiHuy', sql.VarChar(20), nguoiHuy)
    .input('lyDoHuy', sql.NVarChar(255), lyDoHuy).query(`
      UPDATE DON_DAT_TOUR
      SET trang_thai_don = @cancelled, ngay_huy = SYSDATETIME(), nguoi_huy = @nguoiHuy, ly_do_huy = @lyDoHuy
      WHERE ma_don = @id`);
};

// Có chỗ trống lại thì lịch đang "hết chỗ" mở bán lại; lịch đã khởi hành hoặc đã hủy giữ nguyên trạng thái
export const returnSeats = async (departureId, soKhach, transaction) => {
  const request = await createRequest(transaction);
  await request
    .input('id', sql.Int, departureId)
    .input('soKhach', sql.Int, soKhach)
    .input('full', sql.VarChar(20), DEPARTURE_STATUS.FULL)
    .input('open', sql.VarChar(20), DEPARTURE_STATUS.OPEN).query(`
      UPDATE LICH_KHOI_HANH
      SET so_cho_con_lai = so_cho_con_lai + @soKhach,
          trang_thai = CASE WHEN trang_thai = @full THEN @open ELSE trang_thai END
      WHERE ma_lich_khoi_hanh = @id`);
};

// Ngày giờ trả về dạng chuỗi giờ máy chủ (CONVERT kiểu 126) để giao diện không bị lệch múi giờ
const BOOKING_SELECT = `
  SELECT d.ma_don, CONVERT(CHAR(19), d.ngay_dat, 126) AS ngay_dat, d.so_luong_khach, d.don_gia, d.tong_tien,
         d.trang_thai_don, d.ma_lich_khoi_hanh, CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh,
         t.ma_tour, t.ten_tour, t.so_ngay, t.so_dem,
         (SELECT TOP 1 a.duong_dan_anh FROM ANH_TOUR a
          WHERE a.ma_tour = t.ma_tour
          ORDER BY a.la_anh_dai_dien DESC, a.thu_tu_hien_thi, a.ma_anh) AS anh_dai_dien,
         d.trang_thai_thanh_toan`;

const BOOKING_FROM = `
  FROM DON_DAT_TOUR d
  JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
  JOIN TOUR t ON t.ma_tour = l.ma_tour`;

// status = null thì lấy mọi trạng thái
const CUSTOMER_WHERE = 'WHERE d.ma_khach_hang = @khachId AND (@status IS NULL OR d.trang_thai_don = @status)';

const customerRequest = async (customerId, status) =>
  (await createRequest()).input('khachId', sql.Int, customerId).input('status', sql.VarChar(20), status);

export const countBookingsByCustomer = async (customerId, status) => {
  const request = await customerRequest(customerId, status);
  const result = await request.query(`SELECT COUNT(*) AS total FROM DON_DAT_TOUR d ${CUSTOMER_WHERE}`);
  return result.recordset[0].total;
};

// Số đơn của từng trạng thái (cho các tab lọc), trạng thái chưa có đơn thì không có dòng
export const countBookingsByStatus = async (customerId) => {
  const request = await createRequest();
  const result = await request.input('khachId', sql.Int, customerId).query(`
    SELECT trang_thai_don, COUNT(*) AS total FROM DON_DAT_TOUR
    WHERE ma_khach_hang = @khachId GROUP BY trang_thai_don`);
  return result.recordset;
};

// Chuyến đi gần nhất chưa tới ngày (kể cả hôm nay) của các đơn còn hiệu lực; không có thì trả undefined
export const findNextBookingByCustomer = async (customerId) => {
  const request = await createRequest();
  const result = await request
    .input('khachId', sql.Int, customerId)
    .input('pending', sql.VarChar(20), BOOKING_STATUS.PENDING)
    .input('confirmed', sql.VarChar(20), BOOKING_STATUS.CONFIRMED).query(`
      ${BOOKING_SELECT}
      ${BOOKING_FROM}
      WHERE d.ma_khach_hang = @khachId AND d.trang_thai_don IN (@pending, @confirmed)
        AND l.ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
      ORDER BY l.ngay_khoi_hanh, d.ma_don
      OFFSET 0 ROWS FETCH NEXT 1 ROWS ONLY`);
  return result.recordset[0];
};

export const findBookingsByCustomer = async (customerId, status, { offset, limit }) => {
  const request = await customerRequest(customerId, status);
  const result = await request
    .input('offset', sql.Int, offset)
    .input('limit', sql.Int, limit).query(`
      ${BOOKING_SELECT}, dg.ma_danh_gia, dg.so_sao AS so_sao_danh_gia
      ${BOOKING_FROM}
      LEFT JOIN DANH_GIA dg ON dg.ma_don = d.ma_don
      ${CUSTOMER_WHERE}
      ORDER BY d.ngay_dat DESC, d.ma_don DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
};

// Phần chi tiết dùng chung cho khách xem đơn của mình và nhân viên xem đơn
const DETAIL_SELECT = `
  ${BOOKING_SELECT},
         d.phuong_thuc_thanh_toan, d.ho_ten_lien_he, d.so_dien_thoai_lien_he, d.ghi_chu,
         CONVERT(CHAR(19), d.ngay_huy, 126) AS ngay_huy, d.nguoi_huy, d.ly_do_huy,
         CONVERT(CHAR(19), d.ngay_xac_nhan, 126) AS ngay_xac_nhan,
         dkh.ten_diem_khoi_hanh, dd.ten_diem_den, pt.ten_phuong_tien`;

const DETAIL_FROM = `
  ${BOOKING_FROM}
  JOIN DIEM_KHOI_HANH dkh ON dkh.ma_diem_khoi_hanh = t.ma_diem_khoi_hanh
  JOIN DIEM_DEN dd        ON dd.ma_diem_den = t.ma_diem_den
  JOIN PHUONG_TIEN pt     ON pt.ma_phuong_tien = t.ma_phuong_tien`;

// Lọc luôn theo khách nên đơn của người khác trả về null giống đơn không tồn tại.
// trang_thai_lich để giao diện không mời khách chuyển khoản khi lịch đã bị hủy mà đơn chưa kịp hủy
export const findCustomerBookingById = async (id, customerId) => {
  const request = await createRequest();
  const result = await request.input('id', sql.Int, id).input('khachId', sql.Int, customerId).query(`
    ${DETAIL_SELECT}, l.trang_thai AS trang_thai_lich
    ${DETAIL_FROM}
    WHERE d.ma_don = @id AND d.ma_khach_hang = @khachId`);
  return result.recordset[0] ?? null;
};

export const findPaymentsByBooking = async (bookingId) => {
  const request = await createRequest();
  const result = await request.input('maDon', sql.Int, bookingId).query(`
    SELECT ma_thanh_toan, phuong_thuc, so_tien, CONVERT(CHAR(19), ngay_ghi_nhan, 126) AS ngay_ghi_nhan, ma_giao_dich
    FROM THANH_TOAN WHERE ma_don = @maDon
    ORDER BY ngay_ghi_nhan, ma_thanh_toan`);
  return result.recordset;
};

/* ---------- Nhân viên, quản trị xử lý đơn ---------- */

const PAID_TOTAL = '(SELECT ISNULL(SUM(tt.so_tien), 0) FROM THANH_TOAN tt WHERE tt.ma_don = d.ma_don)';

const MANAGE_SELECT = `
  ${BOOKING_SELECT},
         d.ho_ten_lien_he, d.so_dien_thoai_lien_he, d.phuong_thuc_thanh_toan,
         kh.ho_ten AS ten_khach_hang, ${PAID_TOTAL} AS tong_da_thu`;

export const MANAGE_SORTS = ['newest', 'departure'];
const MANAGE_ORDER = {
  newest: 'd.ngay_dat DESC, d.ma_don DESC',
  departure: 'l.ngay_khoi_hanh, d.ma_don',
};

// keyword là mẫu LIKE đã thoát ký tự; so khớp tên không phân biệt hoa thường và dấu như tìm tour.
// bookingCode có khi từ khóa là mã đơn: "12" tìm thêm đơn số 12, "DH261128-0012" chỉ khớp đúng đơn 12 đặt ngày đó
const buildManageConditions = (
  request,
  { keyword, bookingCode, status, paymentStatus, departureFrom, departureTo, bookedFrom, bookedTo },
) => {
  const conditions = [];
  if (bookingCode?.bookedOn) {
    request.input('code', sql.Int, bookingCode.id).input('bookedOn', sql.Date, bookingCode.bookedOn);
    conditions.push('d.ma_don = @code AND CAST(d.ngay_dat AS DATE) = @bookedOn');
  } else if (keyword) {
    request.input('keyword', sql.NVarChar(210), keyword);
    const matches = [
      "kh.ho_ten COLLATE Latin1_General_CI_AI LIKE @keyword ESCAPE '\\'",
      "d.ho_ten_lien_he COLLATE Latin1_General_CI_AI LIKE @keyword ESCAPE '\\'",
      "d.so_dien_thoai_lien_he LIKE @keyword ESCAPE '\\'",
      "kh.email LIKE @keyword ESCAPE '\\'",
    ];
    if (bookingCode) {
      request.input('code', sql.Int, bookingCode.id);
      matches.push('d.ma_don = @code');
    }
    conditions.push(`(${matches.join(' OR ')})`);
  }
  if (status) {
    request.input('status', sql.VarChar(20), status);
    conditions.push('d.trang_thai_don = @status');
  }
  if (paymentStatus === NOT_FULLY_PAID_FILTER) {
    request.input('paid', sql.VarChar(20), PAYMENT_STATUS.PAID);
    conditions.push('d.trang_thai_thanh_toan <> @paid');
  } else if (paymentStatus) {
    request.input('paymentStatus', sql.VarChar(20), paymentStatus);
    conditions.push('d.trang_thai_thanh_toan = @paymentStatus');
  }
  if (departureFrom) {
    request.input('departureFrom', sql.Date, departureFrom);
    conditions.push('l.ngay_khoi_hanh >= @departureFrom');
  }
  if (departureTo) {
    request.input('departureTo', sql.Date, departureTo);
    conditions.push('l.ngay_khoi_hanh <= @departureTo');
  }
  // ngay_dat có cả giờ nên so theo phần ngày, để "đến 01/12" vẫn gồm đơn đặt lúc 20:00 ngày 01/12
  if (bookedFrom) {
    request.input('bookedFrom', sql.Date, bookedFrom);
    conditions.push('CAST(d.ngay_dat AS DATE) >= @bookedFrom');
  }
  if (bookedTo) {
    request.input('bookedTo', sql.Date, bookedTo);
    conditions.push('CAST(d.ngay_dat AS DATE) <= @bookedTo');
  }
  return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
};

const MANAGE_FROM = `
  ${BOOKING_FROM}
  JOIN NGUOI_DUNG kh ON kh.ma_nguoi_dung = d.ma_khach_hang`;

export const countManageBookings = async (filters) => {
  const request = await createRequest();
  const where = buildManageConditions(request, filters);
  const result = await request.query(`SELECT COUNT(*) AS total ${MANAGE_FROM} ${where}`);
  return result.recordset[0].total;
};

export const findManageBookings = async (filters, { offset, limit }) => {
  const request = await createRequest();
  const where = buildManageConditions(request, filters);
  const result = await request
    .input('offset', sql.Int, offset)
    .input('limit', sql.Int, limit).query(`
      ${MANAGE_SELECT}
      ${MANAGE_FROM}
      ${where}
      ORDER BY ${MANAGE_ORDER[filters.sort]}
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
};

// Số đơn từng trạng thái trên toàn hệ thống (cho các tab lọc của trang xử lý đơn)
export const countAllBookingsByStatus = async () => {
  const request = await createRequest();
  const result = await request.query('SELECT trang_thai_don, COUNT(*) AS total FROM DON_DAT_TOUR GROUP BY trang_thai_don');
  return result.recordset;
};

export const findManageBookingById = async (id) => {
  const request = await createRequest();
  const result = await request.input('id', sql.Int, id).query(`
    ${DETAIL_SELECT},
           d.ma_khach_hang, kh.ho_ten AS ten_khach_hang, kh.email AS email_khach_hang,
           kh.so_dien_thoai AS so_dien_thoai_khach_hang,
           d.ma_nhan_vien, nv.ho_ten AS ten_nhan_vien,
           l.tong_so_cho, l.so_cho_con_lai, l.trang_thai AS trang_thai_lich, ${PAID_TOTAL} AS tong_da_thu
    ${DETAIL_FROM}
    JOIN NGUOI_DUNG kh ON kh.ma_nguoi_dung = d.ma_khach_hang
    LEFT JOIN NGUOI_DUNG nv ON nv.ma_nguoi_dung = d.ma_nhan_vien
    WHERE d.ma_don = @id`);
  return result.recordset[0] ?? null;
};

export const markBookingConfirmed = async (id, staffId, transaction) => {
  const request = await createRequest(transaction);
  await request
    .input('id', sql.Int, id)
    .input('staffId', sql.Int, staffId)
    .input('confirmed', sql.VarChar(20), BOOKING_STATUS.CONFIRMED)
    .query(`UPDATE DON_DAT_TOUR SET trang_thai_don = @confirmed, ma_nhan_vien = @staffId, ngay_xac_nhan = SYSDATETIME()
            WHERE ma_don = @id`);
};

export const markBookingCompleted = async (id, transaction) => {
  const request = await createRequest(transaction);
  await request
    .input('id', sql.Int, id)
    .input('completed', sql.VarChar(20), BOOKING_STATUS.COMPLETED)
    .query('UPDATE DON_DAT_TOUR SET trang_thai_don = @completed WHERE ma_don = @id');
};

// Đơn chưa ai nhận (nhân viên hủy đơn còn chờ xác nhận) thì ghi người hủy là người xử lý; đã có thì giữ nguyên
export const assignStaffIfEmpty = async (id, staffId, transaction) => {
  const request = await createRequest(transaction);
  await request
    .input('id', sql.Int, id)
    .input('staffId', sql.Int, staffId)
    .query('UPDATE DON_DAT_TOUR SET ma_nhan_vien = ISNULL(ma_nhan_vien, @staffId) WHERE ma_don = @id');
};

export const sumPaymentsByBooking = async (bookingId, transaction) => {
  const request = await createRequest(transaction);
  const result = await request
    .input('maDon', sql.Int, bookingId)
    .query('SELECT ISNULL(SUM(so_tien), 0) AS tong FROM THANH_TOAN WHERE ma_don = @maDon');
  return result.recordset[0].tong;
};

// maGiaoDich chỉ có ở phiếu thu VNPay; nhân viên ghi tay thì để null
export const insertPayment = async (bookingId, { phuongThuc, soTien, maGiaoDich = null }, transaction) => {
  const request = await createRequest(transaction);
  await request
    .input('maDon', sql.Int, bookingId)
    .input('phuongThuc', sql.NVarChar(50), phuongThuc)
    .input('soTien', sql.Decimal(12, 0), soTien)
    .input('maGiaoDich', sql.VarChar(50), maGiaoDich)
    .query(`INSERT INTO THANH_TOAN (phuong_thuc, so_tien, ma_giao_dich, ma_don)
            VALUES (@phuongThuc, @soTien, @maGiaoDich, @maDon)`);
};

export const findPaymentByTransaction = async (maGiaoDich, transaction) => {
  const request = await createRequest(transaction);
  const result = await request
    .input('maGiaoDich', sql.VarChar(50), maGiaoDich)
    .query('SELECT ma_thanh_toan, ma_don, so_tien FROM THANH_TOAN WHERE ma_giao_dich = @maGiaoDich');
  return result.recordset[0] ?? null;
};

export const setPaymentStatus = async (id, paymentStatus, transaction) => {
  const request = await createRequest(transaction);
  await request
    .input('id', sql.Int, id)
    .input('paymentStatus', sql.VarChar(20), paymentStatus)
    .query('UPDATE DON_DAT_TOUR SET trang_thai_thanh_toan = @paymentStatus WHERE ma_don = @id');
};

/* ---------- Tác vụ xử lý đơn tự động (Bước 46) ---------- */

// Đơn đã xác nhận còn nợ của chuyến chưa đi. Lịch đã hủy thì bỏ qua: đơn đã xác nhận ở đó để nhân viên xử lý hoàn tiền
export const findUnpaidConfirmedBookings = async (today) => {
  const request = await createRequest();
  const result = await request
    .input('today', sql.Date, today)
    .input('confirmed', sql.VarChar(20), BOOKING_STATUS.CONFIRMED)
    .input('paid', sql.VarChar(20), PAYMENT_STATUS.PAID)
    .input('departureCancelled', sql.VarChar(20), DEPARTURE_STATUS.CANCELLED).query(`
      SELECT d.ma_don, d.ma_khach_hang, d.tong_tien, CONVERT(CHAR(10), d.ngay_dat, 23) AS ngay_dat, t.ten_tour,
             CONVERT(CHAR(10), d.ngay_xac_nhan, 23) AS ngay_xac_nhan, CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh,
             CAST(CASE WHEN d.ngay_nhac_coc IS NULL THEN 0 ELSE 1 END AS BIT) AS da_nhac_coc,
             CAST(CASE WHEN d.ngay_nhac_tra_du IS NULL THEN 0 ELSE 1 END AS BIT) AS da_nhac_tra_du,
             ${PAID_TOTAL} AS tong_da_thu
      FROM DON_DAT_TOUR d
      JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
      JOIN TOUR t ON t.ma_tour = l.ma_tour
      WHERE d.trang_thai_don = @confirmed AND d.trang_thai_thanh_toan <> @paid
        AND l.ngay_khoi_hanh > @today AND l.trang_thai <> @departureCancelled
      ORDER BY l.ngay_khoi_hanh, d.ma_don`);
  return result.recordset;
};

// Thông tin để viết email cho khách: gửi tới email tài khoản đặt đơn
export const findBookingForMail = async (id) => {
  const request = await createRequest();
  const result = await request.input('id', sql.Int, id).query(`
    SELECT d.ma_don, CONVERT(CHAR(10), d.ngay_dat, 23) AS ngay_dat, d.so_luong_khach, d.tong_tien,
           CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh, t.ten_tour, t.ma_tour,
           kh.ho_ten, kh.email, ${PAID_TOTAL} AS tong_da_thu
    FROM DON_DAT_TOUR d
    JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
    JOIN TOUR t ON t.ma_tour = l.ma_tour
    JOIN NGUOI_DUNG kh ON kh.ma_nguoi_dung = d.ma_khach_hang
    WHERE d.ma_don = @id`);
  return result.recordset[0] ?? null;
};

const REMINDER_COLUMNS = { dat_coc: 'ngay_nhac_coc', tra_du: 'ngay_nhac_tra_du' };

// Đánh dấu đã nhắc trước khi gửi: chỉ lần chạy đổi được NULL thành giờ hiện tại mới gửi, hai lần chạy trùng nhau không gửi hai thư
export const claimPaymentReminder = async (id, kind) => {
  const column = REMINDER_COLUMNS[kind];
  const request = await createRequest();
  const result = await request
    .input('id', sql.Int, id)
    .query(`UPDATE DON_DAT_TOUR SET ${column} = SYSDATETIME() WHERE ma_don = @id AND ${column} IS NULL`);
  return result.rowsAffected[0] === 1;
};

// Gửi thư lỗi thì bỏ đánh dấu để lần chạy sau gửi lại
export const releasePaymentReminder = async (id, kind) => {
  const column = REMINDER_COLUMNS[kind];
  const request = await createRequest();
  await request.input('id', sql.Int, id).query(`UPDATE DON_DAT_TOUR SET ${column} = NULL WHERE ma_don = @id`);
};

// Đơn chờ xác nhận của một lịch, khóa dòng để khách không tự hủy (hoặc nhân viên xác nhận) cùng lúc lịch bị hủy
export const findPendingBookingsForUpdate = async (departureId, transaction) => {
  const request = await createRequest(transaction);
  const result = await request
    .input('departureId', sql.Int, departureId)
    .input('pending', sql.VarChar(20), BOOKING_STATUS.PENDING).query(`
      SELECT d.ma_don, d.ma_lich_khoi_hanh, d.so_luong_khach, d.ma_khach_hang, CONVERT(CHAR(10), d.ngay_dat, 23) AS ngay_dat,
             CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh, t.ten_tour
      FROM DON_DAT_TOUR d WITH (UPDLOCK, ROWLOCK)
      JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
      JOIN TOUR t ON t.ma_tour = l.ma_tour
      WHERE d.ma_lich_khoi_hanh = @departureId AND d.trang_thai_don = @pending`);
  return result.recordset;
};

// Đơn đã xác nhận của lịch vừa bị hủy: hệ thống không tự hủy, chỉ nhắc nhân viên liên hệ khách (Bước 47)
export const findConfirmedBookingsByDeparture = async (departureId, transaction) => {
  const request = await createRequest(transaction);
  const result = await request
    .input('departureId', sql.Int, departureId)
    .input('confirmed', sql.VarChar(20), BOOKING_STATUS.CONFIRMED).query(`
      SELECT d.ma_don, CONVERT(CHAR(10), d.ngay_dat, 23) AS ngay_dat, d.ho_ten_lien_he, d.so_dien_thoai_lien_he,
             CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh, t.ten_tour, ${PAID_TOTAL} AS tong_da_thu
      FROM DON_DAT_TOUR d
      JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
      JOIN TOUR t ON t.ma_tour = l.ma_tour
      WHERE d.ma_lich_khoi_hanh = @departureId AND d.trang_thai_don = @confirmed`);
  return result.recordset;
};
