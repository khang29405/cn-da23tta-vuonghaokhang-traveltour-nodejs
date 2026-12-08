import { sql, getPool } from '../config/db.js';

// Bảng YEU_CAU_TU_VAN (chức năng thêm ngoài kế hoạch): khách gửi ở trang Liên hệ, nhân viên xử lý

const createRequest = async () => new sql.Request(await getPool());

const CONTACT_FROM = `
  FROM YEU_CAU_TU_VAN yc
  LEFT JOIN TOUR t        ON t.ma_tour = yc.ma_tour
  LEFT JOIN NGUOI_DUNG nv ON nv.ma_nguoi_dung = yc.ma_nhan_vien`;

const CONTACT_COLUMNS = `
  yc.ma_yeu_cau, yc.ho_ten, yc.so_dien_thoai, yc.email, yc.noi_dung,
  CONVERT(CHAR(19), yc.ngay_gui, 126) AS ngay_gui, yc.trang_thai, yc.ghi_chu_xu_ly,
  CONVERT(CHAR(19), yc.ngay_cap_nhat, 126) AS ngay_cap_nhat,
  yc.ma_tour, t.ten_tour, yc.ma_khach_hang, yc.ma_nhan_vien, nv.ho_ten AS ten_nhan_vien`;

// keyword là mẫu LIKE đã thoát ký tự; tên, nội dung so khớp không phân biệt hoa thường và dấu như trang xử lý đơn
const buildConditions = (request, { keyword, status }) => {
  const conditions = [];
  if (keyword) {
    request.input('keyword', sql.NVarChar(210), keyword);
    conditions.push(`(
      yc.ho_ten COLLATE Latin1_General_CI_AI LIKE @keyword ESCAPE '\\'
      OR yc.so_dien_thoai LIKE @keyword ESCAPE '\\'
      OR yc.email LIKE @keyword ESCAPE '\\'
      OR yc.noi_dung COLLATE Latin1_General_CI_AI LIKE @keyword ESCAPE '\\'
      OR t.ten_tour COLLATE Latin1_General_CI_AI LIKE @keyword ESCAPE '\\')`);
  }
  if (status) {
    request.input('status', sql.VarChar(20), status);
    conditions.push('yc.trang_thai = @status');
  }
  return conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
};

export const insertContactRequest = async ({ hoTen, soDienThoai, email, noiDung, maTour, maKhachHang }) => {
  const request = await createRequest();
  const result = await request
    .input('hoTen', sql.NVarChar(100), hoTen)
    .input('soDienThoai', sql.VarChar(15), soDienThoai)
    .input('email', sql.VarChar(100), email)
    .input('noiDung', sql.NVarChar(1000), noiDung)
    .input('maTour', sql.Int, maTour)
    .input('maKhachHang', sql.Int, maKhachHang).query(`
      INSERT INTO YEU_CAU_TU_VAN (ho_ten, so_dien_thoai, email, noi_dung, ma_tour, ma_khach_hang)
      OUTPUT inserted.ma_yeu_cau
      VALUES (@hoTen, @soDienThoai, @email, @noiDung, @maTour, @maKhachHang)`);
  return result.recordset[0].ma_yeu_cau;
};

export const findContactRequestById = async (id) => {
  const request = await createRequest();
  const result = await request
    .input('id', sql.Int, id)
    .query(`SELECT ${CONTACT_COLUMNS} ${CONTACT_FROM} WHERE yc.ma_yeu_cau = @id`);
  return result.recordset[0] ?? null;
};

export const countContactRequests = async (filters) => {
  const request = await createRequest();
  const where = buildConditions(request, filters);
  const result = await request.query(`SELECT COUNT(*) AS total ${CONTACT_FROM} ${where}`);
  return result.recordset[0].total;
};

export const findContactRequests = async (filters, { offset, limit }) => {
  const request = await createRequest();
  const where = buildConditions(request, filters);
  const result = await request.input('offset', sql.Int, offset).input('limit', sql.Int, limit).query(`
    SELECT ${CONTACT_COLUMNS}
    ${CONTACT_FROM}
    ${where}
    ORDER BY yc.ngay_gui DESC, yc.ma_yeu_cau DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);
  return result.recordset;
};

export const countAllContactRequestsByStatus = async () => {
  const request = await createRequest();
  const result = await request.query('SELECT trang_thai, COUNT(*) AS total FROM YEU_CAU_TU_VAN GROUP BY trang_thai');
  return result.recordset;
};

export const updateContactRequest = async (id, { status, note, staffId }) => {
  const request = await createRequest();
  await request
    .input('id', sql.Int, id)
    .input('status', sql.VarChar(20), status)
    .input('note', sql.NVarChar(500), note)
    .input('staffId', sql.Int, staffId).query(`
      UPDATE YEU_CAU_TU_VAN
      SET trang_thai = @status, ghi_chu_xu_ly = @note, ma_nhan_vien = @staffId, ngay_cap_nhat = SYSDATETIME()
      WHERE ma_yeu_cau = @id`);
};
