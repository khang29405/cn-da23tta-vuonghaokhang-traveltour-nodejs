import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleExclamation,
  faRotateRight,
  faChevronRight,
  faSliders,
  faXmark,
  faMapLocationDot,
  faArrowDownWideShort,
} from '@fortawesome/free-solid-svg-icons';
import TourCard, { TourCardSkeleton } from '../../components/TourCard/TourCard.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import TourSearchFilters from './TourSearchFilters.jsx';
import TourSearchPanel from '../../components/SearchFields/TourSearchPanel.jsx';
import SelectMenu from '../../components/SearchFields/SelectMenu.jsx';
import { getPriceLabel } from './priceRanges.js';
import { getDurationLabel } from './durationRanges.js';
import { getTours } from '../../api/publicTourApi.js';
import { getTourTypes, getDestinations, getDeparturePoints, getTransports } from '../../api/categoryApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { normalizeSearchText } from '../../utils/text.js';
import { formatDateOnly, formatWeekdayShort } from '../../utils/format.js';
import BackToTopButton from '../../components/BackToTopButton/BackToTopButton.jsx';
import './ToursPage.css';

const PAGE_SIZE = 12;

// Trùng tên tham số query của GET /api/tours, nên URL trang và URL API giống nhau
const FILTER_KEYS = [
  'keyword',
  'tourType',
  'destination',
  'departurePoint',
  'transport',
  'minPrice',
  'maxPrice',
  'minDays',
  'maxDays',
  'departureFrom',
];

// Bộ lọc ở cột lọc; các khóa còn lại (từ khóa, điểm đến, điểm khởi hành, ngày) thuộc khung tìm kiếm
const SIDEBAR_KEYS = ['tourType', 'transport', 'minPrice', 'maxPrice', 'minDays', 'maxDays'];

