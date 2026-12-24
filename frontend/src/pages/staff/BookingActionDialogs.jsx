import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays, faCircleCheck, faPhone, faUserGroup } from '@fortawesome/free-solid-svg-icons';
import Modal from '../../components/Modal/Modal.jsx';
import TourImage from '../../components/TourImage/TourImage.jsx';
import CancellationEstimate from '../../components/CancellationEstimate/CancellationEstimate.jsx';
import bookingPolicy from '../../config/bookingPolicy.js';
import siteInfo from '../../config/siteInfo.js';
import { SELLING_STATUSES } from '../admin/tour/departureStatus.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import { addDays, formatDateOnly, formatPrice, formatWeekday } from '../../utils/format.js';
import './BookingActionDialogs.css';

const OrderCard = ({ booking, code }) => {
  const returnDate = addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1);
  return (
    <div className="action-order">
      <span className="action-order__image">
        <TourImage src={toAssetUrl(booking.anh_dai_dien)} alt="" />
      </span>
      <div className="action-order__info">
        <span className="action-order__code">Đơn {code}</span>
        <p className="action-order__tour">{booking.ten_tour}</p>
        <p className="action-order__meta">
          <span>
            <FontAwesomeIcon icon={faCalendarDays} />
            {formatDateOnly(booking.ngay_khoi_hanh)}
            {booking.so_ngay > 1 && ` → ${formatDateOnly(returnDate)}`}
          </span>
          <span>
            <FontAwesomeIcon icon={faUserGroup} />
            {booking.so_luong_khach} khách
          </span>
        </p>
      </div>
      <div className="action-order__total">
        <span>Tổng tiền</span>
        <strong>{formatPrice(booking.tong_tien)}</strong>
      </div>
    </div>
  );
};

