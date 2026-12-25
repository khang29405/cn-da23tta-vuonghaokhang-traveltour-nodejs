import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faBan,
  faBus,
  faCalendarCheck,
  faCalendarDays,
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faCommentDots,
  faFlag,
  faLocationDot,
  faMoneyBillWave,
  faPhone,
  faReceipt,
  faRotateRight,
  faTriangleExclamation,
  faUserGroup,
  faPen,
  faTrashCan,
  faEyeSlash,
} from '@fortawesome/free-solid-svg-icons';
import TourImage from '../../components/TourImage/TourImage.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import BookingProgress from './BookingProgress.jsx';
import BankTransferPanel from './BankTransferPanel.jsx';
import CancelBookingDialog, { CancelRequestDialog } from './CancelBookingDialog.jsx';
import { CancellationSettlement } from '../../components/CancellationEstimate/CancellationEstimate.jsx';
import StarRating from '../../components/StarRating/StarRating.jsx';
import ReviewForm, { STAR_LABELS } from './ReviewForm.jsx';
import { REVIEW_MESSAGES, useReviewDelete } from './useReviewActions.jsx';
import { notifyReviewsChanged } from '../../hooks/usePendingReviews.js';
import { notifyNotificationsChanged } from '../../hooks/useUnreadNotificationCount.js';
import { cancelMyBooking, getMyBooking } from '../../api/bookingApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { BOOKING_STATUS, CANCELLED_BY, MY_BOOKINGS_PATH, PAYMENT_STATUS } from '../../config/booking.js';
import siteInfo from '../../config/siteInfo.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import {
  addDays,
  formatBookingCode,
  formatDateOnly,
  formatDateTime,
  formatDuration,
  formatPrice,
  formatWeekday,
  toDateInputValue,
} from '../../utils/format.js';
import { canPayDeposit, getDepositDeadline, getMinimumDeposit, getPaymentDeadline } from '../../utils/bookingPolicy.js';
import bookingPolicy from '../../config/bookingPolicy.js';
import PolicyLink from '../../components/PolicyLink/PolicyLink.jsx';
import './MyBookingDetailPage.css';

// Dòng ngắn dưới thanh tiến trình, nói khách đang chờ việc gì
const NEXT_STEP_TEXT = {
  cho_xac_nhan: 'Nhân viên sẽ gọi số liên hệ để xác nhận đơn và hướng dẫn thanh toán.',
  da_xac_nhan: 'Đơn đã được xác nhận. Vui lòng thanh toán qua VNPay, chuyển khoản theo thông tin bên dưới hoặc trả tại văn phòng trước hạn.',
  hoan_tat: 'Chuyến đi đã hoàn tất. Cảm ơn bạn đã đồng hành cùng chúng tôi!',
};
const FULLY_PAID_TEXT = 'Đơn đã được xác nhận và đã thanh toán đủ. Hẹn gặp bạn tại điểm hẹn vào ngày khởi hành.';
const DEPARTURE_CANCELLED_TEXT = 'Lịch khởi hành đã bị hủy, đơn đang chờ nhân viên xử lý.';

