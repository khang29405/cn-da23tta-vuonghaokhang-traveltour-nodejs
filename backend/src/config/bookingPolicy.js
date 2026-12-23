// Các con số chính sách backend cần để tự tính số tiền thanh toán VNPay (không lấy số tiền từ client).
// Phải khớp frontend/src/config/bookingPolicy.js; Bước 46 sẽ gộp hai bên về một bộ số
const bookingPolicy = {
  depositPercent: 30,
  depositDays: 2,
  fullPaymentDaysBefore: 7,
  lateBookingPaymentDays: 1,
};

export default bookingPolicy;
