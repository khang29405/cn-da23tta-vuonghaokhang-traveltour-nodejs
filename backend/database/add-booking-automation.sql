-- Thêm các cột phục vụ tác vụ xử lý đơn tự động (Bước 46) vào DON_DAT_TOUR của CSDL đang dùng mà không mất dữ liệu.
-- Chạy nhiều lần cũng được: cột, ràng buộc đã có thì bỏ qua; phần điền người hủy chỉ điền ô còn trống.
USE TourDuLich;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF COL_LENGTH(N'DON_DAT_TOUR', N'ngay_xac_nhan') IS NULL
BEGIN
  -- Hạn đặt cọc tính từ ngày này; đơn xác nhận trước Bước 46 để NULL (chỉ áp hạn trả đủ)
  ALTER TABLE DON_DAT_TOUR ADD ngay_xac_nhan DATETIME2 NULL;
  PRINT N'Đã thêm cột ngay_xac_nhan.';
END
ELSE
  PRINT N'Đã có cột ngay_xac_nhan.';
GO

IF COL_LENGTH(N'DON_DAT_TOUR', N'nguoi_huy') IS NULL
BEGIN
  ALTER TABLE DON_DAT_TOUR ADD
    nguoi_huy VARCHAR(20) NULL
      CONSTRAINT CK_DON_DAT_TOUR_nguoi_huy CHECK (nguoi_huy IN ('khach_hang', 'nhan_vien', 'he_thong')),
    ly_do_huy NVARCHAR(255) NULL;
  PRINT N'Đã thêm cột nguoi_huy, ly_do_huy.';
END
ELSE
  PRINT N'Đã có cột nguoi_huy, ly_do_huy.';
GO

IF COL_LENGTH(N'DON_DAT_TOUR', N'ngay_nhac_coc') IS NULL
BEGIN
  -- Thời điểm đã gửi email nhắc hạn, để mỗi mốc chỉ nhắc một lần dù tác vụ chạy lại nhiều lần
  ALTER TABLE DON_DAT_TOUR ADD
    ngay_nhac_coc    DATETIME2 NULL,
    ngay_nhac_tra_du DATETIME2 NULL;
  PRINT N'Đã thêm cột ngay_nhac_coc, ngay_nhac_tra_du.';
END
ELSE
  PRINT N'Đã có cột ngay_nhac_coc, ngay_nhac_tra_du.';
GO

-- Đơn đã hủy từ trước: khách chỉ tự hủy được khi chưa có nhân viên nhận đơn, còn nhân viên hủy thì đơn luôn ghi mã nhân viên
UPDATE DON_DAT_TOUR
SET nguoi_huy = CASE WHEN ma_nhan_vien IS NULL THEN 'khach_hang' ELSE 'nhan_vien' END
WHERE trang_thai_don = 'da_huy' AND nguoi_huy IS NULL;
PRINT N'Đã điền người hủy cho ' + CAST(@@ROWCOUNT AS NVARCHAR(10)) + N' đơn đã hủy trước đây.';
GO
