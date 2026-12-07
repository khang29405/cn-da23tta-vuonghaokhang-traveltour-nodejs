import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCalendarDays,
  faChevronRight,
  faMagnifyingGlass,
  faPlaneDeparture,
  faUserGroup,
} from '@fortawesome/free-solid-svg-icons';
import TourImage from '../../components/TourImage/TourImage.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import { getMyNextBooking } from '../../api/bookingApi.js';
import { BOOKING_STATUS, PAYMENT_STATUS, myBookingPath } from '../../config/booking.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import { addDays, daysBetween, formatDateOnly, formatWeekday, toDateInputValue } from '../../utils/format.js';

// Cùng cách ghi với nhãn đếm ngược ở trang Đơn của tôi; trong 7 ngày thì đổi màu cam để khách chú ý
const getCountdown = (departureDate) => {
  const days = daysBetween(toDateInputValue(new Date()), departureDate);
  if (days <= 0) return { text: 'Khởi hành hôm nay', isSoon: true };
  if (days === 1) return { text: 'Khởi hành ngày mai', isSoon: true };
  return { text: `Còn ${days} ngày khởi hành`, isSoon: days <= 7 };
};

const NextTripSkeleton = () => (
  <div className="next-trip__body" aria-hidden="true">
    <span className="skeleton next-trip__image" />
    <div className="next-trip__info">
      <span className="skeleton next-trip__skeleton-line next-trip__skeleton-line--short" />
      <span className="skeleton next-trip__skeleton-line" />
      <span className="skeleton next-trip__skeleton-line next-trip__skeleton-line--short" />
    </div>
  </div>
);

const NextTripContent = ({ booking }) => {
  const countdown = getCountdown(booking.ngay_khoi_hanh);
  const returnDate = booking.so_ngay > 1 ? addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1) : null;

  return (
    <Link to={myBookingPath(booking.ma_don)} className="next-trip__body next-trip__link">
      <span className="next-trip__image">
        <TourImage src={toAssetUrl(booking.anh_dai_dien)} alt="" />
      </span>
      <span className="next-trip__info">
        <span className={`next-trip__countdown${countdown.isSoon ? ' next-trip__countdown--soon' : ''}`}>
          <FontAwesomeIcon icon={faPlaneDeparture} />
          {countdown.text}
        </span>
        <span className="next-trip__name">{booking.ten_tour}</span>
        <span className="next-trip__meta">
          <span>
            <FontAwesomeIcon icon={faCalendarDays} />
            {formatWeekday(booking.ngay_khoi_hanh)}, {formatDateOnly(booking.ngay_khoi_hanh)}
            {returnDate && ` → ${formatDateOnly(returnDate)}`}
          </span>
          <span>
            <FontAwesomeIcon icon={faUserGroup} />
            {booking.so_luong_khach} khách
          </span>
        </span>
        <span className="next-trip__badges">
          <StatusBadge statusMap={BOOKING_STATUS} value={booking.trang_thai_don} />
          <StatusBadge statusMap={PAYMENT_STATUS} value={booking.trang_thai_thanh_toan} />
        </span>
      </span>
      <span className="next-trip__more">
        Xem đơn
        <FontAwesomeIcon icon={faChevronRight} />
      </span>
    </Link>
  );
};

// Chỉ dành cho khách hàng. Tải lỗi thì ẩn cả khung: đây là thông tin thêm, không nên chặn trang hồ sơ
const ProfileNextTrip = () => {
  const [state, setState] = useState({ status: 'loading', booking: null });

  useEffect(() => {
    let ignore = false;
    getMyNextBooking()
      .then((booking) => !ignore && setState({ status: 'ready', booking }))
      .catch(() => !ignore && setState({ status: 'error', booking: null }));
    return () => {
      ignore = true;
    };
  }, []);

  if (state.status === 'error') return null;

  return (
    <section className="card next-trip" aria-labelledby="next-trip-title">
      <h2 id="next-trip-title" className="profile-section__title">
        <FontAwesomeIcon icon={faPlaneDeparture} className="profile-title-icon" />
        Chuyến đi sắp tới
      </h2>
      {state.status === 'loading' && <NextTripSkeleton />}
      {state.status === 'ready' && state.booking && <NextTripContent booking={state.booking} />}
      {state.status === 'ready' && !state.booking && (
        <div className="next-trip__empty">
          <p>Bạn chưa có chuyến đi nào sắp tới. Chọn một tour và lên lịch cho chuyến đi tiếp theo nhé.</p>
          <Link to="/tour" className="btn btn--outline btn--sm">
            <FontAwesomeIcon icon={faMagnifyingGlass} />
            Tìm tour
          </Link>
        </div>
      )}
    </section>
  );
};

export default ProfileNextTrip;
