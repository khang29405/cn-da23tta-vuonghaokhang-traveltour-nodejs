
IF DB_ID(N'TourDuLich') IS NULL
  CREATE DATABASE TourDuLich COLLATE Vietnamese_CI_AS;
GO

USE TourDuLich;
GO
-- Chỉ mục lọc của THANH_TOAN bắt buộc bật hai tùy chọn này; SSMS bật sẵn nhưng sqlcmd thì không
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- Xóa bảng con trước, bảng cha sau (ngược thứ tự khóa ngoại)
DROP TABLE IF EXISTS
  THONG_BAO, YEU_CAU_TU_VAN, YEU_THICH, DANH_GIA, THANH_TOAN, DON_DAT_TOUR, LICH_KHOI_HANH,
  ANH_TOUR, LICH_TRINH, TOUR, LOAI_TOUR, PHUONG_TIEN,
  DIEM_KHOI_HANH, DIEM_DEN, NGUOI_DUNG, VAI_TRO;
GO

/* ========== Tài khoản ========== */

CREATE TABLE VAI_TRO (
  ma_vai_tro  INT IDENTITY(1, 1) CONSTRAINT PK_VAI_TRO PRIMARY KEY,
  ten_vai_tro VARCHAR(20) NOT NULL
    CONSTRAINT UQ_VAI_TRO_ten UNIQUE
    CONSTRAINT CK_VAI_TRO_ten CHECK (ten_vai_tro IN ('khach_hang', 'nhan_vien', 'quan_tri'))
);

CREATE TABLE NGUOI_DUNG (
  ma_nguoi_dung        INT IDENTITY(1, 1) CONSTRAINT PK_NGUOI_DUNG PRIMARY KEY,
  ho_ten               NVARCHAR(100) NOT NULL,
  email                VARCHAR(100)  NOT NULL CONSTRAINT UQ_NGUOI_DUNG_email UNIQUE,
  mat_khau             VARCHAR(255)  NOT NULL, -- chỉ lưu mã băm bcrypt
  so_dien_thoai        VARCHAR(15)   NULL,
  dia_chi              NVARCHAR(255) NULL,
  trang_thai_tai_khoan VARCHAR(20)   NOT NULL
    CONSTRAINT DF_NGUOI_DUNG_trang_thai DEFAULT 'hoat_dong'
    CONSTRAINT CK_NGUOI_DUNG_trang_thai CHECK (trang_thai_tai_khoan IN ('hoat_dong', 'bi_khoa')),
  ngay_tao             DATETIME2 NOT NULL CONSTRAINT DF_NGUOI_DUNG_ngay_tao DEFAULT SYSDATETIME(),
  ma_vai_tro           INT NOT NULL
    CONSTRAINT FK_NGUOI_DUNG_VAI_TRO REFERENCES VAI_TRO (ma_vai_tro),
  -- Quên mật khẩu: bản băm SHA-256 của mã gửi qua email (không lưu mã gốc) và hạn dùng
  ma_dat_lai_mat_khau  CHAR(64)  NULL,
  han_dat_lai_mat_khau DATETIME2 NULL
);

/* ========== Danh mục ========== */

CREATE TABLE DIEM_DEN (
  ma_diem_den  INT IDENTITY(1, 1) CONSTRAINT PK_DIEM_DEN PRIMARY KEY,
  ten_diem_den NVARCHAR(100) NOT NULL CONSTRAINT UQ_DIEM_DEN_ten UNIQUE,
  tinh_thanh   NVARCHAR(100) NOT NULL,
  mo_ta_ngan   NVARCHAR(500) NULL
);

CREATE TABLE DIEM_KHOI_HANH (
  ma_diem_khoi_hanh  INT IDENTITY(1, 1) CONSTRAINT PK_DIEM_KHOI_HANH PRIMARY KEY,
  ten_diem_khoi_hanh NVARCHAR(100) NOT NULL CONSTRAINT UQ_DIEM_KHOI_HANH_ten UNIQUE,
  tinh_thanh         NVARCHAR(100) NOT NULL
);

