import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCalendarDays,
  faChevronRight,
  faCircleCheck,
  faCircleExclamation,
  faPen,
  faPlaneDeparture,
  faRotateRight,
  faSuitcaseRolling,
  faTrashCan,
  faUserGroup,
} from '@fortawesome/free-solid-svg-icons';
import TourImage from '../../components/TourImage/TourImage.jsx';
import UserAvatar from '../../components/UserAvatar/UserAvatar.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import StarRating from '../../components/StarRating/StarRating.jsx';
import ReviewForm, { StarInput } from './ReviewForm.jsx';
import { REVIEW_MESSAGES, useReviewDelete } from './useReviewActions.jsx';
import PendingReviews from './PendingReviews.jsx';
import { notifyReviewsChanged, usePendingReviews } from '../../hooks/usePendingReviews.js';
import { getMyBooking, getMyBookings } from '../../api/bookingApi.js';
import { useAuth } from '../../context/authContext.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { BOOKING_STATUS, PAYMENT_STATUS, myBookingPath } from '../../config/booking.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import {
  addDays,
  daysBetween,
  formatBookingCode,
  formatDateOnly,
  formatDateTime,
  formatPrice,
  toDateInputValue,
} from '../../utils/format.js';
import './MyBookingsPage.css';

const TABS = [{ value: '', label: 'Tất cả' }, ...Object.entries(BOOKING_STATUS).map(([value, { label }]) => ({ value, label }))];

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

// Nhãn đếm ngược tới ngày đi; đơn đã hủy không cần, chuyến đã qua chỉ ghi nhẹ
const getCountdown = (booking, today) => {
  if (booking.trang_thai_don === 'da_huy') return null;
  if (booking.trang_thai_don === 'hoan_tat') return { text: 'Chuyến đi đã hoàn tất', tone: 'past' };
  const days = daysBetween(today, booking.ngay_khoi_hanh);
  if (days < 0) return { text: 'Đã khởi hành', tone: 'past' };
  if (days === 0) return { text: 'Khởi hành hôm nay', tone: 'soon' };
  if (days === 1) return { text: 'Khởi hành ngày mai', tone: 'soon' };
  return { text: `Còn ${days} ngày khởi hành`, tone: days <= 7 ? 'soon' : 'normal' };
};

const ListSkeleton = () => (
  <ul className="my-bookings__list" aria-busy="true" aria-label="Đang tải danh sách đơn">
    {[1, 2, 3].map((item) => (
      <li key={item} className="skeleton ticket-row__skeleton" />
    ))}
  </ul>
);

// Đơn hoàn tất có dải đánh giá riêng bên dưới vé (không đặt nút trong thẻ Link của vé).
// Chưa đánh giá: bấm sao ngay trên dải là form nhận xét mở ra tại chỗ, không cần mở hộp thoại
const ReviewStrip = ({ booking, form, onPickStars, onEdit, onDelete, onCancel, onSaved, isOpening }) => {
  if (form) {
    return (
      <div className="ticket-review ticket-review--open">
        <p className="ticket-review__title">{form.review ? 'Sửa đánh giá' : 'Đánh giá chuyến đi'}</p>
        <ReviewForm
          bookingId={booking.ma_don}
          review={form.review}
          initialStars={form.initialStars}
          onCancel={onCancel}
          onSaved={onSaved}
        />
      </div>
    );
  }
  if (booking.ma_danh_gia) {
    return (
      <div className="ticket-review ticket-review--done">
        <span className="ticket-review__text">
          Đánh giá của bạn
          <StarRating value={booking.so_sao_danh_gia} size="sm" label={`${booking.so_sao_danh_gia} sao`} />
        </span>
        <span className="ticket-review__actions">
          <button type="button" className="ticket-review__link" onClick={onEdit} disabled={isOpening}>
            <FontAwesomeIcon icon={faPen} />
            {isOpening ? 'Đang mở...' : 'Sửa'}
          </button>
          <button type="button" className="ticket-review__link ticket-review__link--danger" onClick={onDelete}>
            <FontAwesomeIcon icon={faTrashCan} />
            Xóa
          </button>
        </span>
      </div>
    );
  }
  return (
    <div className="ticket-review">
      <span className="ticket-review__text">Chuyến đi đã hoàn tất. Bạn đánh giá chuyến đi thế nào?</span>
      <StarInput value={0} onChange={onPickStars} size="sm" emptyLabel="Đánh giá" />
    </div>
  );
};

