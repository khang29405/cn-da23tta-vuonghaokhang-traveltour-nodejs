import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faBan,
  faBus,
  faCalendarCheck,
  faCalendarDays,
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faCommentDots,
  faEnvelope,
  faFlag,
  faFlagCheckered,
  faLocationDot,
  faPhone,
  faRotateRight,
  faTicket,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import TourImage from '../../components/TourImage/TourImage.jsx';
import BookingProgress from '../customer/BookingProgress.jsx';
import { CancelBookingDialog, CompleteBookingDialog, ConfirmBookingDialog } from './BookingActionDialogs.jsx';
import PaymentForm from './PaymentForm.jsx';
import PaymentReminderBadge from './PaymentReminderBadge.jsx';
import {
  addBookingPayment,
  cancelBooking,
  completeBooking,
  confirmBooking,
  getManageBooking,
} from '../../api/manageBookingApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { notifyNotificationsChanged } from '../../hooks/useUnreadNotificationCount.js';
import { BOOKING_STATUS, CANCELLED_BY, PAYMENT_STATUS } from '../../config/booking.js';
import bookingPolicy from '../../config/bookingPolicy.js';
import { DEPARTURE_STATUS, SELLING_STATUSES } from '../admin/tour/departureStatus.js';
import {
  getCancellationEstimate,
  getDepositDeadline,
  getMinimumDeposit,
  getPaymentDeadline,
  getPaymentReminder,
  isLateBooking,
} from '../../utils/bookingPolicy.js';
import { CancellationSettlement } from '../../components/CancellationEstimate/CancellationEstimate.jsx';
import { toAssetUrl } from '../../utils/assetUrl.js';
import {
  addDays,
  daysBetween,
  formatBookingCode,
  formatDateOnly,
  formatDateTime,
  formatDuration,
  formatPrice,
  formatTourCode,
  formatWeekday,
  toDateInputValue,
} from '../../utils/format.js';
import './ManageBookingDetailPage.css';

const ACTION_REQUESTS = { confirm: confirmBooking, complete: completeBooking, cancel: cancelBooking };

// Lịch đã khởi hành thì backend không trả chỗ (Bước 23), nên chỉ báo trả chỗ khi lịch còn đang bán
const getActionMessage = (action, booking) => {
  if (action === 'confirm') return 'Đã xác nhận đơn.';
  if (action === 'complete') return 'Đơn đã chuyển sang hoàn tất.';
  return SELLING_STATUSES.includes(booking.trang_thai_lich)
    ? `Đã hủy đơn, ${booking.so_luong_khach} chỗ đã được trả lại cho lịch khởi hành.`
    : 'Đã hủy đơn.';
};

// Giống backend: lý do không xác nhận/hoàn tất được thì hiện sẵn, backend vẫn kiểm tra lại khi bấm
const getConfirmBlocker = (booking, today) => {
  if (booking.trang_thai_lich === 'da_huy') return 'Lịch khởi hành đã bị hủy, hãy hủy đơn và báo khách.';
  if (booking.ngay_khoi_hanh < today) return 'Đã qua ngày khởi hành, hãy hủy đơn và báo khách.';
  return '';
};

const getCompleteBlocker = (returnDate, remaining, today) => {
  if (returnDate >= today) return `Chuyển sang hoàn tất được sau ngày về ${formatDateOnly(returnDate)}.`;
  if (remaining > 0) return `Còn thiếu ${formatPrice(remaining)}, ghi nhận đủ thanh toán trước khi hoàn tất.`;
  return '';
};

const describeCountdown = (daysLeft) => {
  if (daysLeft > 1) return `Còn ${daysLeft} ngày`;
  if (daysLeft === 1) return 'Ngày mai';
  if (daysLeft === 0) return 'Hôm nay';
  return 'Đã khởi hành';
};

const Fact = ({ icon, label, wide = false, children }) => (
  <div className={`detail-fact${wide ? ' detail-fact--wide' : ''}`}>
    <span className="detail-fact__icon" aria-hidden="true">
      <FontAwesomeIcon icon={icon} />
    </span>
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  </div>
);