// Chỉ dùng các mốc có thời gian thật trong CSDL (đặt đơn, xác nhận, từng phiếu thu, hủy), mới nhất trước
const buildTimeline = (booking) => {
  const events = [
    {
      time: booking.ngay_dat,
      icon: faReceipt,
      tone: 'primary',
      title: `Đặt đơn, giữ ${booking.so_luong_khach} chỗ`,
      text: `Phương thức thanh toán đã chọn: ${booking.phuong_thuc_thanh_toan}`,
    },
    ...booking.thanh_toan.map((payment) => ({
      time: payment.ngay_ghi_nhan,
      icon: faMoneyBillWave,
      tone: 'success',
      title: `Ghi nhận thanh toán ${formatPrice(payment.so_tien)}`,
      // Khách cần mã giao dịch VNPay khi gọi tổng đài hỏi về khoản đã trả
      text: payment.ma_giao_dich ? `${payment.phuong_thuc} · mã giao dịch ${payment.ma_giao_dich}` : payment.phuong_thuc,
    })),
  ];
  // Đơn xác nhận trước Bước 46 không lưu ngày xác nhận nên không có mốc này
  if (booking.ngay_xac_nhan) {
    events.splice(1, 0, {
      time: booking.ngay_xac_nhan,
      icon: faCalendarCheck,
      tone: 'primary',
      title: 'Nhân viên xác nhận đơn',
      text: 'Đơn được giữ chỗ, bạn thanh toán theo hướng dẫn trong mục Thanh toán.',
    });
  }
  if (booking.ngay_huy) {
    events.push({
      time: booking.ngay_huy,
      icon: faBan,
      tone: 'muted',
      title: CANCELLED_BY[booking.nguoi_huy]?.customerLabel ?? 'Đơn đã hủy',
      text: `${booking.ly_do_huy ? `Lý do: ${booking.ly_do_huy}. ` : ''}Số chỗ đã được trả lại cho lịch khởi hành.`,
    });
  }
  // Hai mốc trùng giây thì mốc thêm sau (theo thứ tự nghiệp vụ: đặt → xác nhận → thu tiền → hủy) đứng trước
  return events
    .map((event, order) => ({ ...event, order }))
    .sort((a, b) => b.time.localeCompare(a.time) || b.order - a.order);
};

const BackLink = () => (
  <Link to={MY_BOOKINGS_PATH} className="order-detail__back">
    <FontAwesomeIcon icon={faArrowLeft} />
    Đơn của tôi
  </Link>
);

const TripFact = ({ icon, label, children, sub }) => (
  <div className="trip-fact">
    <span className="trip-fact__icon" aria-hidden="true">
      <FontAwesomeIcon icon={icon} />
    </span>
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
      {sub && <dd className="trip-fact__sub">{sub}</dd>}
    </div>
  </div>
);

const DetailSkeleton = () => (
  <div className="container order-detail" aria-busy="true" aria-label="Đang tải chi tiết đơn">
    <div className="skeleton order-detail__skeleton-line" />
    <div className="skeleton order-detail__skeleton-title" />
    <div className="order-detail__layout">
      <div className="skeleton order-detail__skeleton-block" />
      <div className="skeleton order-detail__skeleton-side" />
    </div>
  </div>
);

// Đơn hoàn tất: mời đánh giá, hoặc hiện đánh giá đã gửi kèm nút sửa/xóa
// Đơn hoàn tất: chưa đánh giá thì form hiện sẵn; đã đánh giá thì hiện đánh giá, bấm Sửa là form mở ngay trong khung
const ReviewPanel = ({ bookingId, review, isEditing, onEdit, onCancelEdit, onSaved, onDelete }) => {
  if (!review || isEditing) {
    return (
      <section className="order-panel order-review">
        <h2 className="order-panel__title">{review ? 'Sửa đánh giá' : 'Đánh giá chuyến đi'}</h2>
        {!review && (
          <p className="order-review__invite">
            Cảm ơn bạn đã đồng hành cùng chúng tôi. Đánh giá của bạn giúp những khách hàng khác chọn tour phù hợp và giúp
            chúng tôi nâng cao chất lượng dịch vụ.
          </p>
        )}
        <ReviewForm bookingId={bookingId} review={review} onCancel={review ? onCancelEdit : undefined} onSaved={onSaved} />
      </section>
    );
  }
  return (
    <section className="order-panel order-review">
      <h2 className="order-panel__title">Đánh giá chuyến đi</h2>
      <div className="order-review__head">
        <StarRating value={review.so_sao} label={`${review.so_sao} sao`} />
        <strong>{STAR_LABELS[review.so_sao]}</strong>
        <span className="order-review__date">Đánh giá lúc {formatDateTime(review.ngay_danh_gia)}</span>
      </div>
      {review.noi_dung ? (
        <p className="order-review__text">{review.noi_dung}</p>
      ) : (
        <p className="order-review__text order-review__text--empty">Bạn chưa để lại nhận xét.</p>
      )}
      {!review.trang_thai_hien_thi && (
        <p className="order-review__hidden">
          <FontAwesomeIcon icon={faEyeSlash} />
          Đánh giá này đang tạm ẩn khỏi trang tour do chưa phù hợp với quy định nội dung. Bạn có thể chỉnh sửa lại nhận
          xét.
        </p>
      )}
      <div className="order-review__actions">
        <button type="button" className="btn btn--outline btn--sm" onClick={onEdit}>
          <FontAwesomeIcon icon={faPen} />
          Sửa đánh giá
        </button>
        <button type="button" className="btn btn--outline btn--sm order-review__delete" onClick={onDelete}>
          <FontAwesomeIcon icon={faTrashCan} />
          Xóa
        </button>
      </div>
    </section>
  );
};

