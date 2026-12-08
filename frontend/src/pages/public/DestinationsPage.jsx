import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChevronRight,
  faCircleExclamation,
  faLocationDot,
  faMagnifyingGlass,
  faMapLocationDot,
  faRotateRight,
  faUserGroup,
  faXmark,
  faArrowDownWideShort,
} from '@fortawesome/free-solid-svg-icons';
import TourImage from '../../components/TourImage/TourImage.jsx';
import SelectMenu from '../../components/SearchFields/SelectMenu.jsx';
import BackToTopButton from '../../components/BackToTopButton/BackToTopButton.jsx';
import { getTourDestinations } from '../../api/publicTourApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import { formatPrice } from '../../utils/format.js';
import { normalizeSearchText } from '../../utils/text.js';
import './DestinationsPage.css';

const byName = (a, b) => a.ten_diem_den.localeCompare(b.ten_diem_den, 'vi');

// API đã xếp theo lượt đặt nên "Được đặt nhiều" giữ nguyên thứ tự; các cách khác sắp lại ở giao diện
const SORT_OPTIONS = [
  { value: '', label: 'Được đặt nhiều' },
  { value: 'price', label: 'Giá thấp nhất', compare: (a, b) => a.gia_thap_nhat - b.gia_thap_nhat },
  { value: 'tours', label: 'Nhiều tour nhất', compare: (a, b) => b.so_tour - a.so_tour },
  { value: 'name', label: 'Tên A – Z', compare: byName },
];

const renderSortValue = (option) => (
  <>
    <FontAwesomeIcon icon={faArrowDownWideShort} className="destinations-sort__icon" />
    <strong>{option.label}</strong>
  </>
);

const DestinationCard = ({ destination }) => (
  <Link to={`/tour?destination=${destination.ma_diem_den}`} className="destination-card">
    <div className="destination-card__media">
      <TourImage src={toAssetUrl(destination.anh_dai_dien)} alt="" imageClassName="destination-card__img" lazy />
      {destination.so_khach_dat > 0 && (
        <span className="destination-card__booked">
          <FontAwesomeIcon icon={faUserGroup} />
          {destination.so_khach_dat} khách đã đặt
        </span>
      )}
    </div>
    <div className="destination-card__body">
      <h2 className="destination-card__name">{destination.ten_diem_den}</h2>
      <p className="destination-card__province">
        <FontAwesomeIcon icon={faLocationDot} />
        {destination.tinh_thanh}
      </p>
      {destination.mo_ta_ngan && <p className="destination-card__desc">{destination.mo_ta_ngan}</p>}
      <div className="destination-card__footer">
        <span className="destination-card__tours">{destination.so_tour} tour</span>
        <span className="destination-card__price">
          từ <strong>{formatPrice(destination.gia_thap_nhat)}</strong>
        </span>
      </div>
    </div>
  </Link>
);

const DestinationCardSkeleton = () => (
  <div className="destination-card destination-card--skeleton" aria-hidden="true">
    <div className="destination-card__media skeleton" />
    <div className="destination-card__body">
      <span className="skeleton destination-card__line" />
      <span className="skeleton destination-card__line destination-card__line--short" />
      <span className="skeleton destination-card__line" />
    </div>
  </div>
);

