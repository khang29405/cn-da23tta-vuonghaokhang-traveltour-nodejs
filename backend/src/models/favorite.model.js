import { sql, getPool } from '../config/db.js';

// Bảng YEU_THICH. Danh sách thẻ tour yêu thích nằm ở tour.model.js (findFavoriteTourCards) vì dùng chung cột thẻ tour

const createRequest = async () => new sql.Request(await getPool());

// Lấy hết mã tour yêu thích của một người (số lượng nhỏ) để đánh dấu da_yeu_thich trên các thẻ tour
export const findFavoriteTourIds = async (userId) => {
  const request = await createRequest();
  const result = await request
    .input('userId', sql.Int, userId)
    .query('SELECT ma_tour FROM YEU_THICH WHERE ma_nguoi_dung = @userId');
  return result.recordset.map((row) => row.ma_tour);
};

// Chỉ đếm tour đang hiện, khớp với danh sách trả về
export const countFavorites = async (userId) => {
  const request = await createRequest();
  const result = await request.input('userId', sql.Int, userId).query(`
    SELECT COUNT(*) AS total
    FROM YEU_THICH yt
    JOIN TOUR t ON t.ma_tour = yt.ma_tour
    WHERE yt.ma_nguoi_dung = @userId AND t.trang_thai_hien_thi = 1`);
  return result.recordset[0].total;
};

// Đã có thì không thêm; trả về true khi thật sự thêm dòng mới
export const insertFavorite = async (userId, tourId) => {
  const request = await createRequest();
  const result = await request.input('userId', sql.Int, userId).input('tourId', sql.Int, tourId).query(`
    INSERT INTO YEU_THICH (ma_nguoi_dung, ma_tour)
    SELECT @userId, @tourId
    WHERE NOT EXISTS (SELECT 1 FROM YEU_THICH WHERE ma_nguoi_dung = @userId AND ma_tour = @tourId)`);
  return result.rowsAffected[0] === 1;
};

export const deleteFavorite = async (userId, tourId) => {
  const request = await createRequest();
  const result = await request
    .input('userId', sql.Int, userId)
    .input('tourId', sql.Int, tourId)
    .query('DELETE FROM YEU_THICH WHERE ma_nguoi_dung = @userId AND ma_tour = @tourId');
  return result.rowsAffected[0] > 0;
};
