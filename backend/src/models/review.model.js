import { sql, getPool } from '../config/db.js';

// Bảng DANH_GIA. Đánh giá gắn với đơn; tour của đánh giá suy ra qua DON_DAT_TOUR → LICH_KHOI_HANH → TOUR

const createRequest = async () => new sql.Request(await getPool());

const REVIEW_FROM = `
  FROM DANH_GIA dg
  JOIN DON_DAT_TOUR d    ON d.ma_don = dg.ma_don
  JOIN LICH_KHOI_HANH l  ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
  JOIN TOUR t            ON t.ma_tour = l.ma_tour
  JOIN NGUOI_DUNG kh     ON kh.ma_nguoi_dung = d.ma_khach_hang`;

const REVIEW_COLUMNS = `
  dg.ma_danh_gia, dg.so_sao, dg.noi_dung, CONVERT(CHAR(19), dg.ngay_danh_gia, 126) AS ngay_danh_gia,
  dg.trang_thai_hien_thi, dg.ma_don`;

// Điểm trung bình làm tròn 1 chữ số (4.6); tour chưa có đánh giá hiện thì điểm là NULL, số lượt là 0.
// Dùng trong OUTER APPLY theo từng tour (bí danh t) ở tour.model.js
export const TOUR_RATING_APPLY = `
  OUTER APPLY (
    SELECT CAST(ROUND(AVG(CAST(dg.so_sao AS DECIMAL(4, 2))), 1) AS DECIMAL(2, 1)) AS diem_trung_binh,
           COUNT(*) AS so_luot_danh_gia
    FROM DANH_GIA dg
    JOIN DON_DAT_TOUR d   ON d.ma_don = dg.ma_don
    JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
    WHERE l.ma_tour = t.ma_tour AND dg.trang_thai_hien_thi = 1
  ) rv`;

/* ---------- Công khai ---------- */

export const findTourRating = async (tourId) => {
  const request = await createRequest();
  const result = await request
    .input('tourId', sql.Int, tourId)
    .query(`SELECT rv.diem_trung_binh, rv.so_luot_danh_gia FROM TOUR t ${TOUR_RATING_APPLY} WHERE t.ma_tour = @tourId`);
  return result.recordset[0] ?? { diem_trung_binh: null, so_luot_danh_gia: 0 };
};

// Số lượt theo từng mức sao của đánh giá đang hiện; mức không có lượt nào thì không có dòng
export const countVisibleReviewsByStar = async (tourId) => {
  const request = await createRequest();
  const result = await request.input('tourId', sql.Int, tourId).query(`
    SELECT dg.so_sao, COUNT(*) AS total
    FROM DANH_GIA dg
    JOIN DON_DAT_TOUR d   ON d.ma_don = dg.ma_don
    JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
    WHERE l.ma_tour = @tourId AND dg.trang_thai_hien_thi = 1
    GROUP BY dg.so_sao`);
  return result.recordset;
};

