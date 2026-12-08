-- Thêm bảng YEU_CAU_TU_VAN vào CSDL đang dùng mà không mất dữ liệu (không cần chạy lại schema.sql).
-- Chạy nhiều lần cũng được: bảng đã có thì bỏ qua.
USE TourDuLich;
GO

IF OBJECT_ID(N'YEU_CAU_TU_VAN', N'U') IS NULL
BEGIN
  CREATE TABLE YEU_CAU_TU_VAN (
    ma_yeu_cau    INT IDENTITY(1, 1) CONSTRAINT PK_YEU_CAU_TU_VAN PRIMARY KEY,
    ho_ten        NVARCHAR(100)  NOT NULL,
    so_dien_thoai VARCHAR(15)    NOT NULL,
    email         VARCHAR(100)   NULL,
    noi_dung      NVARCHAR(1000) NOT NULL,
    ngay_gui      DATETIME2 NOT NULL CONSTRAINT DF_YEU_CAU_TU_VAN_ngay_gui DEFAULT SYSDATETIME(),
    trang_thai    VARCHAR(20) NOT NULL
      CONSTRAINT DF_YEU_CAU_TU_VAN_trang_thai DEFAULT 'moi'
      CONSTRAINT CK_YEU_CAU_TU_VAN_trang_thai CHECK (trang_thai IN ('moi', 'dang_xu_ly', 'da_xu_ly')),
    ghi_chu_xu_ly NVARCHAR(500)  NULL,
    ngay_cap_nhat DATETIME2 NULL,
    ma_tour       INT NULL CONSTRAINT FK_YEU_CAU_TU_VAN_TOUR REFERENCES TOUR (ma_tour),
    ma_khach_hang INT NULL CONSTRAINT FK_YEU_CAU_TU_VAN_KHACH REFERENCES NGUOI_DUNG (ma_nguoi_dung),
    ma_nhan_vien  INT NULL CONSTRAINT FK_YEU_CAU_TU_VAN_NHAN_VIEN REFERENCES NGUOI_DUNG (ma_nguoi_dung)
  );
  PRINT N'Đã thêm bảng YEU_CAU_TU_VAN.';
END
ELSE
  PRINT N'Bảng YEU_CAU_TU_VAN đã có, không làm gì thêm.';
GO
