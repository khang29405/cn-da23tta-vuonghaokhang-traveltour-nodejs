# TravelTour – Website quản lý và đặt tour du lịch

Đồ án chuyên ngành – Trường Đại học Trà Vinh

- **Sinh viên:** Vương Hào Khang – MSSV 110123018 – Lớp DA23TTA
- **Giảng viên hướng dẫn:** ThS. Trầm Hoàng Nam

## Giới thiệu

TravelTour là website đặt tour du lịch trong nước. Khách hàng xem tour, tìm kiếm, lọc theo điểm đến, loại tour và ngày khởi hành, rồi đặt chỗ trực tuyến. Nhân viên và quản trị viên dùng cùng hệ thống để quản lý tour, lịch khởi hành và đơn đặt tour.

Hệ thống có ba vai trò:

| Vai trò | Chức năng chính |
|---|---|
| Khách hàng | Đăng ký, đăng nhập, quên mật khẩu (đặt lại qua email), xem và tìm kiếm tour, đặt tour, xem lịch sử và hủy đơn chưa xác nhận, thanh toán qua VNPay hoặc chuyển khoản bằng mã QR, nhận thông báo về đơn, đánh giá tour đã đi, lưu tour yêu thích, gửi yêu cầu tư vấn, cập nhật hồ sơ |
| Nhân viên | Xác nhận, hoàn tất hoặc hủy đơn đặt tour, ghi nhận thanh toán, xử lý yêu cầu tư vấn |
| Quản trị viên | Mọi chức năng của nhân viên; quản lý tour (lịch trình, ảnh), lịch khởi hành, danh mục (loại tour, điểm đến, điểm khởi hành), đánh giá, khách hàng, nhân viên; xem thống kê doanh thu |

Khách thanh toán trực tuyến qua cổng VNPay (môi trường thử sandbox, không trừ tiền thật): phiếu thu được ghi tự động khi VNPay trả kết quả hợp lệ. Tiền mặt và chuyển khoản do nhân viên ghi nhận sau khi nhận tiền hoặc đối chiếu; mã QR chuyển khoản theo chuẩn VietQR chỉ điền sẵn số tiền và nội dung là mã đơn. Đơn đã xác nhận mà quá hạn đặt cọc hoặc hạn thanh toán đủ thì hệ thống tự hủy (xem mục chạy backend).

### Sơ đồ use case tổng quát

![Sơ đồ use case tổng quát](docs/Use%20case_WebsiteDatTour-Tongquat.png)

### Mô hình ERD

Cơ sở dữ liệu gồm 16 bảng: 11 bảng cốt lõi, 3 bảng mở rộng (loại tour, đánh giá, yêu thích), bảng `YEU_CAU_TU_VAN` (yêu cầu tư vấn gửi ở trang Liên hệ) và bảng `THONG_BAO` (thông báo trên web, hiện ở biểu tượng chuông).

![Mô hình ERD](docs/ERD_WebsiteDatTour.png)