// Tên khách trả nguyên cho service che bớt; mới nhất trước
export const findVisibleReviewsByTour = async (tourId, { offset, limit }) => {
  const request = await createRequest();
  const result = await request
    .input('tourId', sql.Int, tourId)
    .input('offset', sql.Int, offset)
    .input('limit', sql.Int, limit).query(`
      SELECT dg.ma_danh_gia, dg.so_sao, dg.noi_dung, CONVERT(CHAR(19), dg.ngay_danh_gia, 126) AS ngay_danh_gia,
             CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh, d.so_luong_khach, kh.ho_ten
      ${REVIEW_FROM}
      WHERE l.ma_tour = @tourId AND dg.trang_thai_hien_thi = 1
      ORDER BY dg.ngay_danh_gia DESC, dg.ma_danh_gia DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
};

/* ---------- Khách hàng ---------- */

// Đơn kèm đánh giá (nếu có) để kiểm tra quyền và trạng thái trước khi gửi đánh giá
export const findBookingForReview = async (bookingId) => {
  const request = await createRequest();
  const result = await request.input('id', sql.Int, bookingId).query(`
    SELECT d.ma_don, d.ma_khach_hang, d.trang_thai_don, dg.ma_danh_gia
    FROM DON_DAT_TOUR d
    LEFT JOIN DANH_GIA dg ON dg.ma_don = d.ma_don
    WHERE d.ma_don = @id`);
  return result.recordset[0] ?? null;
};

export const findReviewById = async (id) => {
  const request = await createRequest();
  const result = await request.input('id', sql.Int, id).query(`
    SELECT ${REVIEW_COLUMNS}, d.ma_khach_hang, t.ma_tour, t.ten_tour
    ${REVIEW_FROM}
    WHERE dg.ma_danh_gia = @id`);
  return result.recordset[0] ?? null;
};

export const findReviewByBooking = async (bookingId) => {
  const request = await createRequest();
  const result = await request
    .input('maDon', sql.Int, bookingId)
    .query(`SELECT ${REVIEW_COLUMNS} FROM DANH_GIA dg WHERE dg.ma_don = @maDon`);
  return result.recordset[0] ?? null;
};

export const insertReview = async (bookingId, { soSao, noiDung }) => {
  const request = await createRequest();
  const result = await request
    .input('maDon', sql.Int, bookingId)
    .input('soSao', sql.TinyInt, soSao)
    .input('noiDung', sql.NVarChar(1000), noiDung).query(`
      INSERT INTO DANH_GIA (ma_don, so_sao, noi_dung)
      OUTPUT inserted.ma_danh_gia
      VALUES (@maDon, @soSao, @noiDung)`);
  return result.recordset[0].ma_danh_gia;
};

// Sửa nội dung thì cập nhật lại ngày đánh giá; trạng thái ẩn/hiện do quản trị đặt giữ nguyên
export const updateReview = async (id, { soSao, noiDung }) => {
  const request = await createRequest();
  await request
    .input('id', sql.Int, id)
    .input('soSao', sql.TinyInt, soSao)
    .input('noiDung', sql.NVarChar(1000), noiDung)
    .query(`UPDATE DANH_GIA SET so_sao = @soSao, noi_dung = @noiDung, ngay_danh_gia = SYSDATETIME()
            WHERE ma_danh_gia = @id`);
};

export const deleteReview = async (id) => {
  const request = await createRequest();
  await request.input('id', sql.Int, id).query('DELETE FROM DANH_GIA WHERE ma_danh_gia = @id');
};

/* ---------- Quản trị ---------- */

const buildAdminConditions = (request, { tourId, rating, visible }) => {
  const conditions = [];
  if (tourId) {
    request.input('tourId', sql.Int, tourId);
    conditions.push('t.ma_tour = @tourId');
  }
  if (rating) {
    request.input('rating', sql.TinyInt, rating);
    conditions.push('dg.so_sao = @rating');
  }
  if (visible !== null) {
    request.input('visible', sql.Bit, visible);
    conditions.push('dg.trang_thai_hien_thi = @visible');
  }
  return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
};

export const countAdminReviews = async (filters) => {
  const request = await createRequest();
  const where = buildAdminConditions(request, filters);
  const result = await request.query(`SELECT COUNT(*) AS total ${REVIEW_FROM} ${where}`);
  return result.recordset[0].total;
};

export const findAdminReviews = async (filters, { offset, limit }) => {
  const request = await createRequest();
  const where = buildAdminConditions(request, filters);
  const result = await request.input('offset', sql.Int, offset).input('limit', sql.Int, limit).query(`
    SELECT ${REVIEW_COLUMNS}, CONVERT(CHAR(19), d.ngay_dat, 126) AS ngay_dat,
           t.ma_tour, t.ten_tour, CONVERT(CHAR(10), l.ngay_khoi_hanh, 23) AS ngay_khoi_hanh,
           kh.ma_nguoi_dung AS ma_khach_hang, kh.ho_ten, kh.email
    ${REVIEW_FROM}
    ${where}
    ORDER BY dg.ngay_danh_gia DESC, dg.ma_danh_gia DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
};

export const setReviewVisibility = async (id, visible) => {
  const request = await createRequest();
  await request
    .input('id', sql.Int, id)
    .input('visible', sql.Bit, visible)
    .query('UPDATE DANH_GIA SET trang_thai_hien_thi = @visible WHERE ma_danh_gia = @id');
};