CREATE TABLE PHUONG_TIEN (
  ma_phuong_tien  INT IDENTITY(1, 1) CONSTRAINT PK_PHUONG_TIEN PRIMARY KEY,
  ten_phuong_tien NVARCHAR(50) NOT NULL CONSTRAINT UQ_PHUONG_TIEN_ten UNIQUE
);

CREATE TABLE LOAI_TOUR (
  ma_loai_tour  INT IDENTITY(1, 1) CONSTRAINT PK_LOAI_TOUR PRIMARY KEY,
  ten_loai_tour NVARCHAR(100) NOT NULL CONSTRAINT UQ_LOAI_TOUR_ten UNIQUE,
  mo_ta_ngan    NVARCHAR(500) NULL
);

/* ========== Tour ========== */

CREATE TABLE TOUR (
  ma_tour             INT IDENTITY(1, 1) CONSTRAINT PK_TOUR PRIMARY KEY,
  ten_tour            NVARCHAR(200) NOT NULL,
  mo_ta_tong_quan     NVARCHAR(MAX) NULL,
  so_ngay             INT NOT NULL CONSTRAINT CK_TOUR_so_ngay CHECK (so_ngay >= 1),
  so_dem              INT NOT NULL CONSTRAINT CK_TOUR_so_dem CHECK (so_dem >= 0),
  gia                 DECIMAL(12, 0) NOT NULL CONSTRAINT CK_TOUR_gia CHECK (gia > 0),
  trang_thai_hien_thi BIT NOT NULL CONSTRAINT DF_TOUR_hien_thi DEFAULT 1, -- 1 = hiện, 0 = ẩn
  ngay_tao            DATETIME2 NOT NULL CONSTRAINT DF_TOUR_ngay_tao DEFAULT SYSDATETIME(),
  ma_loai_tour        INT NOT NULL CONSTRAINT FK_TOUR_LOAI_TOUR REFERENCES LOAI_TOUR (ma_loai_tour),
  ma_diem_den         INT NOT NULL CONSTRAINT FK_TOUR_DIEM_DEN REFERENCES DIEM_DEN (ma_diem_den),
  ma_diem_khoi_hanh   INT NOT NULL CONSTRAINT FK_TOUR_DIEM_KHOI_HANH REFERENCES DIEM_KHOI_HANH (ma_diem_khoi_hanh),
  ma_phuong_tien      INT NOT NULL CONSTRAINT FK_TOUR_PHUONG_TIEN REFERENCES PHUONG_TIEN (ma_phuong_tien)
);

CREATE TABLE LICH_TRINH (
  ma_lich_trinh      INT IDENTITY(1, 1) CONSTRAINT PK_LICH_TRINH PRIMARY KEY,
  ngay_thu           INT NOT NULL CONSTRAINT CK_LICH_TRINH_ngay_thu CHECK (ngay_thu >= 1),
  tieu_de            NVARCHAR(200) NOT NULL,
  noi_dung_hoat_dong NVARCHAR(MAX) NULL,
  ma_tour            INT NOT NULL CONSTRAINT FK_LICH_TRINH_TOUR REFERENCES TOUR (ma_tour),
  -- Mỗi ngày của một tour chỉ có một dòng lịch trình
  CONSTRAINT UQ_LICH_TRINH_tour_ngay UNIQUE (ma_tour, ngay_thu)
);

CREATE TABLE ANH_TOUR (
  ma_anh           INT IDENTITY(1, 1) CONSTRAINT PK_ANH_TOUR PRIMARY KEY,
  duong_dan_anh    VARCHAR(255) NOT NULL, -- ví dụ: /uploads/tour-1-1712345678.jpg
  la_anh_dai_dien  BIT NOT NULL CONSTRAINT DF_ANH_TOUR_dai_dien DEFAULT 0,
  thu_tu_hien_thi  INT NOT NULL CONSTRAINT DF_ANH_TOUR_thu_tu DEFAULT 0,
  ma_tour          INT NOT NULL CONSTRAINT FK_ANH_TOUR_TOUR REFERENCES TOUR (ma_tour)
);

