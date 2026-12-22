-- Thêm 2 cột phục vụ quên mật khẩu vào NGUOI_DUNG của CSDL đang dùng mà không mất dữ liệu (không cần chạy lại schema.sql).
-- Chạy nhiều lần cũng được: cột đã có thì bỏ qua.
USE TourDuLich;
GO

IF COL_LENGTH(N'NGUOI_DUNG', N'ma_dat_lai_mat_khau') IS NULL
BEGIN
  ALTER TABLE NGUOI_DUNG ADD
    ma_dat_lai_mat_khau  CHAR(64)  NULL, -- bản băm SHA-256 của mã gửi qua email, không lưu mã gốc
    han_dat_lai_mat_khau DATETIME2 NULL;
  PRINT N'Đã thêm cột ma_dat_lai_mat_khau, han_dat_lai_mat_khau vào NGUOI_DUNG.';
END
ELSE
  PRINT N'Bảng NGUOI_DUNG đã có cột đặt lại mật khẩu, không làm gì thêm.';
GO
