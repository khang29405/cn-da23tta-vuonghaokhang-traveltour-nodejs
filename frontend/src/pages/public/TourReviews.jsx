import { useCallback, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faRotateRight, faStar } from '@fortawesome/free-solid-svg-icons';
import StarRating from '../../components/StarRating/StarRating.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { getTourReviews } from '../../api/reviewApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { formatDateOnly, formatRating } from '../../utils/format.js';
import './TourReviews.css';

const PAGE_SIZE = 5;
const STARS = [5, 4, 3, 2, 1];

// Chữ cái đầu của tên gọi (chữ cuối trong tên đã che "N. T. Lan" → "L") làm ảnh đại diện
const initialOf = (name) => name.trim().split(/\s+/).pop().charAt(0).toUpperCase();

const ReviewSummary = ({ summary }) => (
  <div className="review-summary">
    <div className="review-summary__score">
      <strong>{formatRating(summary.diem_trung_binh)}</strong>
      <span className="review-summary__max">/5</span>
      <StarRating value={summary.diem_trung_binh} size="lg" />
      <span className="review-summary__count">{summary.so_luot_danh_gia} đánh giá</span>
    </div>
    <ul className="review-bars" aria-label="Số lượt theo từng mức sao">
      {STARS.map((star) => {
        const count = summary.theo_so_sao[star] ?? 0;
        const percent = summary.so_luot_danh_gia ? Math.round((count / summary.so_luot_danh_gia) * 100) : 0;
        return (
          <li key={star} className="review-bars__row">
            <span className="review-bars__label">
              {star}
              <FontAwesomeIcon icon={faStar} />
            </span>
            <span className="review-bars__track" aria-hidden="true">
              <span style={{ width: `${percent}%` }} />
            </span>
            <span className="review-bars__count" aria-label={`${star} sao: ${count} lượt`}>
              {count}
            </span>
          </li>
        );
      })}
    </ul>
  </div>
);

// Nội dung nhận xét hiển thị dạng chữ thường (React tự escape), không chèn HTML
const ReviewItem = ({ review }) => (
  <li className="review-item">
    <span className="review-item__avatar" aria-hidden="true">
      {initialOf(review.ten_nguoi_danh_gia)}
    </span>
    <div className="review-item__body">
      <div className="review-item__head">
        <p className="review-item__name">{review.ten_nguoi_danh_gia}</p>
        <time className="review-item__date" dateTime={review.ngay_danh_gia}>
          {formatDateOnly(review.ngay_danh_gia.slice(0, 10))}
        </time>
      </div>
      <p className="review-item__meta">
        <StarRating value={review.so_sao} size="sm" label={`${review.so_sao} sao`} />
        <span>
          Đi ngày {formatDateOnly(review.ngay_khoi_hanh)} · {review.so_luong_khach} khách
        </span>
      </p>
      {review.noi_dung ? (
        <p className="review-item__text">{review.noi_dung}</p>
      ) : (
        <p className="review-item__text review-item__text--empty">Khách hàng không để lại nhận xét.</p>
      )}
    </div>
  </li>
);

const ListSkeleton = () => (
  <ul className="review-list" aria-hidden="true">
    {[1, 2].map((item) => (
      <li key={item} className="review-item">
        <span className="skeleton review-item__avatar" />
        <div className="review-item__body">
          <div className="skeleton review-item__skeleton-line" />
          <div className="skeleton review-item__skeleton-line review-item__skeleton-line--long" />
        </div>
      </li>
    ))}
  </ul>
);

const TourReviews = ({ tourId, sectionId }) => {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  const loadReviews = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setError('');
    try {
      const result = await getTourReviews(tourId, { page, limit: PAGE_SIZE });
      if (requestId === latestRequest.current) setData(result);
    } catch (err) {
      if (requestId === latestRequest.current) setError(getErrorMessage(err));
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false);
    }
  }, [tourId, page]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const changePage = (nextPage) => {
    setPage(nextPage);
    // Về đầu mục đánh giá (mục có scroll-margin chừa chỗ cho navbar dính)
    document.getElementById(sectionId)?.scrollIntoView({ block: 'start' });
  };

  const summary = data?.tong_hop;

  return (
    <>
      <div className="tour-detail__section-head">
        <h2 className="tour-detail__heading">Đánh giá từ khách hàng</h2>
        {summary?.so_luot_danh_gia > 0 && (
          <span className="tour-detail__head-note">Đánh giá từ khách hàng đã tham gia tour</span>
        )}
      </div>

      {error && (
        <div className="alert alert--error alert--retry" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không tải được đánh giá. {error}</span>
          <button type="button" className="btn btn--outline btn--sm" onClick={loadReviews}>
            <FontAwesomeIcon icon={faRotateRight} />
            Thử lại
          </button>
        </div>
      )}

      {!error && !data && (
        <>
          <div className="skeleton review-summary__skeleton" />
          <ListSkeleton />
        </>
      )}

      {!error && data && summary.so_luot_danh_gia === 0 && (
        <p className="tour-detail__muted">
          Tour chưa có đánh giá. Khách hàng đã tham gia tour có thể gửi đánh giá trong mục Đơn của tôi sau khi chuyến đi hoàn tất.
        </p>
      )}

      {!error && data && summary.so_luot_danh_gia > 0 && (
        <>
          <ReviewSummary summary={summary} />
          <ul className={`review-list${isLoading ? ' review-list--loading' : ''}`}>
            {data.items.map((review) => (
              <ReviewItem key={review.ma_danh_gia} review={review} />
            ))}
          </ul>
          <Pagination
            pagination={data.pagination}
            itemLabel="đánh giá"
            onPageChange={changePage}
            disabled={isLoading}
            showSummary={false}
          />
        </>
      )}
    </>
  );
};

export default TourReviews;