CREATE TABLE LICH_KHOI_HANH (
  ma_lich_khoi_hanh INT IDENTITY(1, 1) CONSTRAINT PK_LICH_KHOI_HANH PRIMARY KEY,
  ngay_khoi_hanh    DATE NOT NULL,
  tong_so_cho       INT NOT NULL CONSTRAINT CK_LICH_KHOI_HANH_tong_cho CHECK (tong_so_cho > 0),
  so_cho_con_lai    INT NOT NULL,
  trang_thai        VARCHAR(20) NOT NULL
    CONSTRAINT DF_LICH_KHOI_HANH_trang_thai DEFAULT 'mo'
    CONSTRAINT CK_LICH_KHOI_HANH_trang_thai CHECK (trang_thai IN ('mo', 'het_cho', 'da_khoi_hanh', 'da_huy')),
  ma_tour           INT NOT NULL CONSTRAINT FK_LICH_KHOI_HANH_TOUR REFERENCES TOUR (ma_tour),
  CONSTRAINT CK_LICH_KHOI_HANH_con_lai CHECK (so_cho_con_lai BETWEEN 0 AND tong_so_cho)
);

/* ========== Đặt tour ========== */

CREATE TABLE DON_DAT_TOUR (
  ma_don                INT IDENTITY(1, 1) CONSTRAINT PK_DON_DAT_TOUR PRIMARY KEY,
  ngay_dat              DATETIME2 NOT NULL CONSTRAINT DF_DON_DAT_TOUR_ngay_dat DEFAULT SYSDATETIME(),
  so_luong_khach        INT NOT NULL CONSTRAINT CK_DON_DAT_TOUR_so_khach CHECK (so_luong_khach >= 1),
  don_gia               DECIMAL(12, 0) NOT NULL CONSTRAINT CK_DON_DAT_TOUR_don_gia CHECK (don_gia > 0), -- giá tour lúc đặt
  tong_tien             DECIMAL(12, 0) NOT NULL CONSTRAINT CK_DON_DAT_TOUR_tong_tien CHECK (tong_tien > 0),
  trang_thai_don        VARCHAR(20) NOT NULL
    CONSTRAINT DF_DON_DAT_TOUR_trang_thai DEFAULT 'cho_xac_nhan'
    CONSTRAINT CK_DON_DAT_TOUR_trang_thai CHECK (trang_thai_don IN ('cho_xac_nhan', 'da_xac_nhan', 'da_huy', 'hoan_tat')),
  -- Suy ra từ tổng các phiếu thu trong THANH_TOAN so với tong_tien
  trang_thai_thanh_toan VARCHAR(20) NOT NULL
    CONSTRAINT DF_DON_DAT_TOUR_thanh_toan DEFAULT 'chua_thanh_toan'
    CONSTRAINT CK_DON_DAT_TOUR_thanh_toan CHECK (trang_thai_thanh_toan IN ('chua_thanh_toan', 'da_dat_coc', 'da_thanh_toan')),
  phuong_thuc_thanh_toan NVARCHAR(50) NOT NULL, -- cách khách chọn trả khi đặt: Tiền mặt, Chuyển khoản
  ho_ten_lien_he       NVARCHAR(100) NOT NULL,
  so_dien_thoai_lien_he VARCHAR(15)   NOT NULL,
  ghi_chu               NVARCHAR(500) NULL,
  ngay_huy              DATETIME2 NULL,
  -- Hạn đặt cọc tính từ ngày nhân viên xác nhận đơn
  ngay_xac_nhan         DATETIME2 NULL,
  nguoi_huy             VARCHAR(20) NULL
    CONSTRAINT CK_DON_DAT_TOUR_nguoi_huy CHECK (nguoi_huy IN ('khach_hang', 'nhan_vien', 'he_thong')),
  ly_do_huy             NVARCHAR(255) NULL,
  -- Thời điểm đã gửi email nhắc hạn cọc, hạn trả đủ: mỗi mốc chỉ nhắc một lần
  ngay_nhac_coc         DATETIME2 NULL,
  ngay_nhac_tra_du      DATETIME2 NULL,
  ma_lich_khoi_hanh     INT NOT NULL CONSTRAINT FK_DON_DAT_TOUR_LICH REFERENCES LICH_KHOI_HANH (ma_lich_khoi_hanh),
  ma_khach_hang         INT NOT NULL CONSTRAINT FK_DON_DAT_TOUR_KHACH REFERENCES NGUOI_DUNG (ma_nguoi_dung),
  -- Nhân viên xử lý đơn; NULL khi đơn chưa có ai xử lý
  ma_nhan_vien          INT NULL CONSTRAINT FK_DON_DAT_TOUR_NHAN_VIEN REFERENCES NGUOI_DUNG (ma_nguoi_dung)
);

