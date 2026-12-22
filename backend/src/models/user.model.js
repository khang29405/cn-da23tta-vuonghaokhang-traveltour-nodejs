import { sql, getPool } from '../config/db.js';

// Các cột trả về cho client: KHÔNG có mat_khau
const PUBLIC_COLUMNS = `
  nd.ma_nguoi_dung, nd.ho_ten, nd.email, nd.so_dien_thoai, nd.dia_chi,
  nd.trang_thai_tai_khoan, nd.ngay_tao, vt.ten_vai_tro AS vai_tro`;

// Dùng khi đăng nhập nên lấy thêm mat_khau (mã băm) để so sánh; service phải bỏ trường này trước khi trả về
export const findUserByEmail = async (email) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('email', sql.VarChar(100), email)
    .query(`
      SELECT ${PUBLIC_COLUMNS}, nd.mat_khau
      FROM NGUOI_DUNG nd
      JOIN VAI_TRO vt ON vt.ma_vai_tro = nd.ma_vai_tro
      WHERE nd.email = @email`);
  return result.recordset[0] ?? null;
};

export const findUserById = async (userId) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .query(`
      SELECT ${PUBLIC_COLUMNS}
      FROM NGUOI_DUNG nd
      JOIN VAI_TRO vt ON vt.ma_vai_tro = nd.ma_vai_tro
      WHERE nd.ma_nguoi_dung = @maNguoiDung`);
  return result.recordset[0] ?? null;
};

// Thêm người dùng, tra mã vai trò theo tên; trả về mã người dùng vừa tạo
export const createUser = async ({ hoTen, email, matKhauBam, soDienThoai, diaChi, vaiTro }) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('hoTen', sql.NVarChar(100), hoTen)
    .input('email', sql.VarChar(100), email)
    .input('matKhau', sql.VarChar(255), matKhauBam)
    .input('soDienThoai', sql.VarChar(15), soDienThoai)
    .input('diaChi', sql.NVarChar(255), diaChi)
    .input('vaiTro', sql.VarChar(20), vaiTro)
    .query(`
      INSERT INTO NGUOI_DUNG (ho_ten, email, mat_khau, so_dien_thoai, dia_chi, ma_vai_tro)
      OUTPUT inserted.ma_nguoi_dung
      SELECT @hoTen, @email, @matKhau, @soDienThoai, @diaChi, ma_vai_tro
      FROM VAI_TRO
      WHERE ten_vai_tro = @vaiTro`);
  return result.recordset[0].ma_nguoi_dung;
};

/* ---------- Hồ sơ cá nhân ---------- */

// Chỉ ba cột này được sửa; email và vai trò không có trong câu UPDATE nên client gửi lên cũng không đổi được
export const updateProfile = async (userId, { hoTen, soDienThoai, diaChi }) => {
  const pool = await getPool();
  await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .input('hoTen', sql.NVarChar(100), hoTen)
    .input('soDienThoai', sql.VarChar(15), soDienThoai)
    .input('diaChi', sql.NVarChar(255), diaChi)
    .query(`
      UPDATE NGUOI_DUNG
      SET ho_ten = @hoTen, so_dien_thoai = @soDienThoai, dia_chi = @diaChi
      WHERE ma_nguoi_dung = @maNguoiDung`);
};

export const findPasswordHashById = async (userId) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .query('SELECT mat_khau FROM NGUOI_DUNG WHERE ma_nguoi_dung = @maNguoiDung');
  return result.recordset[0]?.mat_khau ?? null;
};

export const updatePassword = async (userId, matKhauBam) => {
  const pool = await getPool();
  await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .input('matKhau', sql.VarChar(255), matKhauBam)
    .query('UPDATE NGUOI_DUNG SET mat_khau = @matKhau WHERE ma_nguoi_dung = @maNguoiDung');
};

/* ---------- Quên mật khẩu ---------- */

// Ghi đè mã cũ nên mỗi tài khoản chỉ có một link còn dùng được. Hạn tính bằng giờ của SQL Server,
// cùng đồng hồ với lúc kiểm tra, không lệch múi giờ với Node
export const savePasswordResetToken = async (userId, tokenHash, minutes) => {
  const pool = await getPool();
  await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .input('tokenHash', sql.Char(64), tokenHash)
    .input('minutes', sql.Int, minutes)
    .query(`
      UPDATE NGUOI_DUNG
      SET ma_dat_lai_mat_khau = @tokenHash, han_dat_lai_mat_khau = DATEADD(MINUTE, @minutes, SYSDATETIME())
      WHERE ma_nguoi_dung = @maNguoiDung`);
};

export const clearPasswordResetToken = async (userId) => {
  const pool = await getPool();
  await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .query(`
      UPDATE NGUOI_DUNG
      SET ma_dat_lai_mat_khau = NULL, han_dat_lai_mat_khau = NULL
      WHERE ma_nguoi_dung = @maNguoiDung`);
};

// Không lưu giờ gửi riêng: giờ gửi = hạn dùng trừ thời hạn của mã. null khi chưa gửi hoặc mã đã dùng
export const findSecondsSinceResetRequest = async (userId, minutes) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .input('minutes', sql.Int, minutes)
    .query(`
      SELECT DATEDIFF(SECOND, DATEADD(MINUTE, -@minutes, han_dat_lai_mat_khau), SYSDATETIME()) AS so_giay
      FROM NGUOI_DUNG
      WHERE ma_nguoi_dung = @maNguoiDung AND han_dat_lai_mat_khau IS NOT NULL`);
  return result.recordset[0]?.so_giay ?? null;
};

