import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays, faCommentDots, faPhone, faUserGroup } from '@fortawesome/free-solid-svg-icons';
import Modal from '../../components/Modal/Modal.jsx';
import PolicyLink from '../../components/PolicyLink/PolicyLink.jsx';
import TourImage from '../../components/TourImage/TourImage.jsx';
import CancellationEstimate from '../../components/CancellationEstimate/CancellationEstimate.jsx';
import siteInfo from '../../config/siteInfo.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import { addDays, formatDateOnly, formatPrice } from '../../utils/format.js';
import './CancelBookingDialog.css';

const OrderSummary = ({ booking, bookingCode }) => {
  const returnDate = booking.so_ngay > 1 ? addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1) : null;
  return (
    <div className="cancel-dialog__order">
      <span className="cancel-dialog__image">
        <TourImage src={toAssetUrl(booking.anh_dai_dien)} alt="" />
      </span>
      <div className="cancel-dialog__info">
        <span className="cancel-dialog__code">Đơn {bookingCode}</span>
        <p className="cancel-dialog__tour">{booking.ten_tour}</p>
        <p className="cancel-dialog__meta">
          <span>
            <FontAwesomeIcon icon={faCalendarDays} />
            {formatDateOnly(booking.ngay_khoi_hanh)}
            {returnDate && ` → ${formatDateOnly(returnDate)}`}
          </span>
          <span>
            <FontAwesomeIcon icon={faUserGroup} />
            {booking.so_luong_khach} khách
          </span>
        </p>
      </div>
      <div className="cancel-dialog__total">
        <span>Tổng tiền</span>
        <strong>{formatPrice(booking.tong_tien)}</strong>
      </div>
    </div>
  );
};

// Khách chỉ tự hủy được đơn chờ xác nhận, lúc đó chưa có phiếu thu nào nên hủy là miễn phí
const CancelBookingDialog = ({ open, booking, bookingCode, isProcessing, onConfirm, onClose }) => (
  <Modal
    open={open}
    title="Hủy đơn đặt tour"
    onClose={onClose}
    closeDisabled={isProcessing}
    footer={
      <>
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={isProcessing} data-autofocus>
          Giữ đơn
        </button>
        <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={isProcessing}>
          {isProcessing ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
        </button>
      </>
    }
  >
    <div className="cancel-dialog">
      <OrderSummary booking={booking} bookingCode={bookingCode} />
      <p className="cancel-dialog__heading">Khi hủy đơn này</p>
      <ul className="cancel-dialog__list">
        <li>
          <strong>{booking.so_luong_khach} chỗ</strong> đang giữ được trả lại cho lịch khởi hành{' '}
          {formatDateOnly(booking.ngay_khoi_hanh)} để khách khác đặt.
        </li>
        <li>
          Đơn chưa được xác nhận nên được hủy miễn phí, theo <PolicyLink>Chính sách hủy tour</PolicyLink>.
        </li>
        <li>
          <strong>Đơn đã hủy không khôi phục được.</strong> Muốn đi lại, bạn cần đặt đơn mới.
        </li>
      </ul>
    </div>
  </Modal>
);

// Đơn đã xác nhận: khách không tự hủy (có thể đã thu tiền, có phí hủy) nên chỉ hướng dẫn các bước nhờ nhân viên hủy,
// kèm phí hủy và hoàn dự kiến nếu hủy hôm nay để khách biết trước khi gọi
export const CancelRequestDialog = ({ open, booking, bookingCode, paid, today, onClose }) => (
  <Modal
    open={open}
    title="Yêu cầu hủy đơn"
    onClose={onClose}
    footer={
      <button type="button" className="btn btn--outline" onClick={onClose} data-autofocus>
        Đóng
      </button>
    }
  >
    <div className="cancel-dialog">
      <OrderSummary booking={booking} bookingCode={bookingCode} />
      <p className="cancel-dialog__lead">
        Đơn đã được nhân viên xác nhận nên không tự hủy trên website được. Để hủy đơn, bạn làm như sau:
      </p>
      <ol className="cancel-dialog__steps">
        <li>
          Gọi tổng đài hoặc nhắn Zalo, đọc mã đơn <strong>{bookingCode}</strong>.
        </li>
        <li>Nhân viên thông báo phí hủy (tính theo số ngày còn lại trước ngày khởi hành) và tiến hành hủy khi bạn đồng ý.</li>
        <li>Đơn chuyển sang “Đã hủy” trong mục Đơn của tôi. Tiền đã trả (sau khi trừ phí hủy) được hoàn qua chuyển khoản.</li>
      </ol>
      <CancellationEstimate booking={booking} paid={paid} today={today} />
      <div className="cancel-dialog__contacts">
        <a href={siteInfo.hotlineHref} className="btn btn--primary">
          <FontAwesomeIcon icon={faPhone} />
          {siteInfo.hotline}
        </a>
        <a href={siteInfo.zalo} target="_blank" rel="noreferrer" className="btn btn--outline">
          <FontAwesomeIcon icon={faCommentDots} />
          Zalo
        </a>
      </div>
      <p className="cancel-dialog__hours">Trả lời {siteInfo.workingHours}</p>
    </div>
  </Modal>
);

export default CancelBookingDialog;