-- Phiếu thu: mỗi lần công ty nhận tiền thật của đơn là một dòng (đặt cọc, trả nốt...)
CREATE TABLE THANH_TOAN (
  ma_thanh_toan         INT IDENTITY(1, 1) CONSTRAINT PK_THANH_TOAN PRIMARY KEY,
  phuong_thuc           NVARCHAR(50) NOT NULL, -- cách khách thực trả lần này, có thể khác cách chọn lúc đặt
  so_tien               DECIMAL(12, 0) NOT NULL CONSTRAINT CK_THANH_TOAN_so_tien CHECK (so_tien > 0),
  ngay_ghi_nhan       DATETIME2 NOT NULL CONSTRAINT DF_THANH_TOAN_ngay DEFAULT SYSDATETIME(),
  ma_giao_dich          VARCHAR(50) NULL, -- mã giao dịch phía VNPay; phiếu thu nhân viên ghi tay để NULL
  ma_don                INT NOT NULL CONSTRAINT FK_THANH_TOAN_DON REFERENCES DON_DAT_TOUR (ma_don)
);

-- Duy nhất với các mã có giá trị (nhiều dòng NULL vẫn được): VNPay gửi lại kết quả thì không ghi trùng phiếu thu
CREATE UNIQUE INDEX UX_THANH_TOAN_ma_giao_dich ON THANH_TOAN (ma_giao_dich) WHERE ma_giao_dich IS NOT NULL;

/* ========== Chức năng mở rộng: đánh giá, yêu thích ========== */

-- Đánh giá gắn với đơn (không gắn trực tiếp với tour): mỗi đơn tối đa một đánh giá
CREATE TABLE DANH_GIA (
  ma_danh_gia         INT IDENTITY(1, 1) CONSTRAINT PK_DANH_GIA PRIMARY KEY,
  so_sao              TINYINT NOT NULL CONSTRAINT CK_DANH_GIA_so_sao CHECK (so_sao BETWEEN 1 AND 5),
  noi_dung            NVARCHAR(1000) NULL,
  ngay_danh_gia       DATETIME2 NOT NULL CONSTRAINT DF_DANH_GIA_ngay DEFAULT SYSDATETIME(),
  trang_thai_hien_thi BIT NOT NULL CONSTRAINT DF_DANH_GIA_hien_thi DEFAULT 1, -- 1 = hiện, 0 = ẩn
  ma_don              INT NOT NULL
    CONSTRAINT UQ_DANH_GIA_don UNIQUE
    CONSTRAINT FK_DANH_GIA_DON REFERENCES DON_DAT_TOUR (ma_don)
);