const ManageBookingDetailPage = () => {
  const { bookingId } = useParams();
  const { state } = useLocation();
  // Quay về danh sách đúng tab, bộ lọc, trang đang xem trước khi mở đơn
  const backTo = { pathname: '..', search: state?.listSearch ? `?${state.listSearch}` : '' };

  const [booking, setBooking] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [isNotFound, setIsNotFound] = useState(false);
  const [notice, setNotice] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [today] = useState(() => toDateInputValue(new Date()));

  const loadBooking = useCallback(async () => {
    setLoadError('');
    try {
      setBooking(await getManageBooking(bookingId));
    } catch (error) {
      if ([400, 404].includes(error.response?.status)) setIsNotFound(true);
      else setLoadError(getErrorMessage(error));
    }
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const runAction = async (action) => {
    setIsProcessing(true);
    try {
      const updated = await ACTION_REQUESTS[action](booking.ma_don);
      setBooking(updated);
      setNotice({ type: 'success', text: getActionMessage(action, updated) });
      // Xác nhận, hủy đơn thì thông báo "đơn mới", "lịch bị hủy" của đơn thành đã đọc
      notifyNotificationsChanged();
    } catch (error) {
      // Thường do nhân viên khác vừa xử lý đơn: báo lý do rồi tải lại để thấy trạng thái mới
      setNotice({ type: 'error', text: getErrorMessage(error) });
      loadBooking();
    } finally {
      setIsProcessing(false);
      setDialog(null);
    }
  };

  const handleAddPayment = async (payload) => {
    setIsPaying(true);
    try {
      setBooking(await addBookingPayment(booking.ma_don, payload));
      setNotice({ type: 'success', text: `Đã ghi nhận ${formatPrice(payload.so_tien)} (${payload.phuong_thuc}).` });
      return true;
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error) });
      loadBooking();
      return false;
    } finally {
      setIsPaying(false);
    }
  };

  const backLink = (
    <Link to={backTo} relative="path" className="manage-detail__back">
      <FontAwesomeIcon icon={faArrowLeft} />
      Đơn đặt tour
    </Link>
  );

  if (isNotFound) {
    return (
      <>
        {backLink}
        <p className="manage-detail__message">Không tìm thấy đơn đặt tour này.</p>
      </>
    );
  }

  if (loadError) {
    return (
      <>
        {backLink}
        <div className="alert alert--error alert--retry" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không tải được đơn đặt tour. {loadError}</span>
          <button type="button" className="btn btn--outline btn--sm" onClick={loadBooking}>
            <FontAwesomeIcon icon={faRotateRight} />
            Thử lại
          </button>
        </div>
      </>
    );
  }

  if (!booking) {
    return (
      <>
        {backLink}
        <p className="manage-detail__message">Đang tải đơn đặt tour...</p>
      </>
    );
  }

  const code = formatBookingCode(booking.ma_don, booking.ngay_dat);
  const status = booking.trang_thai_don;
  const isPending = status === 'cho_xac_nhan';
  const isConfirmed = status === 'da_xac_nhan';
  const isCancelled = status === 'da_huy';
  const paid = booking.tong_da_thu;
  const remaining = booking.tong_tien - paid;
  const paidPercent = Math.min(100, Math.round((paid / booking.tong_tien) * 100));
  const returnDate = addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1);
  const minimumDeposit = getMinimumDeposit(booking.tong_tien);
  const deadline = getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat);
  const reminder = getPaymentReminder(booking, today);
  // Hạn cọc tính từ hôm nay (ngày bấm xác nhận) để nhân viên đọc cho khách, khớp hạn hệ thống dùng để tự hủy đơn chưa cọc.
  // Đơn sát ngày (hạn cọc không sớm hơn hạn trả đủ) thì chỉ cần báo hạn thanh toán đủ
  const lateBooking = isLateBooking(booking.ngay_khoi_hanh, booking.ngay_dat);
  const depositDeadline = addDays(today, bookingPolicy.depositDays);
  const confirmedDepositDeadline = isConfirmed ? getDepositDeadline(booking) : null;
  const paymentGuide = {
    deposit: depositDeadline < deadline && !lateBooking ? minimumDeposit : null,
    depositDeadline,
    deadline,
  };
  const confirmBlocker = isPending ? getConfirmBlocker(booking, today) : '';
  const completeBlocker = isConfirmed ? getCompleteBlocker(returnDate, remaining, today) : '';
  const actionHint = confirmBlocker || completeBlocker;
  const cancelRefund =
    isCancelled && booking.ngay_huy ? getCancellationEstimate(booking, paid, booking.ngay_huy.slice(0, 10)).refund : 0;
  const contactPhone = booking.so_dien_thoai_lien_he.replace(/\s/g, '');

  const quickAmounts = [
    ...(paid < minimumDeposit && !lateBooking
      ? [{ label: `Cọc ${bookingPolicy.depositPercent}%`, value: minimumDeposit - paid }]
      : []),
    { label: 'Số còn lại', value: remaining },
  ];

  const dialogProps = {
    booking,
    code,
    isProcessing,
    onClose: () => setDialog(null),
  };

  return (
    <>
      {backLink}
      <div className="manage-detail__layout">
        <div className="manage-detail__main">
          <section className="detail-hero">
            <div className="detail-hero__top">
              <span className="detail-hero__image">
                <TourImage src={toAssetUrl(booking.anh_dai_dien)} alt="" />
              </span>
              <div className="detail-hero__heading">
                <div className="detail-hero__title-row">
                  <h1 className="detail-hero__title">Đơn {code}</h1>
                  <StatusBadge statusMap={BOOKING_STATUS} value={status} />
                </div>
                <a href={`/tour/${booking.ma_tour}`} target="_blank" rel="noreferrer" className="detail-hero__tour">
                  {booking.ten_tour}
                  <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                </a>
                <p className="detail-hero__meta">
                  {formatTourCode(booking.ma_tour)} · Đặt lúc {formatDateTime(booking.ngay_dat)}
                  {booking.ngay_xac_nhan && ` · Xác nhận lúc ${formatDateTime(booking.ngay_xac_nhan)}`} · Nhân viên xử lý:{' '}
                  {booking.ten_nhan_vien ?? 'chưa có'}
                </p>
              </div>

              {(isPending || isConfirmed) && (
                <div className="detail-hero__actions">
                  <button
                    type="button"
                    className="btn btn--outline detail-hero__cancel"
                    onClick={() => setDialog('cancel')}
                    disabled={isProcessing}
                  >
                    <FontAwesomeIcon icon={faBan} />
                    Hủy đơn
                  </button>
                  {isPending && (
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => setDialog('confirm')}
                      disabled={isProcessing || Boolean(confirmBlocker)}
                    >
                      <FontAwesomeIcon icon={faCircleCheck} />
                      Xác nhận đơn
                    </button>
                  )}
                  {isConfirmed && (
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => setDialog('complete')}
                      disabled={isProcessing || Boolean(completeBlocker)}
                    >
                      <FontAwesomeIcon icon={faFlagCheckered} />
                      Hoàn tất
                    </button>
                  )}
                </div>
              )}
            </div>

            <dl className="detail-stats">
              <div>
                <dt>Ngày khởi hành</dt>
                <dd>{formatDateOnly(booking.ngay_khoi_hanh)}</dd>
                <dd className="detail-stats__sub">{describeCountdown(daysBetween(today, booking.ngay_khoi_hanh))}</dd>
              </div>
              <div>
                <dt>Số khách</dt>
                <dd>{booking.so_luong_khach} khách</dd>
                <dd className="detail-stats__sub">× {formatPrice(booking.don_gia)}</dd>
              </div>
              <div>
                <dt>Tổng tiền</dt>
                <dd className="detail-stats__money">{formatPrice(booking.tong_tien)}</dd>
                <dd className="detail-stats__sub">Khách chọn {booking.phuong_thuc_thanh_toan.toLowerCase()}</dd>
              </div>
              <div>
                <dt>Đã thu</dt>
                <dd>{formatPrice(paid)}</dd>
                <dd className="detail-stats__sub">{paidPercent}% tổng tiền</dd>
              </div>
            </dl>

            {isCancelled ? (
              <p className="detail-hero__cancelled">
                <FontAwesomeIcon icon={faBan} />
                <span>
                  Đơn đã hủy{booking.ngay_huy && ` lúc ${formatDateTime(booking.ngay_huy)}`}
                  {CANCELLED_BY[booking.nguoi_huy] && ` · ${CANCELLED_BY[booking.nguoi_huy].staffLabel}`}
                  {booking.ly_do_huy && `: ${booking.ly_do_huy}`}.
                </span>
              </p>
            ) : (
              <div className="detail-hero__progress">
                <BookingProgress status={status} paymentStatus={booking.trang_thai_thanh_toan} />
              </div>
            )}
          </section>
          {(actionHint || notice) && (
            <div className="manage-detail__alerts">
              {actionHint && (
                <p className="alert alert--warning">
                  <FontAwesomeIcon icon={faTriangleExclamation} />
                  {actionHint}
                </p>
              )}
              {notice && (
                <p
                  className={`alert alert--${notice.type}`}
                  role={notice.type === 'error' ? 'alert' : 'status'}
                >
                  <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faCircleCheck} />
                  {notice.text}
                </p>
              )}
            </div>
          )}
          <section className="manage-panel">
            <h2 className="manage-panel__title">Khách hàng</h2>
            <div className="customer-card">
              <div className="customer-card__contact">
                <p className="customer-card__label">Người liên hệ</p>
                <p className="customer-card__name">{booking.ho_ten_lien_he}</p>
                <p className="customer-card__phone">{booking.so_dien_thoai_lien_he}</p>
              </div>
              <div className="customer-card__actions">
                <a href={`tel:${contactPhone}`} className="btn btn--primary">
                  <FontAwesomeIcon icon={faPhone} />
                  Gọi
                </a>
                <a href={`https://zalo.me/${contactPhone}`} target="_blank" rel="noreferrer" className="btn btn--outline">
                  <FontAwesomeIcon icon={faCommentDots} />
                  Zalo
                </a>
              </div>
            </div>
            <dl className="manage-detail__rows">
              <div>
                <dt>Tài khoản đặt</dt>
                <dd>{booking.ten_khach_hang}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${booking.email_khach_hang}`}>
                    <FontAwesomeIcon icon={faEnvelope} />
                    {booking.email_khach_hang}
                  </a>
                </dd>
              </div>
              {booking.so_dien_thoai_khach_hang && (
                <div>
                  <dt>SĐT tài khoản</dt>
                  <dd>{booking.so_dien_thoai_khach_hang}</dd>
                </div>
              )}
            </dl>
            {booking.ghi_chu && (
              <div className="manage-detail__note">
                <p className="manage-detail__note-label">Ghi chú của khách</p>
                <p>{booking.ghi_chu}</p>
              </div>
            )}
          </section>

          <section className="manage-panel">
            <h2 className="manage-panel__title">Chuyến đi</h2>
            <dl className="detail-facts">
              <Fact icon={faCalendarDays} label="Ngày đi">
                {formatWeekday(booking.ngay_khoi_hanh)}, {formatDateOnly(booking.ngay_khoi_hanh)}
              </Fact>
              <Fact icon={faCalendarCheck} label="Ngày về">
                {formatWeekday(returnDate)}, {formatDateOnly(returnDate)}
              </Fact>
              <Fact icon={faClock} label="Thời gian">
                {formatDuration(booking.so_ngay, booking.so_dem)}
              </Fact>
              <Fact icon={faLocationDot} label="Khởi hành từ">
                {booking.ten_diem_khoi_hanh}
              </Fact>
              <Fact icon={faFlag} label="Điểm đến">
                {booking.ten_diem_den}
              </Fact>
              <Fact icon={faBus} label="Phương tiện">
                {booking.ten_phuong_tien}
              </Fact>
              <Fact icon={faTicket} label="Lịch khởi hành" wide>
                <span className="manage-detail__inline">
                  <StatusBadge statusMap={DEPARTURE_STATUS} value={booking.trang_thai_lich} />
                  còn {booking.so_cho_con_lai}/{booking.tong_so_cho} chỗ
                </span>
              </Fact>
            </dl>
          </section>
        </div>

        <aside className="manage-panel manage-pay" aria-label="Thanh toán">
          <div className="manage-pay__head">
            <h2 className="manage-panel__title">Thanh toán</h2>
            <StatusBadge statusMap={PAYMENT_STATUS} value={booking.trang_thai_thanh_toan} />
          </div>

          {/* Đơn đã hủy: số quan trọng nhất là tiền phải hoàn cho khách (tính theo ngày hủy) */}
          <div className="manage-pay__summary">
            <span>{isCancelled ? 'Tiền hoàn cho khách' : 'Còn phải thu'}</span>
            <strong>{formatPrice(isCancelled ? cancelRefund : remaining)}</strong>
          </div>
          {isCancelled && booking.ngay_huy && <CancellationSettlement booking={booking} paid={paid} forStaff />}
          {/* Vạch mốc cọc tối thiểu trên thanh đã thu, nhìn là biết khách đã cọc đủ chưa */}
          {!isCancelled && (
            <div className="manage-pay__bar-wrap">
              <div
                className="manage-pay__bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={paidPercent}
                aria-label="Tỷ lệ đã thu"
              >
                <span style={{ width: `${paidPercent}%` }} />
              </div>
              <span className="manage-pay__marker" style={{ left: `${bookingPolicy.depositPercent}%` }} aria-hidden="true" />
              <span className="manage-pay__marker-label" style={{ left: `${bookingPolicy.depositPercent}%` }}>
                Cọc {bookingPolicy.depositPercent}%
              </span>
            </div>
          )}

          {(isPending || (isConfirmed && remaining > 0)) && (
            <ul className="manage-pay__policy">
              {paid === 0 && !lateBooking && (
                <li>
                  <span>Cọc ít nhất</span>
                  <strong>{formatPrice(minimumDeposit)}</strong>
                  <small>
                    {confirmedDepositDeadline
                      ? `chậm nhất ${formatDateOnly(confirmedDepositDeadline)}, quá hạn hệ thống tự hủy`
                      : `trong ${bookingPolicy.depositDays} ngày kể từ khi xác nhận đơn`}
                  </small>
                </li>
              )}
              <li>
                <span>Thanh toán đủ</span>
                <strong>chậm nhất {formatDateOnly(deadline)}</strong>
                <PaymentReminderBadge reminder={reminder} />
              </li>
            </ul>
          )}

          <div className="manage-pay__receipts">
            <p className="manage-pay__subtitle">Phiếu thu ({booking.thanh_toan.length})</p>
            {booking.thanh_toan.length === 0 ? (
              <p className="manage-pay__empty">Chưa thu khoản nào.</p>
            ) : (
              <ul className="receipt-list">
                {booking.thanh_toan.map((payment) => (
                  <li key={payment.ma_thanh_toan}>
                    <span>
                      {payment.phuong_thuc}
                      <small>{formatDateTime(payment.ngay_ghi_nhan)}</small>
                      {/* Mã giao dịch để đối chiếu trên trang quản lý của VNPay khi khách hỏi hoặc cần hoàn tiền */}
                      {payment.ma_giao_dich && <small>Mã giao dịch VNPay: {payment.ma_giao_dich}</small>}
                    </span>
                    <strong>+ {formatPrice(payment.so_tien)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {isConfirmed && remaining > 0 && (
            <PaymentForm
              key={paid}
              defaultMethod={booking.phuong_thuc_thanh_toan}
              remaining={remaining}
              quickAmounts={quickAmounts}
              isSubmitting={isPaying}
              onSubmit={handleAddPayment}
            />
          )}
          {isPending && <p className="manage-pay__empty">Xác nhận đơn trước khi ghi nhận thanh toán.</p>}
        </aside>
      </div>

      <ConfirmBookingDialog
        {...dialogProps}
        open={dialog === 'confirm'}
        paymentGuide={paymentGuide}
        onConfirm={() => runAction('confirm')}
      />
      <CompleteBookingDialog
        {...dialogProps}
        open={dialog === 'complete'}
        returnDate={returnDate}
        paymentCount={booking.thanh_toan.length}
        onConfirm={() => runAction('complete')}
      />
      <CancelBookingDialog
        {...dialogProps}
        open={dialog === 'cancel'}
        paid={paid}
        today={today}
        onConfirm={() => runAction('cancel')}
      />
    </>
  );
};

export default ManageBookingDetailPage;