File gốc (mở bằng [draw.io](https://app.diagrams.net/)) nằm trong `docs/`: `UseCase_WebsiteDatTour.drawio`, `ERD_WebsiteDatTour.drawio`.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Frontend | React (Vite), React Router, Axios, CSS thuần, Font Awesome, Recharts (biểu đồ thống kê), qrcode.react (mã QR chuyển khoản) |
| Backend | Node.js, Express, RESTful API, ES Modules, Nodemailer (gửi email), VNPay sandbox (thanh toán trực tuyến) |
| Cơ sở dữ liệu | SQL Server (thư viện `mssql`) |
| Xác thực, bảo mật | JWT, bcrypt |
| Tải ảnh | Multer |

## Cấu trúc thư mục

```
├── backend/
│   ├── src/
│   │   ├── config/        # kết nối SQL Server
│   │   ├── routes/        # khai báo đường dẫn API
│   │   ├── controllers/   # nhận request, trả response
│   │   ├── services/      # xử lý nghiệp vụ
│   │   ├── models/        # truy vấn SQL có tham số
│   │   ├── middlewares/   # xác thực, phân quyền, xử lý lỗi
│   │   ├── utils/         # hằng số, kiểm tra dữ liệu, giao tác, định dạng response
│   │   ├── jobs/          # tác vụ chạy định kỳ: tự hủy đơn quá hạn, nhắc hạn thanh toán
│   │   └── app.js
│   ├── database/          # schema.sql, seed.sql
│   ├── scripts/           # tiện ích (sinh mã băm mật khẩu mẫu, chạy tay tác vụ xử lý đơn)
│   └── uploads/           # ảnh tour được tải lên
├── frontend/
│   ├── public/            # favicon, ảnh banner
│   └── src/
│       ├── api/           # axios và hàm gọi API
│       ├── components/    # thành phần dùng chung
│       ├── config/        # thông tin website, banner, chính sách đặt tour, tài khoản nhận tiền
│       ├── context/       # trạng thái đăng nhập dùng chung
│       ├── hooks/
│       ├── pages/         # trang public, customer, staff, admin
│       ├── routes/
│       ├── styles/
│       └── utils/         # định dạng tiền, ngày; tạo mã VietQR
├── shared/                # số liệu chính sách đặt tour (cọc, hạn thanh toán, phí hủy) dùng chung cho backend và frontend
└── docs/                  # sơ đồ use case, mô hình ERD, bộ sưu tập Postman, báo cáo, hướng dẫn sử dụng
```

## Yêu cầu cài đặt

- [Node.js](https://nodejs.org/) 20.19 trở lên hoặc 22.12 trở lên (kèm npm), vì Vite 8 cần các bản này
- SQL Server (bản Express là đủ) và SQL Server Management Studio (SSMS)
- Git

## Cài đặt

### 1. Tải mã nguồn

```bash
git clone https://github.com/khang29405/cn-da23tta-vuonghaokhang-traveltour-nodejs.git
cd cn-da23tta-vuonghaokhang-traveltour-nodejs
```

### 2. Tạo cơ sở dữ liệu

Mở SSMS, kết nối tới SQL Server, rồi chạy lần lượt hai file trong `backend/database/`:

1. `schema.sql`: tạo cơ sở dữ liệu `TourDuLich` và 16 bảng.
2. `seed.sql`: thêm dữ liệu mẫu: vai trò, danh mục, 8 tour kèm lịch trình và lịch khởi hành (tính từ ngày chạy file nên luôn ở tương lai), vài chuyến đã đi có đơn hoàn tất và đánh giá. Có sẵn 3 tài khoản dùng chung mật khẩu `Matkhau@123`:
   - `quantri.traveltour@gmail.com`: quản trị viên
   - `nhanvien.traveltour@gmail.com`: nhân viên
   - `khachhang@gmail.com`: khách hàng, có một đơn hoàn tất chưa đánh giá để thử chức năng đánh giá

Chạy lại `schema.sql` sẽ xóa toàn bộ dữ liệu cũ để tạo lại từ đầu. CSDL tạo từ bản cũ thì chỉ cần chạy các file `add-...` còn thiếu, dữ liệu đang có giữ nguyên (chạy lại file đã chạy cũng không sao):

- `add-contact-requests.sql`: thêm bảng yêu cầu tư vấn (CSDL tạo từ bản 14 bảng).
- `add-password-reset.sql`: thêm 2 cột phục vụ quên mật khẩu vào bảng `NGUOI_DUNG`.
- `add-vnpay-payments.sql`: thêm cột mã giao dịch VNPay vào bảng `THANH_TOAN` (một giao dịch chỉ ghi một phiếu thu).
- `add-booking-automation.sql`: thêm vào bảng `DON_DAT_TOUR` ngày xác nhận, người hủy và lý do hủy, ngày đã gửi email nhắc hạn (phục vụ tự hủy đơn quá hạn).
- `add-notifications.sql`: thêm bảng thông báo trên web và tạo sẵn lời mời đánh giá cho các đơn đã hoàn tất mà khách chưa đánh giá.

Backend đăng nhập bằng tài khoản SQL Server, nên cần bật chế độ **SQL Server and Windows Authentication** và có một tài khoản đăng nhập (ví dụ `sa`). Hướng dẫn chi tiết: [backend/database/README.md](backend/database/README.md).

### 3. Cấu hình và chạy backend

```bash
cd backend
npm install
```

Sao chép `.env.example` thành `.env`, rồi sửa các giá trị cho đúng với máy:

```env
PORT=5000
DB_SERVER=localhost\SQLEXPRESS   # SQL Server bản đầy đủ không có instance thì ghi: localhost
DB_NAME=TourDuLich
DB_USER=sa
DB_PASSWORD=mat_khau_tai_khoan_sa
JWT_SECRET=chuoi_bi_mat_tu_dat

# Gửi email (quên mật khẩu, báo yêu cầu tư vấn, nhắc hạn và báo hủy đơn) qua Gmail SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=ten_hop_thu@gmail.com
SMTP_PASS=mat_khau_ung_dung       # mật khẩu ứng dụng 16 ký tự, không phải mật khẩu Gmail
MAIL_FROM="TravelTour <ten_hop_thu@gmail.com>"
FRONTEND_URL=http://localhost:5173   # địa chỉ frontend, dùng tạo link trong email
CONTACT_NOTIFY_EMAIL=                # hộp thư nhận báo yêu cầu tư vấn mới; để trống thì gửi về SMTP_USER
MAIL_REDIRECT_TO=                    # khi chạy thử: mọi email gửi về hộp thư này thay cho người nhận thật; để trống khi chạy thật

# Tác vụ xử lý đơn tự động (tự hủy đơn quá hạn, email nhắc hạn, chuyển lịch đã qua ngày sang đã khởi hành)
BOOKING_JOBS_ENABLED=true            # false: tắt khi phát triển, chạy tay bằng npm run jobs

# Thanh toán VNPay sandbox (môi trường thử, không trừ tiền thật)
VNP_TMN_CODE=ma_website
VNP_HASH_SECRET=chuoi_bi_mat
VNP_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNP_RETURN_URL=http://localhost:5173/thanh-toan/ket-qua   # trang VNPay đưa khách về sau khi trả
```

`SMTP_PASS` là **mật khẩu ứng dụng** của Gmail: bật Xác minh 2 bước cho tài khoản Google, rồi vào <https://myaccount.google.com/apppasswords> tạo một mật khẩu ứng dụng và chép 16 ký tự (bỏ khoảng trắng). Để trống phần SMTP thì hệ thống vẫn chạy, chỉ có chức năng quên mật khẩu báo "chưa gửi được email" và nhân viên không nhận được email báo yêu cầu tư vấn (yêu cầu vẫn được lưu, xem ở trang nhân viên). Lúc khởi động, backend in một dòng `[Email]` cho biết kết nối SMTP thành công hay lỗi gì. Backend chỉ đọc `.env` lúc khởi động, nên sửa `.env` xong phải khởi động lại (gõ `rs` trong terminal đang chạy `npm run dev`).

`VNP_TMN_CODE` và `VNP_HASH_SECRET` lấy bằng cách đăng ký tài khoản thử ở <https://sandbox.vnpayment.vn/devreg/>: VNPay gửi qua email mã website, chuỗi bí mật và thẻ ngân hàng test để thanh toán thử. Để trống thì nút thanh toán VNPay báo "chưa cấu hình", các cách trả khác (chuyển khoản, tiền mặt do nhân viên ghi nhận) vẫn dùng bình thường. Chạy trên máy cá nhân, kết quả thanh toán được ghi nhận khi VNPay đưa khách về `VNP_RETURN_URL`; VNPay chỉ tự gọi báo kết quả (IPN, `/api/payments/vnpay-ipn`) được khi backend có địa chỉ công khai.

Chạy backend:

```bash
npm run dev      # chế độ phát triển, tự khởi động lại khi sửa code
# hoặc
npm start
```

Khi backend chạy, tác vụ xử lý đơn chạy ngay lúc khởi động rồi mỗi giờ một lần (log có tiền tố `[Tác vụ]`): hủy đơn đã xác nhận mà quá hạn cọc chưa trả đồng nào hoặc quá hạn thanh toán đủ (trả chỗ, email báo khách), gửi email nhắc trước hạn cọc và hạn thanh toán đủ 1 ngày (mỗi mốc một lần), chuyển lịch đã qua ngày khởi hành sang "đã khởi hành". Các con số chính sách nằm ở `shared/bookingPolicy.json`. Đặt `BOOKING_JOBS_ENABLED=false` thì không tự chạy; muốn chạy một lần thì dùng `npm run jobs`. Dữ liệu mẫu có email khách là địa chỉ thật của người khác, nên khi thử hãy đặt `MAIL_REDIRECT_TO` về hộp thư của mình.

Kiểm tra: mở <http://localhost:5000/api/health>. Backend chạy đúng và kết nối được cơ sở dữ liệu sẽ trả về `"success": true` cùng `"connected": true`.

### 4. Cấu hình và chạy frontend

Mở một cửa sổ terminal khác:

```bash
cd frontend
npm install
```

Sao chép `.env.example` thành `.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Chạy frontend:

```bash
npm run dev
```

Mở địa chỉ Vite in ra trên terminal (mặc định <http://localhost:5173>), đăng nhập bằng tài khoản mẫu ở bước 2; hệ thống tự chuyển tới trang của từng vai trò.

Tour mẫu chưa có ảnh vì ảnh không đưa lên Git: đăng nhập quản trị viên, vào **Tour → Sửa → Ảnh tour** để tải ảnh lên (lưu trong `backend/uploads/`).

## Tài liệu

Các tài liệu của đồ án nằm trong thư mục `docs/`:

| Tài liệu | Nội dung |
|---|---|
| [Báo cáo đồ án](docs/BaocaoCN.pdf) | Tổng quan, cơ sở lý thuyết, phân tích thiết kế, kết quả, kiểm thử, kết luận và hướng phát triển |
| [Hướng dẫn sử dụng](docs/HuongDanSuDung.md) | Các thao tác chính của khách hàng, nhân viên và quản trị viên, kèm ảnh màn hình |
| [Bộ sưu tập Postman](docs/TravelTour.postman_collection.json) | Toàn bộ API của hệ thống, mỗi API có ví dụ phản hồi thật cho ca thành công và các ca lỗi |
| `UseCase_WebsiteDatTour.drawio`, `ERD_WebsiteDatTour.drawio` | File gốc của sơ đồ use case và mô hình ERD ở mục Giới thiệu |

Dùng bộ sưu tập Postman: trong Postman chọn **Import** và chọn file trên, gửi `check health` để kiểm tra backend, rồi gửi `auth / login`. Token được tự lưu vào biến `token` cho các request còn lại; muốn thử vai trò khác thì đổi email trong body của `login` rồi gửi lại.