CREATE TABLE YEU_THICH (
  ma_yeu_thich  INT IDENTITY(1, 1) CONSTRAINT PK_YEU_THICH PRIMARY KEY,
  ngay_them     DATETIME2 NOT NULL CONSTRAINT DF_YEU_THICH_ngay DEFAULT SYSDATETIME(),
  ma_nguoi_dung INT NOT NULL CONSTRAINT FK_YEU_THICH_NGUOI_DUNG REFERENCES NGUOI_DUNG (ma_nguoi_dung),
  ma_tour       INT NOT NULL CONSTRAINT FK_YEU_THICH_TOUR REFERENCES TOUR (ma_tour),
  CONSTRAINT UQ_YEU_THICH_nguoi_tour UNIQUE (ma_nguoi_dung, ma_tour)
);

/* ========== Chức năng thêm ngoài kế hoạch: yêu cầu tư vấn ========== */

-- Khách gửi ở trang Liên hệ (không cần đăng nhập), nhân viên gọi lại rồi cập nhật trạng thái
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
  ghi_chu_xu_ly NVARCHAR(500)  NULL, -- ghi chú nội bộ của nhân viên, khách không thấy
  ngay_cap_nhat DATETIME2 NULL,
  -- Tour khách hỏi khi gửi từ trang chi tiết tour; NULL khi hỏi chung
  ma_tour       INT NULL CONSTRAINT FK_YEU_CAU_TU_VAN_TOUR REFERENCES TOUR (ma_tour),
  -- Tài khoản khách nếu gửi lúc đang đăng nhập; NULL với khách vãng lai
  ma_khach_hang INT NULL CONSTRAINT FK_YEU_CAU_TU_VAN_KHACH REFERENCES NGUOI_DUNG (ma_nguoi_dung),
  -- Nhân viên cập nhật gần nhất
  ma_nhan_vien  INT NULL CONSTRAINT FK_YEU_CAU_TU_VAN_NHAN_VIEN REFERENCES NGUOI_DUNG (ma_nguoi_dung)
);

/* ========== Chức năng thêm ở Giai đoạn 5: thông báo trên web ========== */

-- Nội dung được ghi sẵn lúc tạo (không dựng lại từ đơn) để thông báo cũ vẫn đúng với lúc xảy ra
CREATE TABLE THONG_BAO (
  ma_thong_bao  INT IDENTITY(1, 1) CONSTRAINT PK_THONG_BAO PRIMARY KEY,
  loai          VARCHAR(30) NOT NULL
    CONSTRAINT CK_THONG_BAO_loai CHECK (loai IN ('nhac_coc', 'nhac_tra_du', 'xac_nhan_don', 'ghi_nhan_thanh_toan',
                                                 'huy_don', 'moi_danh_gia', 'don_moi', 'lich_bi_huy')),
  tieu_de       NVARCHAR(150) NOT NULL,
  noi_dung      NVARCHAR(500) NOT NULL,
  da_doc        BIT NOT NULL CONSTRAINT DF_THONG_BAO_da_doc DEFAULT 0,
  ngay_tao      DATETIME2 NOT NULL CONSTRAINT DF_THONG_BAO_ngay_tao DEFAULT SYSDATETIME(),
  ma_nguoi_dung INT NOT NULL CONSTRAINT FK_THONG_BAO_NGUOI_DUNG REFERENCES NGUOI_DUNG (ma_nguoi_dung), -- người nhận
  -- Đơn liên quan: giao diện mở chi tiết đơn khi bấm (đường dẫn tùy vai trò người nhận)
  ma_don        INT NULL CONSTRAINT FK_THONG_BAO_DON REFERENCES DON_DAT_TOUR (ma_don)
);
CREATE INDEX IX_THONG_BAO_nguoi_dung ON THONG_BAO (ma_nguoi_dung, ngay_tao DESC);
GO

PRINT N'Đã tạo xong 16 bảng. Tiếp theo: chạy seed.sql.';