// Khung chung: tóm tắt đơn ở đầu để nhân viên chắc đang thao tác đúng đơn, nội dung chia từng phần có tiêu đề
const ActionDialog = ({ open, title, booking, code, confirmLabel, danger, isProcessing, onConfirm, onClose, children }) => (
  <Modal
    open={open}
    title={title}
    onClose={onClose}
    closeDisabled={isProcessing}
    footer={
      <>
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={isProcessing} data-autofocus>
          {danger ? 'Giữ đơn' : 'Quay lại'}
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`}
          onClick={onConfirm}
          disabled={isProcessing}
        >
          {isProcessing ? 'Đang xử lý...' : confirmLabel}
        </button>
      </>
    }
  >
    <div className="action-dialog">
      <OrderCard booking={booking} code={code} />
      {children}
    </div>
  </Modal>
);

const Rows = ({ rows }) => (
  <dl className="action-rows">
    {rows.map(([label, value, sub]) => (
      <div key={label}>
        <dt>{label}</dt>
        <dd>
          {value}
          {sub && <span>{sub}</span>}
        </dd>
      </div>
    ))}
  </dl>
);

// paymentGuide: { deposit, depositDeadline, deadline }; deposit null khi đơn sát ngày, chỉ cần báo hạn trả đủ
export const ConfirmBookingDialog = ({ booking, code, paymentGuide, ...props }) => (
  <ActionDialog {...props} title="Xác nhận đơn" booking={booking} code={code} confirmLabel="Xác nhận đơn">
    <p className="action-dialog__lead">Chỉ xác nhận sau khi đã gọi cho khách và khách đồng ý các thông tin dưới đây.</p>

    <section className="action-section">
      <h3 className="action-section__title">Kiểm tra với khách</h3>
      <Rows
        rows={[
          ['Ngày đi', `${formatWeekday(booking.ngay_khoi_hanh)}, ${formatDateOnly(booking.ngay_khoi_hanh)}`],
          ['Số khách', `${booking.so_luong_khach} khách`],
          [
            'Người liên hệ',
            booking.ho_ten_lien_he,
            <a key="phone" href={`tel:${booking.so_dien_thoai_lien_he}`}>
              <FontAwesomeIcon icon={faPhone} />
              {booking.so_dien_thoai_lien_he}
            </a>,
          ],
        ]}
      />
    </section>

    <section className="action-section">
      <h3 className="action-section__title">Hướng dẫn khách thanh toán ({booking.phuong_thuc_thanh_toan.toLowerCase()})</h3>
      <Rows
        rows={[
          ...(paymentGuide.deposit
            ? [
                [
                  `Cọc ít nhất ${bookingPolicy.depositPercent}%`,
                  formatPrice(paymentGuide.deposit),
                  `chậm nhất ngày ${formatDateOnly(paymentGuide.depositDeadline)}`,
                ],
              ]
            : []),
          ['Thanh toán đủ', formatPrice(booking.tong_tien), `chậm nhất ngày ${formatDateOnly(paymentGuide.deadline)}`],
          [
            'Chuyển khoản',
            `${siteInfo.bankAccount.bankShortName} ${siteInfo.bankAccount.accountNumber}`,
            <>
              {siteInfo.bankAccount.accountName}, nội dung <span className="action-rows__nowrap">{code}</span>
            </>,
          ],
        ]}
      />
      <p className="action-dialog__note">
        Mã QR (điền sẵn số tiền, nội dung) và nút thanh toán VNPay hiện trong chi tiết đơn của khách ngay khi đơn được xác nhận. Khoản trả qua VNPay tự ghi phiếu thu.
      </p>
    </section>

    <p className="action-dialog__note">Sau khi xác nhận, khách không tự hủy đơn trên website được nữa.</p>
  </ActionDialog>
);

export const CompleteBookingDialog = ({ booking, code, returnDate, paymentCount, ...props }) => (
  <ActionDialog {...props} title="Hoàn tất đơn" booking={booking} code={code} confirmLabel="Hoàn tất đơn">
    <ul className="action-checks">
      <li>
        <FontAwesomeIcon icon={faCircleCheck} />
        Chuyến đi đã kết thúc ngày {formatDateOnly(returnDate)}
      </li>
      <li>
        <FontAwesomeIcon icon={faCircleCheck} />
        Đã thu đủ {formatPrice(booking.tong_tien)} qua {paymentCount} phiếu thu
      </li>
    </ul>
    <p className="action-dialog__note">
      Đơn hoàn tất không đổi được trạng thái nữa. Khách sẽ đánh giá được tour từ mục Đơn của tôi.
    </p>
  </ActionDialog>
);

export const CancelBookingDialog = ({ booking, code, paid, today, ...props }) => {
  const isConfirmed = booking.trang_thai_don === 'da_xac_nhan';
  return (
    <ActionDialog {...props} title="Hủy đơn" booking={booking} code={code} confirmLabel="Hủy đơn" danger>
      <section className="action-section">
        <h3 className="action-section__title">Sau khi hủy</h3>
        <ul className="action-list">
          {SELLING_STATUSES.includes(booking.trang_thai_lich) && (
            <li>
              {booking.so_luong_khach} chỗ được trả lại cho lịch khởi hành {formatDateOnly(booking.ngay_khoi_hanh)}.
            </li>
          )}
          {isConfirmed ? (
            <li>
              Phiếu thu đã có được giữ nguyên làm lịch sử. Tiền hoàn (nếu có) chuyển khoản cho khách trong{' '}
              {bookingPolicy.refundWorkingDays} ngày làm việc, làm ngoài hệ thống.
            </li>
          ) : (
            <li>Đơn chưa xác nhận nên không tính phí hủy.</li>
          )}
          <li>Khách nhận email báo hủy (gửi tới email tài khoản đặt tour).</li>
          <li>Đơn đã hủy không khôi phục được.</li>
        </ul>
      </section>
      {isConfirmed && <CancellationEstimate booking={booking} paid={paid} today={today} title="Báo khách trước khi hủy" />}
    </ActionDialog>
  );
};
