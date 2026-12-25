-- Thêm bảng THONG_BAO (thông báo trên web, Bước 47) vào CSDL đang dùng mà không mất dữ liệu.
-- Chạy nhiều lần cũng được: bảng đã có thì bỏ qua; thông báo mời đánh giá chỉ thêm cho đơn chưa có.
USE TourDuLich;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID(N'THONG_BAO', N'U') IS NULL
BEGIN
  CREATE TABLE THONG_BAO (
    ma_thong_bao  INT IDENTITY(1, 1) CONSTRAINT PK_THONG_BAO PRIMARY KEY,
    loai          VARCHAR(30) NOT NULL
      CONSTRAINT CK_THONG_BAO_loai CHECK (loai IN ('nhac_coc', 'nhac_tra_du', 'xac_nhan_don', 'ghi_nhan_thanh_toan',
                                                   'huy_don', 'moi_danh_gia', 'don_moi', 'lich_bi_huy')),
    tieu_de       NVARCHAR(150) NOT NULL,
    noi_dung      NVARCHAR(500) NOT NULL,
    da_doc        BIT NOT NULL CONSTRAINT DF_THONG_BAO_da_doc DEFAULT 0,
    ngay_tao      DATETIME2 NOT NULL CONSTRAINT DF_THONG_BAO_ngay_tao DEFAULT SYSDATETIME(),
    ma_nguoi_dung INT NOT NULL CONSTRAINT FK_THONG_BAO_NGUOI_DUNG REFERENCES NGUOI_DUNG (ma_nguoi_dung),
    ma_don        INT NULL CONSTRAINT FK_THONG_BAO_DON REFERENCES DON_DAT_TOUR (ma_don)
  );
  CREATE INDEX IX_THONG_BAO_nguoi_dung ON THONG_BAO (ma_nguoi_dung, ngay_tao DESC);
  PRINT N'Đã thêm bảng THONG_BAO.';
END
ELSE
  PRINT N'Bảng THONG_BAO đã có.';
GO

-- Trước đây khách được nhắc đánh giá bằng chấm số trên ảnh đại diện; nay chuyển sang thông báo nên tạo sẵn cho các đơn đang chờ
INSERT INTO THONG_BAO (loai, tieu_de, noi_dung, ma_nguoi_dung, ma_don)
SELECT 'moi_danh_gia', N'Mời đánh giá chuyến đi',
       CONCAT(N'Chuyến ', t.ten_tour, N' khởi hành ngày ', CONVERT(CHAR(10), l.ngay_khoi_hanh, 103),
              N' đã hoàn tất. Chia sẻ cảm nhận của bạn để giúp khách khác chọn tour.'),
       d.ma_khach_hang, d.ma_don
FROM DON_DAT_TOUR d
JOIN LICH_KHOI_HANH l ON l.ma_lich_khoi_hanh = d.ma_lich_khoi_hanh
JOIN TOUR t ON t.ma_tour = l.ma_tour
WHERE d.trang_thai_don = 'hoan_tat'
  AND NOT EXISTS (SELECT 1 FROM DANH_GIA g WHERE g.ma_don = d.ma_don)
  AND NOT EXISTS (SELECT 1 FROM THONG_BAO n WHERE n.ma_don = d.ma_don AND n.loai = 'moi_danh_gia');
PRINT N'Đã tạo thông báo mời đánh giá cho ' + CAST(@@ROWCOUNT AS NVARCHAR(10)) + N' đơn hoàn tất chưa đánh giá.';
GO
