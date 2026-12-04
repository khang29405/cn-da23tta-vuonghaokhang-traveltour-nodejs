import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays, faHourglassHalf, faStar, faUserGroup } from '@fortawesome/free-solid-svg-icons';
import TourImage from '../../components/TourImage/TourImage.jsx';
import FavoriteButton from '../../components/FavoriteButton/FavoriteButton.jsx';
import { FEW_SEATS } from '../../components/TourCard/TourCard.jsx';
import { getTourTypeStyle, tourTypeCssVars } from '../../config/tourTypeStyles.js';
import { bookingPath } from '../../config/booking.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import {
  daysBetween,
  formatDateOnly,
  formatDayMonth,
  formatDuration,
  formatPrice,
  formatRating,
  formatWeekdayShort,
} from '../../utils/format.js';

const getCountdown = (date, today) => {
  const days = daysBetween(today, date);
  if (days <= 0) return 'Khởi hành hôm nay';
  if (days === 1) return 'Khởi hành ngày mai';
  return `Còn ${days} ngày nữa khởi hành`;
};

// Một hàng trong trang Tour yêu thích: đủ thông tin để so sánh và đặt ngay (giống mục "Đã lưu" của các trang đặt chỗ)
const FavoriteTourItem = ({ tour, today }) => {
  const typeStyle = getTourTypeStyle(tour.ten_loai_tour);
  const tourPath = `/tour/${tour.ma_tour}`;
  const date = tour.ngay_khoi_hanh_gan_nhat;
  const seatsLeft = tour.so_cho_con_lai_gan_nhat;

  return (
    <article className="favorite-item" style={tourTypeCssVars(tour.ten_loai_tour)}>
      <div className="favorite-item__media">
        <Link to={tourPath} tabIndex={-1} aria-hidden="true" className="favorite-item__image-link">
          <TourImage src={toAssetUrl(tour.anh_dai_dien)} alt="" imageClassName="favorite-item__image" lazy />
        </Link>
        <span className="favorite-item__type">
          <FontAwesomeIcon icon={typeStyle.icon} />
          {tour.ten_loai_tour}
        </span>
        <FavoriteButton tour={tour} />
      </div>

      <div className="favorite-item__body">
        <h2 className="favorite-item__title">
          <Link to={tourPath}>{tour.ten_tour}</Link>
        </h2>
        <p className="favorite-item__facts">
          {formatDuration(tour.so_ngay, tour.so_dem)} · {tour.ten_phuong_tien} · Từ {tour.ten_diem_khoi_hanh} · Đến{' '}
          {tour.ten_diem_den}
        </p>
        {tour.so_luot_danh_gia > 0 && (
          <p className="favorite-item__rating">
            <FontAwesomeIcon icon={faStar} className="favorite-item__star" />
            <strong>{formatRating(tour.diem_trung_binh)}</strong>
            <span>({tour.so_luot_danh_gia} đánh giá)</span>
          </p>
        )}

        {date ? (
          <ul className="favorite-item__departure">
            <li>
              <FontAwesomeIcon icon={faCalendarDays} />
              Khởi hành gần nhất{' '}
              <strong>
                {formatWeekdayShort(date)}, {formatDayMonth(date)}
              </strong>
            </li>
            <li className={seatsLeft <= FEW_SEATS ? 'favorite-item__few' : undefined}>
              <FontAwesomeIcon icon={faUserGroup} />
              Còn {seatsLeft} chỗ
            </li>
            <li className="favorite-item__countdown">
              <FontAwesomeIcon icon={faHourglassHalf} />
              {getCountdown(date, today)}
            </li>
          </ul>
        ) : (
          <p className="favorite-item__no-date">Tour hiện chưa có lịch khởi hành còn chỗ. Liên hệ tổng đài để được tư vấn lịch mới.</p>
        )}

        <p className="favorite-item__saved">Đã lưu ngày {formatDateOnly(tour.ngay_them.slice(0, 10))}</p>
      </div>

      <div className="favorite-item__aside">
        <div className="favorite-item__price">
          <span className="favorite-item__price-label">Giá mỗi khách</span>
          <span className="favorite-item__price-value">{formatPrice(tour.gia)}</span>
        </div>
        <div className="favorite-item__actions">
          {date && (
            <Link to={bookingPath(tour.ma_tour, tour.ma_lich_gan_nhat)} className="btn btn--accent btn--sm">
              Đặt tour
            </Link>
          )}
          <Link to={tourPath} className="btn btn--outline btn--sm">
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
};

export const FavoriteTourItemSkeleton = () => (
  <div className="favorite-item" aria-hidden="true">
    <div className="favorite-item__media skeleton" />
    <div className="favorite-item__body">
      <div className="skeleton favorite-item__line" />
      <div className="skeleton favorite-item__line favorite-item__line--short" />
      <div className="skeleton favorite-item__line favorite-item__line--short" />
    </div>
  </div>
);

export default FavoriteTourItem;
