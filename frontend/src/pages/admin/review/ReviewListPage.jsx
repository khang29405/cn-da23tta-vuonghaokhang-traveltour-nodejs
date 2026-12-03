import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowUpRightFromSquare,
  faCircleCheck,
  faCircleExclamation,
  faEye,
  faEyeSlash,
  faRotateRight,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import Pagination from '../../../components/Pagination/Pagination.jsx';
import StarRating from '../../../components/StarRating/StarRating.jsx';
import TourPicker from './TourPicker.jsx';
import { getAdminReviews, setReviewVisibility } from '../../../api/reviewApi.js';
import { getAdminTours } from '../../../api/tourApi.js';
import { getErrorMessage } from '../../../api/axiosClient.js';
import { ADMIN_PATH } from '../../../config/roles.js';
import { formatBookingCode, formatDateOnly, formatDateTime, formatTourCode } from '../../../utils/format.js';
import './ReviewListPage.css';

const COLUMN_COUNT = 6;
const FILTER_KEYS = ['tourId', 'rating', 'visibility'];
const VISIBILITY_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'visible', label: 'Đang hiện' },
  { value: 'hidden', label: 'Đang ẩn' },
];
const RATING_OPTIONS = [5, 4, 3, 2, 1];
// Nội dung dài hơn chừng này thì thu gọn, bấm "Xem thêm" để đọc hết
const LONG_CONTENT = 160;

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

// API tour quản trị trả tối đa 50 tour mỗi trang: tải lần lượt đến hết để ô lọc có đủ tour
const loadAllTours = async () => {
  const tours = [];
  for (let page = 1; ; page += 1) {
    const { items, pagination } = await getAdminTours({ page, limit: 50 });
    tours.push(...items);
    if (page >= pagination.totalPages) return tours;
  }
};

