import { useState } from 'react';
import { Link } from 'react-router-dom';
import TourImage from '../../components/TourImage/TourImage.jsx';
import ReviewForm, { StarInput } from './ReviewForm.jsx';
import { myBookingPath } from '../../config/booking.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import { addDays, formatDateOnly } from '../../utils/format.js';
import './PendingReviews.css';

// Mặc định chỉ hiện vài chuyến để cột trái gọn; đánh giá xong một chuyến thì chuyến kế tiếp tự lên thay
const VISIBLE_COUNT = 3;

const returnDateOf = (booking) => addDays(booking.ngay_khoi_hanh, booking.so_ngay - 1);

// Khối cột trái trang Đơn của tôi: gom các chuyến hoàn tất chưa đánh giá để khách đánh giá ngay, không phải tìm trong danh sách.
// Chuyến vừa về gần nhất đứng đầu (khách còn nhớ rõ nhất). Bấm sao ở dòng nào thì form của dòng đó mở ra
const PendingReviews = ({ bookings, onSaved }) => {
  const [open, setOpen] = useState(null);
  const [showAll, setShowAll] = useState(false);

  if (bookings.length === 0) return null;

  const sorted = [...bookings].sort((a, b) => returnDateOf(b).localeCompare(returnDateOf(a)) || b.ma_don - a.ma_don);
  const hiddenCount = sorted.length - VISIBLE_COUNT;
  const visible = showAll ? sorted : sorted.slice(0, VISIBLE_COUNT);

  return (
    <section className="pending-reviews" aria-labelledby="pending-reviews-title">
      <div className="pending-reviews__head">
        <h2 id="pending-reviews-title" className="pending-reviews__title">
          Chờ đánh giá <span>({bookings.length})</span>
        </h2>
        <p className="pending-reviews__sub">Chia sẻ trải nghiệm về các chuyến đi đã hoàn tất của bạn.</p>
      </div>
      <ul className="pending-reviews__list">
        {visible.map((booking) => {
          const isOpen = open?.bookingId === booking.ma_don;
          return (
            <li key={booking.ma_don} className={`pending-review${isOpen ? ' pending-review--open' : ''}`}>
              <div className="pending-review__row">
                <Link to={myBookingPath(booking.ma_don)} className="pending-review__image">
                  <TourImage src={toAssetUrl(booking.anh_dai_dien)} alt="" lazy />
                </Link>
                <div className="pending-review__info">
                  <Link to={myBookingPath(booking.ma_don)} className="pending-review__name">
                    {booking.ten_tour}
                  </Link>
                  <span className="pending-review__meta">
                    Đi ngày {formatDateOnly(booking.ngay_khoi_hanh)} · {booking.so_luong_khach} khách
                  </span>
                </div>
                {!isOpen && (
                  <StarInput
                    value={0}
                    size="xs"
                    emptyLabel="Đánh giá"
                    onChange={(stars) => setOpen({ bookingId: booking.ma_don, stars })}
                  />
                )}
              </div>
              {isOpen && (
                <ReviewForm
                  bookingId={booking.ma_don}
                  review={null}
                  initialStars={open.stars}
                  onCancel={() => setOpen(null)}
                  onSaved={(review, action) => {
                    setOpen(null);
                    onSaved(review, action);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      {hiddenCount > 0 && (
        <button type="button" className="pending-reviews__more" onClick={() => setShowAll((value) => !value)}>
          {showAll ? 'Thu gọn' : `Xem thêm ${hiddenCount} chuyến`}
        </button>
      )}
    </section>
  );
};

export default PendingReviews;
