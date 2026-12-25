# Hướng dẫn sử dụng TravelTour

Tài liệu mô tả các thao tác chính trên website cho ba vai trò: khách hàng, nhân viên và quản trị viên. Cách cài đặt và chạy website xem ở [README.md](../README.md).

Sau khi chạy frontend, mở <http://localhost:5173>. Dữ liệu mẫu có sẵn 3 tài khoản dùng chung mật khẩu `Matkhau@123`:

| Vai trò | Email | Sau khi đăng nhập |
|---|---|---|
| Quản trị viên | `quantri.traveltour@gmail.com` | Vào trang Tổng quan của khu quản trị |
| Nhân viên | `nhanvien.traveltour@gmail.com` | Vào trang Đơn đặt tour của khu nhân viên |
| Khách hàng | `khachhang@gmail.com` | Về trang chủ, hoặc quay lại trang đang mở trước khi đăng nhập |

## 1. Khách hàng

### 1.1 Đăng ký, đăng nhập

Bấm **Đăng ký** ở góc trên bên phải, nhập họ tên, email, số điện thoại (không bắt buộc), mật khẩu (ít nhất 8 ký tự, có cả chữ cái và chữ số) và nhập lại mật khẩu. Đã có tài khoản thì bấm **Đăng nhập**. Quên mật khẩu thì bấm **Quên mật khẩu?** ở trang đăng nhập, nhập email đã đăng ký rồi bấm vào link trong email nhận được (có hiệu lực 15 phút) để đặt mật khẩu mới. Người dùng chưa đăng nhập vẫn xem và tìm tour được; khi bấm đặt tour, website chuyển sang trang đăng nhập rồi quay lại đúng tour đang xem.

### 1.2 Tìm tour

Ở trang chủ, nhập điểm đến, chọn nơi khởi hành, ngày đi rồi bấm **Tìm tour**. Có thể chọn nhanh ở các dải tour sắp khởi hành, điểm đến nổi bật, tour theo loại.

![Trang chủ](images/huong-dan/trang-chu.png)

Trang **Tour du lịch** có bộ lọc bên trái (loại tour, mức giá, thời gian tour theo số ngày, phương tiện) và ô sắp xếp (khởi hành gần nhất, giá, tour mới nhất, đánh giá cao nhất). Bấm biểu tượng trái tim trên thẻ tour để lưu vào danh sách yêu thích.

![Danh sách tour](images/huong-dan/danh-sach-tour.png)

### 1.3 Xem chi tiết và đặt tour

Trang chi tiết tour có bộ ảnh, thông tin chính và các thẻ **Tổng quan**, **Lịch trình**, **Lịch khởi hành**, **Đánh giá**. Ở khung bên phải, chọn một ngày khởi hành còn chỗ rồi bấm **Đặt tour**.

![Chi tiết tour](images/huong-dan/chi-tiet-tour.png)

Ở trang đặt tour:

1. Kiểm tra ngày khởi hành (đổi được ngày khác ngay tại đây).
2. Chọn số lượng khách bằng nút − và +; tổng tiền bên phải tự tính lại.
3. Kiểm tra họ tên, số điện thoại người liên hệ (lấy sẵn từ hồ sơ), thêm ghi chú nếu cần.
4. Chọn phương thức thanh toán: **Chuyển khoản** hoặc **Tiền mặt**.
5. Bấm **Gửi đơn đặt tour**.

Chỗ được giữ ngay khi gửi đơn, chưa cần trả tiền. Đơn ở trạng thái **Chờ xác nhận** cho tới khi nhân viên gọi điện xác nhận.

![Đặt tour](images/huong-dan/dat-tour.png)

### 1.4 Theo dõi đơn và thanh toán

Bấm vào tên tài khoản ở góc trên bên phải, chọn **Đơn của tôi** để xem các đơn, lọc theo trạng thái ở cột bên trái. Bấm **Xem chi tiết** để mở một đơn: dòng tiến trình cho biết đơn đang ở bước nào (giữ chỗ, gọi xác nhận, thanh toán, khởi hành), cột bên phải hiện số tiền đã trả, còn lại và hạn thanh toán.

Khi đơn đã được xác nhận và chọn chuyển khoản, trang có khung **Chuyển khoản thanh toán**: quét mã QR bằng ứng dụng ngân hàng (số tiền và nội dung là mã đơn đã điền sẵn) hoặc bấm **Chép** để chép từng thông tin. Trạng thái thanh toán được cập nhật sau khi nhân viên kiểm tra đã nhận tiền.

