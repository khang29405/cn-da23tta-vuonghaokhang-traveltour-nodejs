// Chính sách chỉ để hiển thị và tự tính số tiền gợi ý; hệ thống không tự trừ hay hoàn tiền.
// Đổi con số ở đây thì trang /chinh-sach, chi tiết đơn của khách và trang xử lý đơn cùng đổi theo.
export const POLICY_PATH = '/chinh-sach';

const bookingPolicy = {
  depositPercent: 30,
  depositDays: 2,
  fullPaymentDaysBefore: 7,
  // Đơn đặt khi đã qua hạn trên (sát ngày đi): thanh toán đủ trong số ngày này kể từ ngày đặt
  lateBookingPaymentDays: 1,
  // Trang nhân viên đánh dấu "Sắp tới hạn" khi còn từ số ngày này trở xuống tới hạn thanh toán đủ
  reminderDays: 5,
  refundWorkingDays: 7,
  // Xếp theo minDays giảm dần: lấy mức đầu tiên có số ngày còn lại >= minDays
  cancellationFees: [
    { minDays: 15, percent: 30, label: 'Trước ngày khởi hành từ 15 ngày trở lên' },
    { minDays: 7, percent: 50, label: 'Trước ngày khởi hành từ 7 đến 14 ngày' },
    { minDays: -Infinity, percent: 100, label: 'Dưới 7 ngày hoặc không đến điểm hẹn' },
  ],
};

export default bookingPolicy;
