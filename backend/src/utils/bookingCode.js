// Mã đơn hiển thị, cùng dạng formatBookingCode ở frontend: DH + ngày đặt yyMMdd + số đơn, ví dụ DH261223-0012.
// Dùng trong nội dung VNPay và email gửi khách; CSDL vẫn chỉ lưu khóa số
export const toBookingCode = (id, bookedOn) => `DH${bookedOn.slice(2, 10).replaceAll('-', '')}-${String(id).padStart(4, '0')}`;