Để trả ngay, bấm **Thanh toán ... qua VNPay** (chọn đặt cọc hoặc trả phần còn lại), nhập thông tin thẻ ở trang VNPay. Trả xong, VNPay đưa về trang kết quả thanh toán của website; phiếu thu được ghi và trạng thái đơn đổi ngay, không cần chờ nhân viên.

![Chi tiết đơn và chuyển khoản](images/huong-dan/chi-tiet-don.png)

Theo chính sách đặt tour (trang **Chính sách** ở chân trang):

- Đặt cọc ít nhất 30% trong 2 ngày sau khi đơn được xác nhận; thanh toán đủ chậm nhất 7 ngày trước ngày khởi hành.
- Phí hủy tính theo số ngày còn lại trước ngày khởi hành: từ 15 ngày trở lên 30%, từ 7 đến 14 ngày 50%, dưới 7 ngày 100%.
- Trước hạn cọc và hạn thanh toán đủ 1 ngày, website gửi thông báo và email nhắc. Quá hạn mà chưa trả, hệ thống tự hủy đơn và trả chỗ cho lịch khởi hành.

### 1.5 Hủy đơn

Đơn còn **Chờ xác nhận** thì người dùng bấm **Hủy đơn** ở trang chi tiết đơn, không mất phí. Đơn đã xác nhận thì bấm **Yêu cầu hủy đơn** để liên hệ nhân viên; nhân viên hủy và tính phí theo chính sách ở trên.

### 1.6 Đánh giá chuyến đi

Sau khi chuyến đi hoàn tất, trang chi tiết đơn có khung **Đánh giá chuyến đi** (các đơn chưa đánh giá cũng được nhắc ở trang Đơn của tôi). Chọn số sao, viết nhận xét nếu muốn rồi bấm **Gửi đánh giá**. Đánh giá hiện ở trang chi tiết tour với họ tên viết tắt; người dùng sửa hoặc xóa được đánh giá của mình sau đó.

![Đánh giá chuyến đi](images/huong-dan/danh-gia.png)

### 1.7 Chức năng khác

- **Thông báo:** biểu tượng chuông trên thanh điều hướng báo khi đơn được xác nhận, đã ghi nhận thanh toán, sắp hết hạn thanh toán, bị hủy, hoặc chuyến đi hoàn tất mời đánh giá; số đỏ là thông báo chưa đọc, bấm vào thông báo để mở đơn.
- **Tour yêu thích:** xem lại các tour đã lưu ở mục **Yêu thích** trên thanh điều hướng hoặc **Tour yêu thích** trong menu tài khoản.
- **Hồ sơ cá nhân** (trong menu tài khoản): sửa họ tên, số điện thoại, địa chỉ, đổi mật khẩu và xem chuyến đi sắp tới.
- **Yêu cầu tư vấn:** gửi câu hỏi ở trang **Liên hệ** hoặc ngay trong trang chi tiết tour; nhân viên sẽ gọi lại.

## 2. Nhân viên

### 2.1 Tìm đơn cần xử lý

Trang **Đơn đặt tour** chia các thẻ theo trạng thái (chờ xác nhận, đã xác nhận, hoàn tất, đã hủy) kèm số lượng. Tìm theo mã đơn, tên hoặc số điện thoại người dùng; lọc theo trạng thái thanh toán và khoảng ngày khởi hành. Đơn sắp tới hạn hoặc quá hạn thanh toán có nhãn nhắc để gọi cho người dùng. Bấm **Xem** để mở đơn. Chuông thông báo ở góc trên báo đơn mới chờ xác nhận và lịch khởi hành bị hủy có đơn cần gọi khách.

![Danh sách đơn của nhân viên](images/huong-dan/nv-danh-sach-don.png)

### 2.2 Xác nhận đơn

1. Mở đơn **Chờ xác nhận**, gọi cho người dùng bằng nút **Gọi** hoặc **Zalo** trong khung Khách hàng.
2. Khi người dùng đồng ý thông tin, bấm **Xác nhận đơn**. Hộp thoại nhắc lại các thông tin cần kiểm tra với người dùng và thông tin chuyển khoản để đọc cho người dùng.
3. Bấm **Xác nhận đơn** trong hộp thoại. Sau khi xác nhận, người dùng không tự hủy đơn trên website được nữa.

### 2.3 Ghi nhận thanh toán

Mỗi lần người dùng trả tiền (tiền mặt hoặc đã kiểm tra thấy tiền chuyển khoản về tài khoản), ở khung **Ghi nhận khoản tiền vừa thu** bên phải: chọn phương thức, nhập số tiền rồi bấm **Ghi nhận thanh toán**. Hệ thống không cho nhập quá số còn phải thu và tự chuyển đơn sang **Đã đặt cọc** hoặc **Đã thanh toán**. Các lần thu được liệt kê ở mục **Phiếu thu**.

