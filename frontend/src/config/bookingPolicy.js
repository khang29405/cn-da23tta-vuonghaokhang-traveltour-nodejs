import policy from '../../../shared/bookingPolicy.json';

// Các con số chính sách nằm ở shared/bookingPolicy.json, backend đọc cùng file đó (tự hủy đơn quá hạn, tính tiền VNPay).
// Đổi số ở file chung thì trang /chinh-sach, chi tiết đơn, trang xử lý đơn và tác vụ tự động cùng đổi theo.
// reminderDays: trang nhân viên đánh dấu "Sắp tới hạn"; reminderEmailDaysBefore: backend gửi email nhắc trước hạn bấy nhiêu ngày
export const POLICY_PATH = '/chinh-sach';

// JSON không ghi được -Infinity: mức phí cuối để minDays null, đổi lại ở đây để mọi chỗ so sánh daysLeft >= minDays giữ nguyên.
// Danh sách xếp theo minDays giảm dần, lấy mức đầu tiên có số ngày còn lại >= minDays
const bookingPolicy = {
  ...policy,
  cancellationFees: policy.cancellationFees.map((level) => ({ ...level, minDays: level.minDays ?? -Infinity })),
};

export default bookingPolicy;
