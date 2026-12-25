import { sql, getPool } from '../config/db.js';
import { ROLES, ACCOUNT_STATUS } from '../utils/constants.js';

const createRequest = async (transaction) => new sql.Request(transaction ?? (await getPool()));

const withNotification = (request, { loai, tieuDe, noiDung, maDon = null }) =>
  request
    .input('loai', sql.VarChar(30), loai)
    .input('tieuDe', sql.NVarChar(150), tieuDe)
    .input('noiDung', sql.NVarChar(500), noiDung)
    .input('maDon', sql.Int, maDon);

export const insertNotification = async (userId, notification, transaction) => {
  const request = withNotification(await createRequest(transaction), notification);
  await request.input('userId', sql.Int, userId).query(`
    INSERT INTO THONG_BAO (loai, tieu_de, noi_dung, ma_nguoi_dung, ma_don)
    VALUES (@loai, @tieuDe, @noiDung, @userId, @maDon)`);
};

// Loại chỉ có một lần cho mỗi đơn (nhắc hạn, mời đánh giá): tác vụ chạy lại hay gửi email lỗi rồi thử lại cũng không tạo trùng
export const insertNotificationOnce = async (userId, notification, transaction) => {
  const request = withNotification(await createRequest(transaction), notification);
  const result = await request.input('userId', sql.Int, userId).query(`
    INSERT INTO THONG_BAO (loai, tieu_de, noi_dung, ma_nguoi_dung, ma_don)
    SELECT @loai, @tieuDe, @noiDung, @userId, @maDon
    WHERE NOT EXISTS (SELECT 1 FROM THONG_BAO WHERE ma_nguoi_dung = @userId AND ma_don = @maDon AND loai = @loai)`);
  return result.rowsAffected[0] === 1;
};

// Mỗi nhân viên, quản trị đang hoạt động nhận một dòng riêng để tự đánh dấu đã đọc
export const insertStaffNotification = async (notification, transaction) => {
  const request = withNotification(await createRequest(transaction), notification);
  await request
    .input('staff', sql.VarChar(20), ROLES.STAFF)
    .input('admin', sql.VarChar(20), ROLES.ADMIN)
    .input('active', sql.VarChar(20), ACCOUNT_STATUS.ACTIVE).query(`
      INSERT INTO THONG_BAO (loai, tieu_de, noi_dung, ma_nguoi_dung, ma_don)
      SELECT @loai, @tieuDe, @noiDung, nd.ma_nguoi_dung, @maDon
      FROM NGUOI_DUNG nd
      JOIN VAI_TRO vt ON vt.ma_vai_tro = nd.ma_vai_tro
      WHERE vt.ten_vai_tro IN (@staff, @admin) AND nd.trang_thai_tai_khoan = @active`);
};

export const findNotifications = async (userId, { offset, limit }) => {
  const request = await createRequest();
  const result = await request
    .input('userId', sql.Int, userId)
    .input('offset', sql.Int, offset)
    .input('limit', sql.Int, limit).query(`
      SELECT tb.ma_thong_bao, tb.loai, tb.tieu_de, tb.noi_dung, tb.ma_don, tb.da_doc,
             CONVERT(CHAR(19), tb.ngay_tao, 126) AS ngay_tao,
             CONVERT(CHAR(10), d.ngay_dat, 23) AS ngay_dat, t.ten_tour
      FROM THONG_BAO tb
      LEFT JOIN DON_DAT_TOUR d ON d.ma_don = tb.ma_don
      LEFT JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
      LEFT JOIN TOUR t ON t.ma_tour = l.ma_tour
      WHERE tb.ma_nguoi_dung = @userId
      ORDER BY tb.ngay_tao DESC, tb.ma_thong_bao DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
};

export const countNotifications = async (userId) => {
  const request = await createRequest();
  const result = await request.input('userId', sql.Int, userId).query(`
    SELECT COUNT(*) AS tong, ISNULL(SUM(CASE WHEN da_doc = 0 THEN 1 ELSE 0 END), 0) AS chua_doc
    FROM THONG_BAO WHERE ma_nguoi_dung = @userId`);
  return result.recordset[0];
};

export const markNotificationRead = async (userId, id) => {
  const request = await createRequest();
  const result = await request
    .input('userId', sql.Int, userId)
    .input('id', sql.Int, id)
    .query('UPDATE THONG_BAO SET da_doc = 1 WHERE ma_thong_bao = @id AND ma_nguoi_dung = @userId');
  return result.rowsAffected[0] === 1;
};

export const markAllNotificationsRead = async (userId) => {
  const request = await createRequest();
  const result = await request
    .input('userId', sql.Int, userId)
    .query('UPDATE THONG_BAO SET da_doc = 1 WHERE ma_nguoi_dung = @userId AND da_doc = 0');
  return result.rowsAffected[0];
};

// Đánh dấu đã đọc theo đơn cho mọi người nhận: việc thông báo nhắc đã được xử lý xong
export const markBookingNotificationsRead = async (bookingId, types, transaction) => {
  const request = (await createRequest(transaction)).input('maDon', sql.Int, bookingId);
  types.forEach((loai, index) => request.input(`loai${index}`, sql.VarChar(30), loai));
  const list = types.map((_, index) => `@loai${index}`).join(', ');
  await request.query(`UPDATE THONG_BAO SET da_doc = 1 WHERE ma_don = @maDon AND loai IN (${list}) AND da_doc = 0`);
};