// Mọi điểm đến đang có tour; bấm một nơi thì sang trang /tour lọc theo nơi đó.
// Từ khóa và cách sắp xếp nằm trên URL để bấm Back từ trang tour quay về vẫn giữ nguyên
const DestinationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get('q') ?? '';
  const sort = SORT_OPTIONS.some((option) => option.value === searchParams.get('sort')) ? searchParams.get('sort') : '';
  const [destinations, setDestinations] = useState(null);
  const [loadError, setLoadError] = useState('');

  // Tải mới mỗi lần vào trang để số tour, số khách đã đặt luôn đúng (menu trên navbar thì dùng bản đã tải)
  const fetchDestinations = useCallback(
    () =>
      getTourDestinations()
        .then(setDestinations)
        .catch((error) => setLoadError(getErrorMessage(error))),
    [],
  );

  useEffect(() => {
    fetchDestinations();
  }, [fetchDestinations]);

  const retry = () => {
    setLoadError('');
    fetchDestinations();
  };

  // Gõ từng chữ thì thay mục lịch sử hiện tại, không tạo thêm mục cho mỗi phím
  const changeParam = (key, value) =>
    setSearchParams(
      (current) => {
        if (value) current.set(key, value);
        else current.delete(key);
        return current;
      },
      { replace: true },
    );

  const shown = useMemo(() => {
    if (!destinations) return [];
    const query = normalizeSearchText(keyword).trim();
    const matched = query
      ? destinations.filter((item) => normalizeSearchText(`${item.ten_diem_den} ${item.tinh_thanh}`).includes(query))
      : destinations;
    const { compare } = SORT_OPTIONS.find((option) => option.value === sort);
    return compare ? [...matched].sort((a, b) => compare(a, b) || byName(a, b)) : matched;
  }, [destinations, keyword, sort]);

  const renderContent = () => {
    if (loadError) {
      return (
        <div className="alert alert--error alert--retry" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không tải được danh sách điểm đến. {loadError}</span>
          <button type="button" className="btn btn--outline btn--sm" onClick={retry}>
            <FontAwesomeIcon icon={faRotateRight} />
            Thử lại
          </button>
        </div>
      );
    }

    if (!destinations) {
      return (
        <ul className="destinations-page__grid" aria-busy="true" aria-label="Đang tải danh sách điểm đến">
          {Array.from({ length: 8 }, (_, index) => (
            <li key={index}>
              <DestinationCardSkeleton />
            </li>
          ))}
        </ul>
      );
    }

    if (shown.length === 0) {
      return (
        <div className="destinations-page__empty">
          <FontAwesomeIcon icon={faMapLocationDot} className="destinations-page__empty-icon" />
          <p className="destinations-page__empty-title">
            {keyword ? `Không có điểm đến nào khớp “${keyword.trim()}”` : 'Hiện chưa có điểm đến nào đang mở bán tour'}
          </p>
          {keyword && (
            <button type="button" className="btn btn--outline btn--sm" onClick={() => changeParam('q', '')}>
              <FontAwesomeIcon icon={faXmark} />
              Xóa từ khóa
            </button>
          )}
        </div>
      );
    }

    return (
      <ul className="destinations-page__grid">
        {shown.map((destination) => (
          <li key={destination.ma_diem_den}>
            <DestinationCard destination={destination} />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="container destinations-page">
      <nav className="breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <FontAwesomeIcon icon={faChevronRight} />
        <span aria-current="page">Điểm đến</span>
      </nav>

      <div className="destinations-page__head">
        <div>
          <h1 className="destinations-page__title">Điểm đến</h1>
          <p className="destinations-page__summary" aria-live="polite">
            {destinations
              ? keyword
                ? `${shown.length} / ${destinations.length} điểm đến khớp từ khóa`
                : `${destinations.length} điểm đến đang có tour`
              : 'Đang tải…'}
          </p>
        </div>

        <div className="destinations-page__tools">
          <div className="search-field destinations-search">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="search-field__icon" />
            <input
              type="text"
              enterKeyHint="search"
              className="input destinations-search__input"
              aria-label="Tìm điểm đến theo tên hoặc tỉnh"
              placeholder="Huế, Sa Pa..."
              maxLength={100}
              value={keyword}
              onChange={(event) => changeParam('q', event.target.value)}
            />
            {keyword && (
              <button
                type="button"
                className="search-field__clear"
                aria-label="Xóa từ khóa"
                onClick={() => changeParam('q', '')}
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            )}
          </div>
          <SelectMenu
            id="destination-sort"
            value={sort}
            options={SORT_OPTIONS}
            onChange={(value) => changeParam('sort', value)}
            listLabel="Sắp xếp điểm đến"
            renderValue={renderSortValue}
            className="destinations-sort"
            triggerClassName="destinations-sort__trigger"
          />
        </div>
      </div>

      {renderContent()}
      <BackToTopButton />
    </div>
  );
};

export default DestinationsPage;
