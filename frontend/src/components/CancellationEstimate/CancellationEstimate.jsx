import PolicyLink from '../PolicyLink/PolicyLink.jsx';
import bookingPolicy from '../../config/bookingPolicy.js';
import { getCancellationEstimate } from '../../utils/bookingPolicy.js';
import { formatDateOnly, formatPrice } from '../../utils/format.js';
import './CancellationEstimate.css';

const NO_PAYMENT_TEXT = 'Đơn chưa có khoản thanh toán nào nên không phát sinh phí hủy và không có khoản hoàn.';
const FEE_EXCEEDS_TEXT = 'Phí hủy vượt số tiền đã thanh toán: không có khoản hoàn và không thu thêm phần chênh lệch.';

const describeDaysLeft = (daysLeft) => {
  if (daysLeft < 0) return 'Đã qua ngày khởi hành';
  if (daysLeft === 0) return 'Khởi hành hôm nay';
  return `Còn ${daysLeft} ngày trước khởi hành`;
};

const PolicyNote = ({ children }) => (
  <p className="cancel-estimate__note">
    {children && <span>{children} </span>}
    Mức phí áp dụng theo <PolicyLink>Chính sách hủy tour</PolicyLink>.
  </p>
);

const FeeRows = ({ paid, percent, fee, refund, refundLabel }) => (
  <dl className="cancel-estimate__rows">
    <div>
      <dt>Đã thanh toán</dt>
      <dd>{formatPrice(paid)}</dd>
    </div>
    <div>
      <dt>Phí hủy ({percent}% tổng tiền)</dt>
      <dd>− {formatPrice(fee)}</dd>
    </div>
    <div className="cancel-estimate__refund">
      <dt>{refundLabel}</dt>
      <dd>{formatPrice(refund)}</dd>
    </div>
  </dl>
);

// Chỉ là số dự kiến nếu hủy hôm nay, để báo khách; hệ thống không tự trừ hay hoàn tiền.
// Chưa thu khoản nào thì không hiện bảng phí: khách chỉ mất phần đã trả, hiện "phí X đ" dễ hiểu nhầm là phải đóng thêm
const CancellationEstimate = ({ booking, paid, today, title = 'Nếu hủy hôm nay' }) => {
  const { daysLeft, percent, fee, refund } = getCancellationEstimate(booking, paid, today);
  return (
    <div className="cancel-estimate">
      <p className="cancel-estimate__title">
        {title}
        <span>{describeDaysLeft(daysLeft)}</span>
      </p>
      {paid === 0 ? (
        <p>{NO_PAYMENT_TEXT}</p>
      ) : (
        <FeeRows paid={paid} percent={percent} fee={fee} refund={refund} refundLabel="Hoàn dự kiến" />
      )}
      <PolicyNote>{paid > 0 && fee > paid && FEE_EXCEEDS_TEXT}</PolicyNote>
    </div>
  );
};

// Đơn đã hủy: tính lại theo ngày hủy (ngay_huy) nên không cần lưu phí vào CSDL.
// Có phiếu thu nghĩa là đơn đã được xác nhận lúc hủy (chỉ đơn đã xác nhận mới ghi được phiếu thu)
export const CancellationSettlement = ({ booking, paid, forStaff = false }) => {
  const cancelledOn = booking.ngay_huy.slice(0, 10);
  const { daysLeft, percent, fee, refund } = getCancellationEstimate(booking, paid, cancelledOn);
  const { refundWorkingDays } = bookingPolicy;

  let note = FEE_EXCEEDS_TEXT;
  if (refund > 0) {
    note = forStaff
      ? `Hoàn tiền cho khách qua chuyển khoản trong ${refundWorkingDays} ngày làm việc kể từ ${formatDateOnly(cancelledOn)} (thực hiện ngoài hệ thống). Liên hệ khách xác nhận số tài khoản trước khi chuyển.`
      : `Khoản hoàn được chuyển khoản trong ${refundWorkingDays} ngày làm việc kể từ ${formatDateOnly(cancelledOn)}. Nhân viên sẽ liên hệ để xác nhận số tài khoản nhận tiền.`;
  }

  return (
    <div className="cancel-estimate">
      <p className="cancel-estimate__title">
        Phí hủy và hoàn tiền
        {paid > 0 && (
          <span>
            Hủy ngày {formatDateOnly(cancelledOn)} ·{' '}
            {daysLeft < 0 ? 'sau ngày khởi hành' : `trước khởi hành ${daysLeft} ngày`}
          </span>
        )}
      </p>
      {paid === 0 ? (
        <p>{NO_PAYMENT_TEXT}</p>
      ) : (
        <FeeRows paid={paid} percent={percent} fee={fee} refund={refund} refundLabel="Khoản hoàn" />
      )}
      <PolicyNote>{paid > 0 && note}</PolicyNote>
    </div>
  );
};

export default CancellationEstimate;