const SORT_OPTIONS = [
  { value: '', label: 'Khởi hành gần nhất' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' },
  { value: 'newest', label: 'Tour mới nhất' },
  { value: 'rating', label: 'Đánh giá cao nhất' },
];

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

// Tham số gửi GET /api/tours từ chuỗi query của trang; bỏ tham số rỗng và tham số lạ
const toApiParams = (search) => {
  const query = new URLSearchParams(search);
  const params = { page: parsePage(query.get('page')), limit: PAGE_SIZE };
  [...FILTER_KEYS, 'sort'].forEach((key) => {
    const value = query.get(key);
    if (value) params[key] = value;
  });
  return params;
};

const isDateValue = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

const findName = (list, idKey, nameKey, value) =>
  list?.find((item) => String(item[idKey]) === value)?.[nameKey] ?? `Mã ${value}`;

// Nhãn các bộ lọc đang chọn ở cột lọc; mỗi nhãn kèm các khóa URL cần xóa khi bấm bỏ.
// Điều kiện của khung tìm kiếm không có nhãn vì đã hiện ngay trong các ô của khung
const buildActiveFilters = (filters, categories) => {
  const active = [];
  if (filters.tourType) {
    active.push({
      keys: ['tourType'],
      label: findName(categories?.tourTypes, 'ma_loai_tour', 'ten_loai_tour', filters.tourType),
    });
  }
  if (filters.minPrice || filters.maxPrice) {
    active.push({ keys: ['minPrice', 'maxPrice'], label: getPriceLabel(filters) });
  }
  if (filters.minDays || filters.maxDays) {
    active.push({ keys: ['minDays', 'maxDays'], label: getDurationLabel(filters) });
  }
  if (filters.transport) {
    active.push({
      keys: ['transport'],
      label: findName(categories?.transports, 'ma_phuong_tien', 'ten_phuong_tien', filters.transport),
    });
  }
  return active;
};

// Tiêu đề kết quả nói lại đúng điều kiện của khung tìm kiếm, để biết danh sách bên dưới đang là tour gì
const buildHeading = (filters, categories) => {
  if (filters.destination) {
    const name = categories?.destinations.find((item) => String(item.ma_diem_den) === filters.destination)?.ten_diem_den;
    return name ? `Tour đi ${name}` : 'Tour du lịch';
  }
  return filters.keyword ? `Tour khớp “${filters.keyword}”` : 'Tất cả tour';
};

// Tải lỗi thì bỏ phần số tour (đã có khung báo lỗi bên dưới), chỉ giữ điều kiện đang tìm
const buildSummary = (filters, categories, data, loadError) => {
  const parts = [];
  if (data) parts.push(`Tìm thấy ${data.pagination.total} tour`);
  else if (!loadError) parts.push('Đang tìm tour…');
  if (filters.departurePoint && categories) {
    parts.push(
      `khởi hành từ ${findName(categories.departurePoints, 'ma_diem_khoi_hanh', 'ten_diem_khoi_hanh', filters.departurePoint)}`,
    );
  }
  if (isDateValue(filters.departureFrom)) {
    parts.push(`đi từ ${formatWeekdayShort(filters.departureFrom)}, ${formatDateOnly(filters.departureFrom)}`);
  }
  const summary = parts.join(' · ');
  return summary.charAt(0).toUpperCase() + summary.slice(1);
};

const renderSortValue = (option) => (
  <>
    <FontAwesomeIcon icon={faArrowDownWideShort} className="tours-sort__icon" />
    <span className="tours-sort__prefix">Sắp xếp: </span>
    <strong>{option.label}</strong>
  </>
);

const ToursPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = searchParams.get('sort') ?? '';
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  // Là chuỗi nên danh sách chỉ tải lại khi URL thật sự đổi
  const search = searchParams.toString();

  // Chữ trong ô "Bạn muốn đi đâu?" và điểm đến đi kèm; chữ tự gõ chỉ áp dụng khi bấm Tìm tour
  const [textSearch, setTextSearch] = useState({ keyword: '', destination: '' });
  const [syncedText, setSyncedText] = useState(null);
  const [categories, setCategories] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const latestRequest = useRef(0);

  const activeFilters = buildActiveFilters(filters, categories);
  const hasConditions = FILTER_KEYS.some((key) => filters[key]);

  // URL đổi (Xóa bộ lọc, nút Back, link ở footer) thì ô tìm hiện theo URL: lọc theo điểm đến thì hiện tên nơi đó
  const textKey = `${filters.keyword}|${filters.destination}|${categories ? 'loaded' : ''}`;
  if (syncedText !== textKey) {
    setSyncedText(textKey);
    const destinationName = filters.destination
      ? categories?.destinations.find((item) => String(item.ma_diem_den) === filters.destination)?.ten_diem_den
      : null;
    setTextSearch({ keyword: destinationName ?? filters.keyword, destination: filters.destination });
  }

  useEffect(() => {
    if (!isFilterOpen) return undefined;
    const closeOnEscape = (event) => event.key === 'Escape' && setIsFilterOpen(false);
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isFilterOpen]);

  // Danh mục chỉ để đổ vào bộ lọc; tải lỗi thì bộ lọc chỉ còn lựa chọn "Tất cả", danh sách tour vẫn dùng được
  useEffect(() => {
    Promise.all([getTourTypes(), getDestinations(), getDeparturePoints(), getTransports()])
      .then(([tourTypes, destinations, departurePoints, transports]) =>
        setCategories({ tourTypes, destinations, departurePoints, transports }),
      )
      .catch(() => setCategories({ tourTypes: [], destinations: [], departurePoints: [], transports: [] }));
  }, []);

  const searchDestinations = useMemo(
    () =>
      categories?.destinations.map((destination) => ({
        ...destination,
        searchText: normalizeSearchText(`${destination.ten_diem_den} ${destination.tinh_thanh}`),
      })) ?? null,
    [categories],
  );

  const goToPage = useCallback(
    (nextPage, options) =>
      setSearchParams((current) => {
        if (nextPage > 1) current.set('page', nextPage);
        else current.delete('page');
        return current;
      }, options),
    [setSearchParams],
  );

  // Đổi bộ lọc hoặc cách sắp xếp thì quay về trang 1
  const changeParams = useCallback(
    (changes) =>
      setSearchParams((current) => {
        Object.entries(changes).forEach(([key, value]) => {
          if (value) current.set(key, value);
          else current.delete(key);
        });
        current.delete('page');
        return current;
      }),
    [setSearchParams],
  );

  const clearKeys = (keys) => changeParams(Object.fromEntries(keys.map((key) => [key, ''])));
  const clearFilters = () => clearKeys(SIDEBAR_KEYS);
  const clearAll = () => clearKeys(FILTER_KEYS);

  const loadTours = useCallback(async () => {
    // Đổi bộ lọc, chuyển trang liên tục: chỉ nhận kết quả của lần gọi mới nhất
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setLoadError('');
    const params = toApiParams(search);
    try {
      const result = await getTours(params);
      if (requestId !== latestRequest.current) return;
      setData(result);
      // Backend đưa số trang vượt quá về trang cuối
      if (result.pagination.page !== params.page) goToPage(result.pagination.page, { replace: true });
    } catch (error) {
      if (requestId === latestRequest.current) setLoadError(getErrorMessage(error));
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false);
    }
  }, [search, goToPage]);

  useEffect(() => {
    loadTours();
  }, [loadTours]);

  // Chọn điểm khởi hành, ngày hay điểm đến trong gợi ý thì lọc luôn vì kết quả nằm ngay bên dưới;
  // chữ tự gõ chờ bấm Tìm tour. Chọn điểm đến thì lọc theo mã điểm đến (ra mọi tour tới đó) thay cho tìm theo tên
  const changeSearch = (changes) => {
    if ('keyword' in changes) setTextSearch({ keyword: changes.keyword, destination: changes.destination ?? '' });
    const applied = {};
    if ('departurePoint' in changes) applied.departurePoint = changes.departurePoint;
    if ('departureFrom' in changes) applied.departureFrom = changes.departureFrom;
    if (changes.destination) Object.assign(applied, { destination: changes.destination, keyword: '' });
    if (Object.keys(applied).length > 0) changeParams(applied);
  };

  const submitSearch = () =>
    changeParams({
      destination: textSearch.destination,
      keyword: textSearch.destination ? '' : textSearch.keyword.trim(),
    });

  const changePage = (nextPage) => {
    goToPage(nextPage);
    window.scrollTo({ top: 0 });
  };

  const tours = data?.items ?? [];
  const total = data?.pagination.total ?? 0;

  const renderResults = () => {
    if (loadError) {
      return (
        <div className="alert alert--error alert--retry" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không tải được danh sách tour. {loadError}</span>
          <div className="alert__actions">
            {hasConditions && (
              <button type="button" className="btn btn--outline btn--sm" onClick={clearAll}>
                Xóa bộ lọc
              </button>
            )}
            <button type="button" className="btn btn--outline btn--sm" onClick={loadTours}>
              <FontAwesomeIcon icon={faRotateRight} />
              Thử lại
            </button>
          </div>
        </div>
      );
    }

    if (!data) {
      return (
        <ul className="tours-page__grid" aria-busy="true" aria-label="Đang tải danh sách tour">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index}>
              <TourCardSkeleton />
            </li>
          ))}
        </ul>
      );
    }

    if (tours.length === 0) {
      return hasConditions ? (
        <div className="tours-page__empty">
          <FontAwesomeIcon icon={faMapLocationDot} className="tours-page__empty-icon" />
          <p className="tours-page__empty-title">Không tìm thấy tour phù hợp</p>
          <button type="button" className="btn btn--outline btn--sm" onClick={clearAll}>
            <FontAwesomeIcon icon={faXmark} />
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className="tours-page__empty">
          <p>Hiện chưa có tour nào đang mở bán. Mời bạn quay lại sau.</p>
        </div>
      );
    }

    return (
      <>
        {/* key đổi theo danh sách tour nên mỗi lần kết quả đổi, các thẻ chạy lại hiệu ứng hiện dần */}
        <ul
          key={`${data.pagination.page}-${tours.map((tour) => tour.ma_tour).join('-')}`}
          className={`tours-page__grid${isLoading ? ' tours-page__grid--loading' : ''}`}
          aria-busy={isLoading}
        >
          {tours.map((tour, index) => (
            <li key={tour.ma_tour} className="tours-page__item" style={{ '--item-index': index }}>
              <TourCard tour={tour} />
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
    <div className="container tours-page">
      <nav className="breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <FontAwesomeIcon icon={faChevronRight} />
        <span aria-current="page">Tour du lịch</span>
      </nav>

      <TourSearchPanel
        compact
        className="tours-page__search"
        value={{ ...textSearch, departurePoint: filters.departurePoint, departureFrom: filters.departureFrom }}
        destinations={searchDestinations}
        departurePoints={categories?.departurePoints ?? []}
        onChange={changeSearch}
        onSubmit={submitSearch}
        openDateAfterDestination={false}
      />

      <div className="tours-page__layout">
        <aside
          id="tour-filters"
          className={`tours-page__filters${isFilterOpen ? ' tours-page__filters--open' : ''}`}
          aria-label="Bộ lọc tour"
        >
          <div className="tours-page__filters-header">
            <h2 className="tours-page__filters-title">
              <FontAwesomeIcon icon={faSliders} />
              Bộ lọc
            </h2>
            {activeFilters.length > 0 && (
              <button type="button" className="tours-page__clear" onClick={clearFilters}>
                Xóa bộ lọc
              </button>
            )}
            <button
              type="button"
              className="tours-page__filters-close"
              onClick={() => setIsFilterOpen(false)}
              aria-label="Đóng bộ lọc"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
          <TourSearchFilters filters={filters} categories={categories} onChange={changeParams} />
          <div className="tours-page__filters-footer">
            <button type="button" className="btn btn--primary" onClick={() => setIsFilterOpen(false)}>
              {data ? `Xem ${total} tour` : 'Xem kết quả'}
            </button>
          </div>
        </aside>

        <section className="tours-page__results" aria-label="Kết quả tìm kiếm">
          <div className="tours-results__head">
            <div className="tours-results__heading">
              <h1 className="tours-results__title">{buildHeading(filters, categories)}</h1>
              <p className="tours-results__summary" aria-live="polite">
                {buildSummary(filters, categories, data, loadError)}
              </p>
            </div>
            {/* Nút Bộ lọc chỉ hiện khi cột lọc bị ẩn (màn hình nhỏ); sắp xếp nằm bên phải */}
            <div className="tours-toolbar">
              <button
                type="button"
                className="tours-page__control tours-toolbar__filter-toggle"
                aria-expanded={isFilterOpen}
                aria-controls="tour-filters"
                onClick={() => setIsFilterOpen((open) => !open)}
              >
                <FontAwesomeIcon icon={faSliders} />
                Bộ lọc{activeFilters.length > 0 && ` (${activeFilters.length})`}
              </button>
              <SelectMenu
                id="tour-sort"
                value={sort}
                options={SORT_OPTIONS}
                onChange={(value) => changeParams({ sort: value })}
                listLabel="Sắp xếp"
                renderValue={renderSortValue}
                className="tours-sort"
                triggerClassName="tours-page__control"
              />
            </div>
          </div>
          {activeFilters.length > 0 && (
            <ul className="active-filters" aria-label="Bộ lọc đang chọn">
              {activeFilters.map(({ keys, label }) => (
                <li key={keys.join()}>
                  <button
                    type="button"
                    className="active-filters__chip"
                    onClick={() => changeParams(Object.fromEntries(keys.map((key) => [key, ''])))}
                    aria-label={`Bỏ bộ lọc ${label}`}
                  >
                    {label}
                    <FontAwesomeIcon icon={faXmark} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {renderResults()}
        </section>
      </div>
      <BackToTopButton />
    </div>
  );
};

export default ToursPage;
