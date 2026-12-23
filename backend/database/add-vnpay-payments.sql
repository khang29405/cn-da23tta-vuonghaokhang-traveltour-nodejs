-- Thêm cột mã giao dịch VNPay vào THANH_TOAN của CSDL đang dùng mà không mất dữ liệu (không cần chạy lại schema.sql).
-- Chạy nhiều lần cũng được: cột, chỉ mục đã có thì bỏ qua.
USE TourDuLich;
GO
-- Chỉ mục lọc bắt buộc bật hai tùy chọn này; SSMS bật sẵn nhưng sqlcmd thì không
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF COL_LENGTH(N'THANH_TOAN', N'ma_giao_dich') IS NULL
BEGIN
  -- Mã giao dịch phía VNPay (vnp_TransactionNo); phiếu thu nhân viên ghi tay để NULL
  ALTER TABLE THANH_TOAN ADD ma_giao_dich VARCHAR(50) NULL;
  PRINT N'Đã thêm cột ma_giao_dich vào THANH_TOAN.';
END
ELSE
  PRINT N'Bảng THANH_TOAN đã có cột ma_giao_dich.';
GO

-- Chỉ mục lọc: duy nhất với các mã có giá trị, nhiều dòng NULL vẫn được. VNPay gửi kết quả nhiều lần (return, IPN)
-- thì lần sau bị chặn, một giao dịch chỉ thành một phiếu thu
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_THANH_TOAN_ma_giao_dich')
BEGIN
  CREATE UNIQUE INDEX UX_THANH_TOAN_ma_giao_dich ON THANH_TOAN (ma_giao_dich) WHERE ma_giao_dich IS NOT NULL;
  PRINT N'Đã thêm chỉ mục duy nhất UX_THANH_TOAN_ma_giao_dich.';
END
ELSE
  PRINT N'Chỉ mục UX_THANH_TOAN_ma_giao_dich đã có, không làm gì thêm.';
GO
