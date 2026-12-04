import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faChevronRight, faCircleExclamation, faHeart, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import Pagination from '../../components/Pagination/Pagination.jsx';
import FavoriteTourItem, { FavoriteTourItemSkeleton } from './FavoriteTourItem.jsx';
import { getFavorites } from '../../api/favoriteApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { onFavoriteChanged } from '../../utils/favoriteEvents.js';
import { toDateInputValue } from '../../utils/format.js';
import './FavoritesPage.css';

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

const FavoritesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const today = toDateInputValue(new Date());

  const loadFavorites = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const result = await getFavorites({ page });
      setData(result);
      // Bỏ tour cuối của trang cuối thì server trả trang trước đó: ghi lại số trang đúng lên URL
      if (result.pagination.page !== page) {
        setSearchParams(result.pagination.page > 1 ? { page: String(result.pagination.page) } : {}, { replace: true });
      }
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [page, setSearchParams]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  // Bỏ tim (hoặc hoàn tác ở thông báo góc dưới) thì tải lại: tour biến mất/quay lại, chỗ trống được lấp từ trang sau
  useEffect(() => onFavoriteChanged(loadFavorites), [loadFavorites]);

  const changePage = (nextPage) => {
    setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {});
    window.scrollTo({ top: 0 });
  };

  const tours = data?.items ?? [];
  const total = data?.pagination.total ?? 0;

  const renderContent = () => {
    if (loadError) {
      return (
        <div className="alert alert--error favorites-page__error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không tải được danh sách tour yêu thích. {loadError}</span>
          <button type="button" className="btn btn--outline btn--sm" onClick={loadFavorites}>
            <FontAwesomeIcon icon={faRotateRight} />
            Thử lại
          </button>
        </div>
      );
    }

    if (!data) {
      return (
        <div className="favorites-page__list" aria-busy="true" aria-label="Đang tải danh sách tour yêu thích">
          {Array.from({ length: 3 }, (_, index) => (
            <FavoriteTourItemSkeleton key={index} />
          ))}
        </div>
      );
    }

    if (tours.length === 0) {
      return (
        <div className="favorites-page__empty">
          <span className="favorites-page__empty-icon" aria-hidden="true">
            <FontAwesomeIcon icon={faHeart} />
          </span>
          <p className="favorites-page__empty-title">Chưa có tour nào được lưu</p>
          <p className="favorites-page__empty-text">
            Bấm biểu tượng trái tim trên ảnh tour để lưu lại, sau đó so sánh lịch khởi hành, giá và đặt tour ngay tại đây.
          </p>
          <Link to="/tour" className="btn btn--primary">
            Khám phá tour
          </Link>
        </div>
      );
    }

    return (
      <>
        <ul className={`favorites-page__list${isLoading ? ' favorites-page__list--loading' : ''}`} aria-busy={isLoading}>
          {tours.map((tour) => (
            <li key={tour.ma_tour}>
              <FavoriteTourItem tour={tour} today={today} />
            </li>
          ))}
        </ul>
        <Pagination
          pagination={data.pagination}
          itemLabel="tour"
          onPageChange={changePage}
          disabled={isLoading}
          showSummary={false}
        />
      </>
    );
  };

  return (
    <div className="container favorites-page">
      <nav className="breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <FontAwesomeIcon icon={faChevronRight} />
        <span aria-current="page">Tour yêu thích</span>
      </nav>

      <header className="favorites-page__head">
        <div>
          <h1 className="favorites-page__title">Tour yêu thích</h1>
          {total > 0 && <p className="favorites-page__summary">{total} tour đã lưu</p>}
        </div>
        {total > 0 && (
          <Link to="/tour" className="favorites-page__more">
            Tìm thêm tour
            <FontAwesomeIcon icon={faArrowRight} />
          </Link>
        )}
      </header>

      {renderContent()}
    </div>
  );
};

export default FavoritesPage;