![Chi tiết đơn của nhân viên](images/huong-dan/nv-chi-tiet-don.png)

### 2.4 Hoàn tất hoặc hủy đơn

- **Hoàn tất:** bấm được sau ngày về của chuyến đi và khi người dùng đã thanh toán đủ; nếu chưa đủ điều kiện, nút bị làm mờ kèm lời giải thích.
- **Hủy đơn:** hộp thoại hiện phí hủy và số tiền cần hoàn cho người dùng theo chính sách. Đơn đã hủy không khôi phục được; số chỗ của đơn được trả lại cho lịch khởi hành.
- Đơn quá hạn đặt cọc hoặc quá hạn thanh toán đủ được hệ thống tự hủy (người hủy ghi là **Hệ thống**, kèm lý do); thanh toán qua VNPay được ghi phiếu thu tự động, nhân viên không cần nhập.

### 2.5 Yêu cầu tư vấn

Trang **Yêu cầu tư vấn** liệt kê câu hỏi người dùng gửi; số đỏ cạnh mục này trên menu là số yêu cầu mới, và mỗi yêu cầu mới cũng được gửi email về hộp thư nhận báo. Sau khi gọi lại cho người dùng, bấm **Cập nhật** để chuyển trạng thái (mới, đang xử lý, đã xử lý) và ghi chú nội bộ.

## 3. Quản trị viên

Quản trị viên dùng được mọi chức năng của nhân viên (mục 2) và có thêm các mục dưới đây.

### 3.1 Xem thống kê

Trang **Tổng quan** hiện doanh thu đã thu, số tiền còn phải thu, số đơn, số khách hàng, số tour đang hiện; biểu đồ doanh thu 12 tháng (chọn năm ở góc phải) và bảng doanh thu theo tour (chọn tháng này, năm nay, toàn bộ hoặc khoảng ngày tùy ý). Doanh thu là tiền đã thu thật, tính theo tháng của ngày khởi hành.

![Trang tổng quan](images/huong-dan/qt-tong-quan.png)

### 3.2 Quản lý tour

Trang **Tour** cho tìm theo tên hoặc mã tour, lọc theo loại tour, điểm đến, trạng thái. Bấm **Thêm tour** để tạo tour mới, **Sửa** để chỉnh tour; tour chỉ xóa được khi chưa có lịch khởi hành, nếu không thì ẩn tour đi.

![Danh sách tour](images/huong-dan/qt-danh-sach-tour.png)

Trang thêm, sửa tour:

1. Thẻ **Thông tin tour**: nhập tên, loại tour, điểm đến, điểm khởi hành, phương tiện, số ngày, số đêm, giá mỗi khách, mô tả và lịch trình từng ngày; đánh dấu **Hiển thị trên website** nếu muốn người dùng thấy tour.
2. Bấm **Thêm tour** (tour mới) hoặc **Lưu thay đổi**.
3. Sau khi lưu, khung **Ảnh tour** cho kéo thả hoặc chọn nhiều ảnh (JPG, PNG, WEBP, tối đa 5 MB mỗi ảnh); bấm biểu tượng ngôi sao để chọn ảnh đại diện.
4. Thẻ **Lịch khởi hành**: bấm **Thêm lịch khởi hành**, chọn ngày và tổng số chỗ. Lịch đã có người dùng đặt thì không đổi ngày và không xóa được, tổng số chỗ không được nhỏ hơn số chỗ đã đặt; muốn ngừng thì bấm **Hủy lịch**: đơn đang chờ xác nhận của lịch đó được hệ thống hủy luôn, đơn đã xác nhận thì nhân viên nhận thông báo để gọi khách hủy và hoàn tiền.

![Sửa tour](images/huong-dan/qt-sua-tour.png)

### 3.3 Danh mục, đánh giá, tài khoản

- **Loại tour:** thêm, sửa loại tour, điểm đến và điểm khởi hành (ba thẻ trong cùng trang).
- **Đánh giá:** lọc theo tour, số sao, trạng thái; bấm **Ẩn** để ẩn đánh giá không phù hợp, **Hiện** để hiện lại. Quản trị viên không sửa được nội dung người dùng viết.
- **Khách hàng:** xem số đơn của từng người dùng, bấm **Khóa** hoặc **Mở khóa** tài khoản. Tài khoản bị khóa không đăng nhập được và bị đăng xuất ngay.
- **Nhân viên:** bấm **Thêm nhân viên** để tạo tài khoản nhân viên, khóa hoặc mở khóa như khách hàng.

![Quản lý khách hàng](images/huong-dan/qt-khach-hang.png)