// Lấy cả mã đã quá hạn để báo riêng "link đã hết hạn" thay vì gộp chung với link sai
export const findUserByResetToken = async (tokenHash) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('tokenHash', sql.Char(64), tokenHash)
    .query(`
      SELECT ma_nguoi_dung, trang_thai_tai_khoan,
             CAST(CASE WHEN han_dat_lai_mat_khau > SYSDATETIME() THEN 0 ELSE 1 END AS BIT) AS da_het_han
      FROM NGUOI_DUNG
      WHERE ma_dat_lai_mat_khau = @tokenHash`);
  return result.recordset[0] ?? null;
};

// Đổi mật khẩu và xóa mã trong cùng một câu; điều kiện kiểm tra lại mã và hạn nên hai lần gửi cùng lúc
// chỉ một lần đổi được. Trả về false khi mã không còn dùng được
export const resetPasswordByToken = async (tokenHash, matKhauBam) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('tokenHash', sql.Char(64), tokenHash)
    .input('matKhau', sql.VarChar(255), matKhauBam)
    .query(`
      UPDATE NGUOI_DUNG
      SET mat_khau = @matKhau, ma_dat_lai_mat_khau = NULL, han_dat_lai_mat_khau = NULL
      WHERE ma_dat_lai_mat_khau = @tokenHash AND han_dat_lai_mat_khau > SYSDATETIME()`);
  return result.rowsAffected[0] > 0;
};

/* ---------- Quản trị: khách hàng, nhân viên ---------- */

// ngay_tao đổi sang chuỗi giờ Việt Nam như các danh sách quản trị khác, tránh bị hiểu là giờ UTC rồi lệch 7 tiếng
const MANAGED_COLUMNS = `
  nd.ma_nguoi_dung, nd.ho_ten, nd.email, nd.so_dien_thoai, nd.dia_chi, nd.trang_thai_tai_khoan,
  CONVERT(CHAR(19), nd.ngay_tao, 126) AS ngay_tao, vt.ten_vai_tro AS vai_tro`;

// keyword là mẫu LIKE đã thoát ký tự; tên so khớp không phân biệt hoa thường và dấu như tìm đơn
const buildManagedConditions = (request, role, { keyword, status }) => {
  request.input('role', sql.VarChar(20), role);
  const conditions = ['vt.ten_vai_tro = @role'];
  if (keyword) {
    request.input('keyword', sql.NVarChar(210), keyword);
    const matches = [
      "nd.ho_ten COLLATE Latin1_General_CI_AI LIKE @keyword ESCAPE '\\'",
      "nd.email LIKE @keyword ESCAPE '\\'",
      "nd.so_dien_thoai LIKE @keyword ESCAPE '\\'",
    ];
    conditions.push(`(${matches.join(' OR ')})`);
  }
  if (status) {
    request.input('status', sql.VarChar(20), status);
    conditions.push('nd.trang_thai_tai_khoan = @status');
  }
  return `WHERE ${conditions.join(' AND ')}`;
};

const MANAGED_FROM = `
  FROM NGUOI_DUNG nd
  JOIN VAI_TRO vt ON vt.ma_vai_tro = nd.ma_vai_tro`;

export const countUsersByRole = async (role, filters) => {
  const request = (await getPool()).request();
  const where = buildManagedConditions(request, role, filters);
  const result = await request.query(`SELECT COUNT(*) AS total ${MANAGED_FROM} ${where}`);
  return result.recordset[0].total;
};

// openStatuses (chỉ danh sách khách truyền vào): đếm thêm so_don và so_don_dang_mo, tức đơn có trạng thái
// trong danh sách này, để giao diện cảnh báo trước khi khóa khách còn đơn đang giữ chỗ
export const findUsersByRole = async (role, filters, { offset, limit }, openStatuses = null) => {
  const request = (await getPool()).request();
  const where = buildManagedConditions(request, role, filters);
  let bookingColumns = '';
  let bookingApply = '';
  if (openStatuses) {
    openStatuses.forEach((status, i) => request.input(`open${i}`, sql.VarChar(20), status));
    const openList = openStatuses.map((_, i) => `@open${i}`).join(', ');
    bookingColumns = ', dd.so_don, ISNULL(dd.so_don_dang_mo, 0) AS so_don_dang_mo';
    bookingApply = `
    OUTER APPLY (
      SELECT COUNT(*) AS so_don,
             SUM(CASE WHEN d.trang_thai_don IN (${openList}) THEN 1 ELSE 0 END) AS so_don_dang_mo
      FROM DON_DAT_TOUR d
      WHERE d.ma_khach_hang = nd.ma_nguoi_dung) dd`;
  }
  const result = await request.input('offset', sql.Int, offset).input('limit', sql.Int, limit).query(`
    SELECT ${MANAGED_COLUMNS}${bookingColumns}
    ${MANAGED_FROM}${bookingApply}
    ${where}
    ORDER BY nd.ngay_tao DESC, nd.ma_nguoi_dung DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
};

export const findManagedUserById = async (userId) => {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .query(`SELECT ${MANAGED_COLUMNS} ${MANAGED_FROM} WHERE nd.ma_nguoi_dung = @maNguoiDung`);
  return result.recordset[0] ?? null;
};

export const updateAccountStatus = async (userId, status) => {
  const pool = await getPool();
  await pool
    .request()
    .input('maNguoiDung', sql.Int, userId)
    .input('status', sql.VarChar(20), status)
    .query('UPDATE NGUOI_DUNG SET trang_thai_tai_khoan = @status WHERE ma_nguoi_dung = @maNguoiDung');
};
