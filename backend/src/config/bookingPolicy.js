// Các con số chính sách dùng chung với frontend (shared/bookingPolicy.json): tính tiền VNPay, hạn cọc, hạn trả đủ,
// mốc gửi email nhắc. Chỉ sửa ở file chung để hai bên luôn cùng một bộ số
import bookingPolicy from '../../../shared/bookingPolicy.json' with { type: 'json' };

export default bookingPolicy;