const MyBookingDetailPage = () => {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [isNotFound, setIsNotFound] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [notice, setNotice] = useState(null);
  const [today] = useState(() => toDateInputValue(new Date()));

  const loadBooking = useCallback(async () => {
    setError('');
    try {
      setBooking(await getMyBooking(bookingId));
    } catch (err) {
      // 404 gồm cả đơn của khách khác (backend không cho biết đơn đó có tồn tại)
      if ([400, 404].includes(err.response?.status)) setIsNotFound(true);
      else setError(getErrorMessage(err));
    }
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const [isEditingReview, setIsEditingReview] = useState(false);
  const reviewDelete = useReviewDelete((bookingIdDeleted, message) => {
    setNotice(message);
    if (bookingIdDeleted) setBooking((current) => ({ ...current, danh_gia: null }));
    else loadBooking();
    notifyReviewsChanged();
  });

  const handleReviewSaved = (review, action) => {
    setIsEditingReview(false);
    setBooking((current) => ({ ...current, danh_gia: review }));
    setNotice({ type: 'success', text: REVIEW_MESSAGES[action] });
    notifyReviewsChanged();
    // Gửi đánh giá thì backend đánh dấu đã đọc lời mời đánh giá của đơn
    notifyNotificationsChanged();
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      const updated = await cancelMyBooking(booking.ma_don);
      setBooking(updated);
      setNotice({ type: 'success', text: `Đã hủy đơn. ${updated.so_luong_khach} chỗ đã giữ được trả lại cho lịch khởi hành.` });
    } catch (err) {
      // Thường là nhân viên vừa xác nhận đơn: báo lý do rồi tải lại để trang hiện đúng trạng thái mới
      setNotice({ type: 'error', text: getErrorMessage(err) });
      loadBooking();
    } finally {
      setIsCancelling(false);
      setConfirmOpen(false);
      window.scrollTo({ top: 0 });
    }
  };

  const handlePaymentRejected = (message) => {
    setNotice({ type: 'error', text: message });
    loadBooking();
    window.scrollTo({ top: 0 });
  };

  if (isNotFound) {
    return (
      <div className="container order-detail">
        <BackLink />
        <div className="order-detail__message">
          <h1 className="order-detail__message-title">Không tìm thấy đơn đặt tour</h1>
          <p>Đơn này không tồn tại hoặc không thuộc tài khoản của bạn.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container order-detail">
        <BackLink />
        <div className="alert alert--error alert--retry order-detail__error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không tải được đơn đặt tour. {error}</span>
          <button type="button" className="btn btn--outline btn--sm" onClick={loadBooking}>
            <FontAwesomeIcon icon={faRotateRight} />
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (!booking) return <DetailSkeleton />;

  const isCancelled = booking.trang_thai_don === 'da_huy';
  // Cùng điều kiện với backend; backend vẫn kiểm tra lại vì nhân viên có thể vừa xác nhận đơn
  const canCancel = booking.trang_thai_don === 'cho_xac_nhan';
  // Đơn đã xác nhận vẫn để nút ở đúng chỗ đó, chỉ đổi thành hướng dẫn nhờ nhân viên hủy, để khách không phải đi tìm
  const needsStaffToCancel = booking.trang_thai_don === 'da_xac_nhan';
  const paid = booking.thanh_toan.reduce((sum, item) => sum + item.so_tien, 0);
  const paidPercent = Math.min(100, Math.round((paid / booking.tong_tien) * 100));
  const tourPath = `/tour/${booking.ma_tour}`;
  const bookingCode = formatBookingCode(booking.ma_don, booking.ngay_dat);
  // Quản trị hủy lịch thì đơn chờ xác nhận tự hủy theo, còn đơn đã xác nhận chờ nhân viên hủy và hoàn tiền;
  // giữa lúc đó không được mời khách trả tiền. Nhánh canCancel chỉ còn cho đơn của lịch hủy trước Bước 46
  const departureCancelled = booking.trang_thai_lich === 'da_huy' && (canCancel || needsStaffToCancel);
  // Nhắc theo chính sách chỉ khi đơn đã xác nhận (đã được hướng dẫn thanh toán) mà chưa trả đủ
  const showPaymentGuide = needsStaffToCancel && paid < booking.tong_tien && !departureCancelled;
  const depositDeadline = getDepositDeadline(booking);

  return (
    <div className="container order-detail">
      <BackLink />
      <header className="order-detail__head">
        <h1 className="order-detail__title">Đơn {bookingCode}</h1>
        <StatusBadge statusMap={BOOKING_STATUS} value={booking.trang_thai_don} />
      </header>

      {notice && (
        <div className={`alert alert--${notice.type} order-detail__notice`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faCircleCheck} />
          <span>{notice.text}</span>
        </div>
      )}

      {departureCancelled && (
        <div className="alert alert--warning order-detail__notice" role="status">
          <FontAwesomeIcon icon={faTriangleExclamation} />
          <span>
            Lịch khởi hành ngày {formatDateOnly(booking.ngay_khoi_hanh)} đã bị hủy.{' '}
            {canCancel
              ? 'Đơn sẽ không được xác nhận, bạn có thể tự hủy đơn miễn phí hoặc chờ nhân viên liên hệ.'
              : `Nhân viên sẽ liên hệ để hủy đơn${paid > 0 ? ' và hoàn lại tiền bạn đã thanh toán' : ''}. ` +
                'Vui lòng không chuyển khoản cho đơn này.'}
          </span>
        </div>
      )}

      <div className="order-detail__layout">
        <div className="order-detail__main">
          <section className="order-panel order-panel--tour">
            <Link to={tourPath} className="order-detail__cover">
              <TourImage src={toAssetUrl(booking.anh_dai_dien)} alt="" placeholderText="Ảnh tour đang được cập nhật" />
            </Link>
            <div className="order-panel__body">
              <Link to={tourPath} className="order-detail__tour-name">
                {booking.ten_tour}
              </Link>
              <p className="order-detail__tour-meta">
                {formatDuration(booking.so_ngay, booking.so_dem)} · {booking.ten_diem_khoi_hanh} → {booking.ten_diem_den}
              </p>
              {isCancelled ? (
                <p className="order-detail__cancelled">
                  <FontAwesomeIcon icon={faBan} />
                  Đơn đã hủy{booking.ngay_huy && ` lúc ${formatDateTime(booking.ngay_huy)}`}.
                  {booking.ly_do_huy && ` Lý do: ${booking.ly_do_huy}.`}
                  {paid > 0 && ' Phí hủy và tiền hoàn xem ở phần Thanh toán.'}
                </p>
              ) : (
                <div className="order-detail__progress">
                  <BookingProgress status={booking.trang_thai_don} paymentStatus={booking.trang_thai_thanh_toan} />
                  <p className="order-detail__next">
                    {departureCancelled
                      ? DEPARTURE_CANCELLED_TEXT
                      : needsStaffToCancel && paid >= booking.tong_tien
                        ? FULLY_PAID_TEXT
                        : NEXT_STEP_TEXT[booking.trang_thai_don]}
                  </p>
                </div>
              )}
            </div>
          </section>

          {showPaymentGuide && (
            <BankTransferPanel
              booking={booking}
              paid={paid}
              bookingCode={bookingCode}
              today={today}
              onPaymentRejected={handlePaymentRejected}
            />
          )}

          {booking.trang_thai_don === 'hoan_tat' && (
            <ReviewPanel
              bookingId={booking.ma_don}
              review={booking.danh_gia}
              isEditing={isEditingReview}
              onEdit={() => {
                setNotice(null);
                setIsEditingReview(true);
              }}
              onCancelEdit={() => setIsEditingReview(false)}
              onSaved={handleReviewSaved}
              onDelete={() => {
                setNotice(null);
                reviewDelete.askDelete(booking.ma_don, booking.danh_gia.ma_danh_gia);
              }}
            />
          )}

          <section className="order-panel">
            <h2 className="order-panel__title">Thông tin chuyến đi</h2>
            <dl className="trip-facts">
              <TripFact icon={faCalendarDays} label="Ngày đi" sub={formatWeekday(booking.ngay_khoi_hanh)}>
                {formatDateOnly(booking.ngay_khoi_hanh)}
              </TripFact>
              <TripFact
                icon={faCalendarCheck}
                label="Ngày về"
                sub={formatWeekday(addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1))}
              >
                {formatDateOnly(addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1))}
              </TripFact>
              <TripFact icon={faClock} label="Thời gian">
                {formatDuration(booking.so_ngay, booking.so_dem)}
              </TripFact>
              <TripFact icon={faLocationDot} label="Khởi hành từ">
                {booking.ten_diem_khoi_hanh}
              </TripFact>
              <TripFact icon={faFlag} label="Điểm đến">
                {booking.ten_diem_den}
              </TripFact>
              <TripFact icon={faBus} label="Phương tiện">
                {booking.ten_phuong_tien}
              </TripFact>
              <TripFact icon={faUserGroup} label="Số khách">
                {booking.so_luong_khach} khách
              </TripFact>
            </dl>
          </section>

          <section className="order-panel">
            <h2 className="order-panel__title">Người liên hệ</h2>
            <dl className="order-detail__rows">
              <div>
                <dt>Họ tên</dt>
                <dd>{booking.ho_ten_lien_he}</dd>
              </div>
              <div>
                <dt>Số điện thoại</dt>
                <dd>{booking.so_dien_thoai_lien_he}</dd>
              </div>
              {booking.ghi_chu && (
                <div>
                  <dt>Ghi chú</dt>
                  <dd className="order-detail__note">{booking.ghi_chu}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="order-panel">
            <h2 className="order-panel__title">Lịch sử đơn</h2>
            <ol className="timeline">
              {buildTimeline(booking).map((event, index) => (
                <li key={`${event.time}-${index}`} className={`timeline__item timeline__item--${event.tone}`}>
                  <span className="timeline__dot" aria-hidden="true">
                    <FontAwesomeIcon icon={event.icon} />
                  </span>
                  <div>
                    <p className="timeline__title">{event.title}</p>
                    <p className="timeline__text">{event.text}</p>
                    <p className="timeline__time">{formatDateTime(event.time)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="order-side" aria-label="Tóm tắt thanh toán">
          <div className="order-side__code">
            <span>Mã đơn</span>
            <strong>{bookingCode}</strong>
            <span className="order-side__booked">Đặt lúc {formatDateTime(booking.ngay_dat)}</span>
          </div>

          <dl className="order-side__price">
            <div>
              <dt>Giá mỗi khách</dt>
              <dd>{formatPrice(booking.don_gia)}</dd>
            </div>
            <div>
              <dt>Số khách</dt>
              <dd>× {booking.so_luong_khach}</dd>
            </div>
            <div className="order-side__total">
              <dt>Tổng tiền</dt>
              <dd>{formatPrice(booking.tong_tien)}</dd>
            </div>
          </dl>

          <div className="pay-progress">
            <div className="pay-progress__head">
              <span>Thanh toán</span>
              <StatusBadge statusMap={PAYMENT_STATUS} value={booking.trang_thai_thanh_toan} />
            </div>
            <div
              className="pay-progress__bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={paidPercent}
              aria-label="Tỷ lệ đã thanh toán"
            >
              <span style={{ width: `${paidPercent}%` }} />
            </div>
            <dl className="pay-progress__rows">
              <div>
                <dt>Đã thanh toán ({paidPercent}%)</dt>
                <dd>{formatPrice(paid)}</dd>
              </div>
              {!isCancelled && (
                <div>
                  <dt>Còn lại</dt>
                  <dd className="pay-progress__remaining">{formatPrice(booking.tong_tien - paid)}</dd>
                </div>
              )}
              <div>
                <dt>Phương thức đã chọn</dt>
                <dd>{booking.phuong_thuc_thanh_toan}</dd>
              </div>
            </dl>
            {showPaymentGuide && (
              <ul className="pay-progress__guide">
                {paid === 0 && canPayDeposit(booking, paid, today) && (
                  <li>
                    Đặt cọc ít nhất <strong>{formatPrice(getMinimumDeposit(booking.tong_tien))}</strong> (
                    {bookingPolicy.depositPercent}% tổng tiền){' '}
                    {depositDeadline ? (
                      <>
                        chậm nhất ngày <strong>{formatDateOnly(depositDeadline)}</strong>.
                      </>
                    ) : (
                      `trong ${bookingPolicy.depositDays} ngày kể từ khi nhân viên xác nhận đơn.`
                    )}
                  </li>
                )}
                <li>
                  Còn lại <strong>{formatPrice(booking.tong_tien - paid)}</strong>, cần thanh toán đủ chậm nhất ngày{' '}
                  <strong>{formatDateOnly(getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat))}</strong>.
                </li>
                <li>Quá hạn mà chưa thanh toán, hệ thống sẽ tự hủy đơn và trả chỗ cho khách khác.</li>
              </ul>
            )}
          </div>

          {isCancelled && booking.ngay_huy && <CancellationSettlement booking={booking} paid={paid} />}

          {/* Lịch bị hủy thì không tính phí hủy theo ngày như khách tự xin hủy, cảnh báo đầu trang đã hướng dẫn */}
          {(canCancel || (needsStaffToCancel && !departureCancelled)) && (
            <div className="order-side__cancel">
              <p>
                {canCancel
                  ? 'Cần thay đổi kế hoạch? Đơn chưa được xác nhận, bạn có thể tự hủy miễn phí.'
                  : 'Cần thay đổi kế hoạch? Đơn đã xác nhận được hủy qua nhân viên hỗ trợ, ' +
                    'phí hủy tính theo số ngày còn lại trước khởi hành.'}
              </p>
              <PolicyLink newTab={false} />
              <button type="button" className="btn btn--outline order-side__cancel-btn" onClick={() => setConfirmOpen(true)}>
                <FontAwesomeIcon icon={faBan} />
                {canCancel ? 'Hủy đơn' : 'Yêu cầu hủy đơn'}
              </button>
            </div>
          )}
          <div className="order-side__help">
            <p>Cần hỗ trợ về đơn này?</p>
            <div className="order-side__contacts">
              <a href={siteInfo.hotlineHref} className="btn btn--outline">
                <FontAwesomeIcon icon={faPhone} />
                {siteInfo.hotline}
              </a>
              <a href={siteInfo.zalo} target="_blank" rel="noreferrer" className="btn btn--outline">
                <FontAwesomeIcon icon={faCommentDots} />
                Zalo
              </a>
            </div>
            <p className="order-side__hours">Trả lời {siteInfo.workingHours}</p>
          </div>
        </aside>
      </div>

      {canCancel && (
        <CancelBookingDialog
          open={confirmOpen}
          booking={booking}
          bookingCode={bookingCode}
          isProcessing={isCancelling}
          onConfirm={handleCancel}
          onClose={() => setConfirmOpen(false)}
        />
      )}
      {needsStaffToCancel && (
        <CancelRequestDialog
          open={confirmOpen}
          booking={booking}
          bookingCode={bookingCode}
          paid={paid}
          today={today}
          onClose={() => setConfirmOpen(false)}
        />
      )}
      {reviewDelete.confirmDialog}
    </div>
  );
};

export default MyBookingDetailPage;