const ReviewContent = ({ text }) => {
  const [expanded, setExpanded] = useState(false);
  if (!text) return <span className="review-table__empty-text">Không có nhận xét</span>;
  const isLong = text.length > LONG_CONTENT;
  return (
    <>
      <p className={`review-table__text${isLong && !expanded ? ' review-table__text--clamped' : ''}`}>{text}</p>
      {isLong && (
        <button type="button" className="review-table__more" onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}
    </>
  );
};

const ReviewListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  const hasFilter = Boolean(filters.tourId || filters.rating);
  const { tourId, rating, visibility } = filters;

  const [tours, setTours] = useState([]);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const latestRequest = useRef(0);

  const goToPage = useCallback(
    (nextPage, options) =>
      setSearchParams((current) => {
        if (nextPage > 1) current.set('page', nextPage);
        else current.delete('page');
        return current;
      }, options),
    [setSearchParams],
  );

  const changeFilters = useCallback(
    (changes) =>
      setSearchParams(
        (current) => {
          Object.entries(changes).forEach(([key, value]) => {
            if (value) current.set(key, value);
            else current.delete(key);
          });
          current.delete('page');
          return current;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  // Danh sách tour chỉ để đổ vào ô lọc; tải lỗi thì ô lọc chỉ còn "Tất cả tour", bảng đánh giá vẫn dùng được
  useEffect(() => {
    loadAllTours()
      .then(setTours)
      .catch(() => {});
  }, []);

  const loadReviews = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const result = await getAdminReviews({ page, tourId, rating, visibility });
      if (requestId !== latestRequest.current) return;
      setData(result);
      if (result.pagination.page !== page) goToPage(result.pagination.page, { replace: true });
    } catch (error) {
      if (requestId === latestRequest.current) setLoadError(getErrorMessage(error));
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false);
    }
  }, [page, tourId, rating, visibility, goToPage]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  // Ẩn/hiện đổi được lại ngay nên không hỏi xác nhận. Đang lọc theo trạng thái thì tải lại để dòng vừa đổi rời khỏi bảng
  const toggleVisibility = async (review) => {
    const nextVisible = !review.trang_thai_hien_thi;
    setUpdatingId(review.ma_danh_gia);
    setNotice(null);
    try {
      await setReviewVisibility(review.ma_danh_gia, nextVisible);
      setNotice({
        type: 'success',
        text: nextVisible
          ? `Đã hiện lại đánh giá của ${review.ho_ten} cho tour "${review.ten_tour}".`
          : `Đã ẩn đánh giá của ${review.ho_ten}. Đánh giá không còn hiện ở trang tour và không tính vào điểm trung bình.`,
      });
      if (visibility) await loadReviews();
      else {
        setData((current) => ({
          ...current,
          items: current.items.map((item) =>
            item.ma_danh_gia === review.ma_danh_gia ? { ...item, trang_thai_hien_thi: nextVisible } : item,
          ),
        }));
      }
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setUpdatingId(null);
    }
  };

  const reviews = data?.items ?? [];

  const renderRows = () => {
    if (reviews.length === 0) {
      let emptyText = 'Chưa có đánh giá nào.';
      if (isLoading) emptyText = 'Đang tải danh sách...';
      else if (hasFilter) emptyText = 'Không có đánh giá nào khớp với bộ lọc.';
      else if (visibility === 'hidden') emptyText = 'Không có đánh giá nào đang bị ẩn.';
      return (
        <tr>
          <td colSpan={COLUMN_COUNT} className="review-table__empty">
            {emptyText}
          </td>
        </tr>
      );
    }
    return reviews.map((review) => (
      <tr key={review.ma_danh_gia} className={review.trang_thai_hien_thi ? undefined : 'review-table__row--hidden'}>
        <td className="review-table__tour">
          <a href={`/tour/${review.ma_tour}`} target="_blank" rel="noreferrer" className="review-table__tour-name">
            {review.ten_tour}
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
          </a>
          <span className="review-table__sub">
            {formatTourCode(review.ma_tour)} · Đi ngày {formatDateOnly(review.ngay_khoi_hanh)}
          </span>
        </td>
        <td className="review-table__customer">
          <span className="review-table__strong">{review.ho_ten}</span>
          <span className="review-table__sub">{review.email}</span>
          <Link to={`${ADMIN_PATH}/don-dat-tour/${review.ma_don}`} className="review-table__order">
            Đơn {formatBookingCode(review.ma_don, review.ngay_dat)}
          </Link>
        </td>
        <td>
          <StarRating value={review.so_sao} size="sm" label={`${review.so_sao} sao`} />
          <span className="review-table__sub">{review.so_sao}/5</span>
        </td>
        <td className="review-table__content">
          <ReviewContent text={review.noi_dung} />
          <span className="review-table__sub">{formatDateTime(review.ngay_danh_gia)}</span>
        </td>
        <td>
          <span className={`status-badge status-badge--${review.trang_thai_hien_thi ? 'visible' : 'hidden'}`}>
            {review.trang_thai_hien_thi ? 'Đang hiện' : 'Đang ẩn'}
          </span>
        </td>
        <td className="review-table__action">
          <button
            type="button"
            className={`btn btn--outline btn--sm${review.trang_thai_hien_thi ? ' review-table__hide' : ''}`}
            onClick={() => toggleVisibility(review)}
            disabled={updatingId === review.ma_danh_gia}
          >
            <FontAwesomeIcon icon={review.trang_thai_hien_thi ? faEyeSlash : faEye} />
            {review.trang_thai_hien_thi ? 'Ẩn' : 'Hiện'}
          </button>
        </td>
      </tr>
    ));
  };

  return (
    <>
      <div className="review-list__toolbar">
        <h1 className="dashboard-page__title review-list__title">
          Đánh giá <span className="review-list__count">{data ? `(${data.pagination.total})` : ''}</span>
        </h1>
        <button type="button" className="btn btn--outline btn--sm" onClick={loadReviews} disabled={isLoading}>
          <FontAwesomeIcon icon={faRotateRight} />
          Tải lại
        </button>
      </div>

      <div className="page-tabs" role="tablist" aria-label="Lọc theo trạng thái hiển thị">
        {VISIBILITY_TABS.map(({ value, label }) => (
          <button
            key={value || 'all'}
            type="button"
            role="tab"
            aria-selected={visibility === value}
            className={`page-tabs__tab${visibility === value ? ' page-tabs__tab--active' : ''}`}
            onClick={() => changeFilters({ visibility: value })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="review-filters">
        <TourPicker tours={tours} value={tourId} onChange={(value) => changeFilters({ tourId: value })} />
        <select
          className="input review-filters__rating"
          value={rating}
          onChange={(event) => changeFilters({ rating: event.target.value })}
          aria-label="Lọc theo số sao"
        >
          <option value="">Mọi số sao</option>
          {RATING_OPTIONS.map((star) => (
            <option key={star} value={star}>
              {star} sao
            </option>
          ))}
        </select>
        {hasFilter && (
          <button
            type="button"
            className="btn btn--outline review-filters__clear"
            onClick={() => changeFilters({ tourId: '', rating: '' })}
          >
            <FontAwesomeIcon icon={faXmark} />
            Xóa bộ lọc
          </button>
        )}
      </div>

      {notice && (
        <p
          className={`alert alert--${notice.type} review-list__notice`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faCircleCheck} />
          {notice.text}
        </p>
      )}

      {loadError ? (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {loadError}
        </p>
      ) : (
        <>
          <div className={`review-table__wrapper${isLoading && reviews.length > 0 ? ' review-table__wrapper--loading' : ''}`}>
            <table className="review-table">
              <thead>
                <tr>
                  <th scope="col">Tour</th>
                  <th scope="col">Người đánh giá</th>
                  <th scope="col">Số sao</th>
                  <th scope="col">Nội dung</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col" className="review-table__action">
                    <span className="visually-hidden">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>{renderRows()}</tbody>
            </table>
          </div>
          {data && (
            <Pagination pagination={data.pagination} itemLabel="đánh giá" onPageChange={goToPage} disabled={isLoading} />
          )}
        </>
      )}
    </>
  );
};

export default ReviewListPage;