const BookingTicket = ({ booking, today, review }) => {
  const returnDate = booking.so_ngay > 1 ? addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1) : null;
  const countdown = getCountdown(booking, today);
  return (
    <li>
      <Link
        to={myBookingPath(booking.ma_don)}
        className={`ticket-row${booking.trang_thai_don === 'da_huy' ? ' ticket-row--cancelled' : ''}`}
      >
        <span className="ticket-row__main">
          <span className="ticket-row__image">
            <TourImage src={toAssetUrl(booking.anh_dai_dien)} alt="" lazy />
          </span>
          <span className="ticket-row__info">
            {countdown && (
              <span className={`ticket-row__countdown ticket-row__countdown--${countdown.tone}`}>
                <FontAwesomeIcon icon={faPlaneDeparture} />
                {countdown.text}
              </span>
            )}
            <span className="ticket-row__name">{booking.ten_tour}</span>
            <span className="ticket-row__meta">
              <span>
                <FontAwesomeIcon icon={faCalendarDays} />
                {formatDateOnly(booking.ngay_khoi_hanh)}
                {returnDate && ` → ${formatDateOnly(returnDate)}`}
              </span>
              <span>
                <FontAwesomeIcon icon={faUserGroup} />
                {booking.so_luong_khach} khách
              </span>
            </span>
          </span>
        </span>

        <span className="ticket-row__stub">
          <span className="ticket-row__code">
            <span className="ticket-row__label">Mã đơn</span>
            {formatBookingCode(booking.ma_don, booking.ngay_dat)}
            <span className="ticket-row__booked">Đặt lúc {formatDateTime(booking.ngay_dat)}</span>
          </span>
          <span className="ticket-row__badges">
            <StatusBadge statusMap={BOOKING_STATUS} value={booking.trang_thai_don} />
            <StatusBadge statusMap={PAYMENT_STATUS} value={booking.trang_thai_thanh_toan} />
          </span>
          <span className="ticket-row__total">{formatPrice(booking.tong_tien)}</span>
          <span className="ticket-row__more">
            Xem chi tiết
            <FontAwesomeIcon icon={faChevronRight} />
          </span>
        </span>
      </Link>
      {booking.trang_thai_don === 'hoan_tat' && review && <ReviewStrip booking={booking} {...review} />}
    </li>
  );
};

const MyBookingsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const status = BOOKING_STATUS[searchParams.get('status')] ? searchParams.get('status') : '';
  const [today] = useState(() => toDateInputValue(new Date()));
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [openingId, setOpeningId] = useState(null);

  const updateQuery = useCallback(
    ({ nextStatus = status, nextPage = 1 }, options) => {
      const query = {};
      if (nextStatus) query.status = nextStatus;
      if (nextPage > 1) query.page = nextPage;
      setSearchParams(query, options);
    },
    [status, setSearchParams],
  );

  const goToPage = useCallback(
    (nextPage, options) => {
      updateQuery({ nextPage }, options);
      window.scrollTo({ top: 0 });
    },
    [updateQuery],
  );

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const result = await getMyBookings({ page, status: status || undefined });
      setData(result);
      // Trang trên URL vượt quá số trang thật thì máy chủ đã lùi về trang cuối; đưa URL về cho khớp
      if (result.pagination.page !== page) goToPage(result.pagination.page, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, status, goToPage]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Mỗi lúc chỉ mở form đánh giá của một đơn: { bookingId, review, initialStars }
  const [openForm, setOpenForm] = useState(null);

  const pendingReviews = usePendingReviews(true);

  // Đánh giá vừa thay đổi ở bất kỳ đâu trên trang: tải lại danh sách đơn, khối Chờ đánh giá và số đếm ở menu
  const afterReviewChange = (message) => {
    setNotice(message);
    loadBookings();
    notifyReviewsChanged();
  };

  const reviewDelete = useReviewDelete((_bookingId, message) => afterReviewChange(message));

  // Danh sách chỉ có số sao, nên lấy chi tiết đơn để có nội dung đánh giá trước khi mở form sửa
  const editReview = async (booking) => {
    setNotice(null);
    setOpeningId(booking.ma_don);
    try {
      const detail = await getMyBooking(booking.ma_don);
      setOpenForm({ bookingId: booking.ma_don, review: detail.danh_gia, initialStars: 0 });
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setOpeningId(null);
    }
  };

  const reviewHandlers = (booking) => ({
    form: openForm?.bookingId === booking.ma_don ? openForm : null,
    onPickStars: (stars) => {
      setNotice(null);
      setOpenForm({ bookingId: booking.ma_don, review: null, initialStars: stars });
    },
    onEdit: () => editReview(booking),
    onDelete: () => {
      setNotice(null);
      reviewDelete.askDelete(booking.ma_don, booking.ma_danh_gia);
    },
    onCancel: () => setOpenForm(null),
    onSaved: (_review, action) => {
      setOpenForm(null);
      afterReviewChange({ type: 'success', text: REVIEW_MESSAGES[action] });
    },
    isOpening: openingId === booking.ma_don,
  });

  // Lấy trạng thái từ dữ liệu máy chủ đã trả, không lấy từ URL: vừa đổi tab thì URL đã đổi nhưng data vẫn là của tab cũ
  const allCount = data?.counts.all ?? 0;
  const total = data?.pagination.total ?? 0;

  return (
    <div className="container my-bookings">
      <div className="my-bookings__side">
        <aside className="account-side" aria-label="Tài khoản">
          <div className="account-side__user">
            <UserAvatar user={user} size="md" />
            <div className="account-side__who">
              <p className="account-side__name">{user.ho_ten}</p>
              <p className="account-side__email">{user.email}</p>
            </div>
          </div>

          <dl className="account-side__stats">
            <div>
              <dt>Chuyến sắp tới</dt>
              <dd>{data ? data.counts.cho_xac_nhan + data.counts.da_xac_nhan : '–'}</dd>
            </div>
            <div>
              <dt>Đã hoàn tất</dt>
              <dd>{data ? data.counts.hoan_tat : '–'}</dd>
            </div>
          </dl>

          {data && allCount > 0 && (
            <div className="booking-filter" role="tablist" aria-label="Lọc theo trạng thái đơn">
              {TABS.map((tab) => {
                const count = tab.value ? data.counts[tab.value] : allCount;
                return (
                  <button
                    key={tab.value || 'all'}
                    type="button"
                    role="tab"
                    aria-selected={status === tab.value}
                    className={`booking-filter__item${status === tab.value ? ' booking-filter__item--active' : ''}`}
                    onClick={() => updateQuery({ nextStatus: tab.value })}
                  >
                    {tab.label}
                    <span className="booking-filter__count">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
        <PendingReviews
          bookings={pendingReviews.bookings}
          onSaved={(_review, action) => afterReviewChange({ type: 'success', text: REVIEW_MESSAGES[action] })}
        />
      </div>

      <section className="my-bookings__main">
        <header className="my-bookings__head">
          <h1 className="my-bookings__title">Đơn của tôi</h1>
        </header>

        {notice && (
          <p
            className={`alert alert--${notice.type} my-bookings__notice`}
            role={notice.type === 'error' ? 'alert' : 'status'}
          >
            <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faCircleCheck} />
            {notice.text}
          </p>
        )}

        {error && (
          <div className="alert alert--error my-bookings__error" role="alert">
            <FontAwesomeIcon icon={faCircleExclamation} />
            <span>Không tải được danh sách đơn. {error}</span>
            <button type="button" className="btn btn--outline btn--sm" onClick={loadBookings}>
              <FontAwesomeIcon icon={faRotateRight} />
              Thử lại
            </button>
          </div>
        )}

        {!error && isLoading && !data && <ListSkeleton />}

        {!error && data && total === 0 && (
          <div className="my-bookings__empty">
            <FontAwesomeIcon icon={faSuitcaseRolling} className="my-bookings__empty-icon" />
            {allCount === 0 ? (
              <>
                <p className="my-bookings__empty-title">Bạn chưa có đơn đặt tour nào</p>
                <p className="my-bookings__empty-text">Chọn một tour và ngày khởi hành, đơn của bạn sẽ hiện ở đây.</p>
                <Link to="/tour" className="btn btn--primary">
                  Tìm tour
                </Link>
              </>
            ) : (
              <p className="my-bookings__empty-title">
                Không có đơn nào ở trạng thái "{BOOKING_STATUS[data.filter.status]?.label}"
              </p>
            )}
          </div>
        )}

        {!error && data && total > 0 && (
          <>
            <ul className={`my-bookings__list${isLoading ? ' my-bookings__list--loading' : ''}`}>
              {data.items.map((booking) => (
                <BookingTicket key={booking.ma_don} booking={booking} today={today} review={reviewHandlers(booking)} />
              ))}
            </ul>
            <Pagination pagination={data.pagination} itemLabel="đơn" onPageChange={goToPage} disabled={isLoading} />
          </>
        )}
      </section>
      {reviewDelete.confirmDialog}
    </div>
  );
};

export default MyBookingsPage;
