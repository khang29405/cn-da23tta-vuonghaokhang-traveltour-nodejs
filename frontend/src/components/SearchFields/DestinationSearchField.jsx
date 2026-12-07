import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationDot, faMagnifyingGlass, faArrowRight, faXmark } from '@fortawesome/free-solid-svg-icons';
import TourImage from '../TourImage/TourImage.jsx';
import { getTours } from '../../api/publicTourApi.js';
import { useDismiss } from '../../hooks/useDismiss.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import { normalizeSearchText } from '../../utils/text.js';
import { formatDuration, formatPrice } from '../../utils/format.js';
import './SearchFields.css';

const MAX_DESTINATIONS = 3;
const MAX_TOURS = 4;
const TOUR_SEARCH_DELAY = 250;

// Tô đậm đoạn khớp với từ khóa (so khớp không dấu nhưng hiển thị chữ gốc)
const Highlight = ({ text, query }) => {
  const plain = normalizeSearchText(text);
  const start = query ? plain.indexOf(query) : -1;
  if (start < 0 || plain.length !== text.length) return text;
  const end = start + query.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="search-suggest__match">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
};

// Gõ là gợi ý điểm đến và tour; dùng ở trang chủ (khung lớn, thanh thu gọn) và ô tìm của trang /tour.
// destinations: điểm đến đã thêm searchText, có so_tour thì ghi số tour; null khi đang tải.
// onActivate: trang chủ cuộn ô lên đầu màn hình để chừa chỗ cho bảng gợi ý
const DestinationSearchField = ({
  id,
  value,
  destinations,
  onChange,
  onSelectDestination,
  onSearch,
  onActivate,
  className = '',
  inputClassName = 'input',
  icon,
  placeholder,
  ariaLabel,
  tabIndex,
}) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [tourResult, setTourResult] = useState({ query: '', items: [] });
  const [active, setActive] = useState(-1);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const pointerRef = useRef(null);
  const listId = useId();

  const query = normalizeSearchText(value).trim();

  const close = useCallback(() => {
    setIsOpen(false);
    setActive(-1);
  }, []);
  useDismiss(rootRef, isOpen, close);

  const open = () => setIsOpen(true);

  // Chờ khách ngừng gõ một chút mới tìm tour, tránh gửi request theo từng phím
  useEffect(() => {
    if (!isOpen || !query) return undefined;
    const timer = setTimeout(() => {
      getTours({ keyword: query, limit: MAX_TOURS })
        .then((data) => setTourResult({ query, items: data.items }))
        .catch(() => setTourResult({ query, items: [] }));
    }, TOUR_SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [isOpen, query]);

  // Ô còn trống thì chưa có gì để gợi ý; điểm đến nổi bật đã có khu riêng trên trang chủ
  const isShown = isOpen && Boolean(query);
  const isSearchingTours = Boolean(query) && tourResult.query !== query;
  const options = useMemo(() => {
    if (!query) return [];
    const matched = (destinations ?? [])
      .filter((destination) => destination.searchText.includes(query))
      .slice(0, MAX_DESTINATIONS)
      .map((item) => ({ type: 'destination', item }));
    const tours = tourResult.query === query ? tourResult.items.map((item) => ({ type: 'tour', item })) : [];
    return [...matched, ...tours, { type: 'all' }];
  }, [destinations, query, tourResult]);

  // Xóa chữ rồi để con trỏ lại trong ô để gõ tiếp ngay
  const clear = () => {
    onChange('');
    setActive(-1);
    inputRef.current?.focus();
  };

  const choose = (option) => {
    close();
    if (option.type === 'destination') onSelectDestination(option.item);
    else if (option.type === 'tour') navigate(`/tour/${option.item.ma_tour}`);
    else onSearch();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        open();
        return;
      }
      if (!query) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) => Math.min(Math.max(index + step, -1), options.length - 1));
    } else if (event.key === 'Enter' && isOpen && options[active]) {
      // Chưa chọn dòng nào thì Enter gửi form như bình thường
      event.preventDefault();
      choose(options[active]);
    } else if (event.key === 'Tab') {
      close();
    }
  };

  const optionId = (index) => `${listId}-${index}`;
  const optionProps = (option, index) => ({
    id: optionId(index),
    role: 'option',
    'aria-selected': index === active,
    // mousedown giữ focus ở ô nhập để bàn phím vẫn dùng tiếp được sau khi bấm chuột
    onMouseDown: (event) => event.preventDefault(),
    onClick: () => choose(option),
    // Trang vừa tự cuộn thì bảng trượt tới dưới con trỏ đang đứng yên, trình duyệt vẫn báo sự kiện chuột;
    // chỉ đổi dòng đang chọn khi chuột thật sự di chuyển để Enter không chọn nhầm dòng đó
    onMouseMove: (event) => {
      const pointer = `${event.screenX},${event.screenY}`;
      if (pointer === pointerRef.current) return;
      pointerRef.current = pointer;
      setActive(index);
    },
  });

  const destinationOptions = options.filter((option) => option.type === 'destination');
  const tourOptions = options.filter((option) => option.type === 'tour');

  const renderResults = () => (
    <ul className="search-suggest__list" role="listbox" id={listId} aria-label="Gợi ý tìm kiếm">
      {destinationOptions.length > 0 && (
        <li role="presentation" className="search-suggest__heading">
          Điểm đến
        </li>
      )}
      {destinationOptions.map((option) => {
        const index = options.indexOf(option);
        const { item } = option;
        return (
          <li
            key={`d${item.ma_diem_den}`}
            className={`search-suggest__row${index === active ? ' search-suggest__row--active' : ''}`}
            {...optionProps(option, index)}
          >
            <span className="search-suggest__pin">
              <FontAwesomeIcon icon={faLocationDot} />
            </span>
            <span className="search-suggest__row-body">
              <span className="search-suggest__row-title">
                <Highlight text={item.ten_diem_den} query={query} />
              </span>
              <span className="search-suggest__row-meta">
                <Highlight text={item.tinh_thanh} query={query} />
                {item.so_tour !== undefined && ` · Có ${item.so_tour} tour đến đây`}
              </span>
            </span>
          </li>
        );
      })}

      <li role="presentation" className="search-suggest__heading">
        Tour
      </li>
      {isSearchingTours &&
        Array.from({ length: 2 }, (_, index) => (
          <li key={`s${index}`} role="presentation" className="search-suggest__row" aria-hidden="true">
            <span className="skeleton search-suggest__thumb" />
            <span className="search-suggest__row-body">
              <span className="skeleton search-suggest__line" />
              <span className="skeleton search-suggest__line search-suggest__line--short" />
            </span>
          </li>
        ))}
      {!isSearchingTours && tourOptions.length === 0 && (
        <li role="presentation" className="search-suggest__note">
          Không có tour nào có tên khớp “{value.trim()}”.
        </li>
      )}
      {tourOptions.map((option) => {
        const index = options.indexOf(option);
        const { item } = option;
        return (
          <li
            key={`t${item.ma_tour}`}
            className={`search-suggest__row search-suggest__row--tour${index === active ? ' search-suggest__row--active' : ''}`}
            {...optionProps(option, index)}
          >
            <span className="search-suggest__thumb">
              <TourImage src={toAssetUrl(item.anh_dai_dien)} alt="" />
            </span>
            <span className="search-suggest__row-body">
              <span className="search-suggest__row-title">
                <Highlight text={item.ten_tour} query={query} />
              </span>
              <span className="search-suggest__row-meta">
                {formatDuration(item.so_ngay, item.so_dem)} · {item.ten_diem_khoi_hanh}
              </span>
            </span>
            <span className="search-suggest__price">{formatPrice(item.gia)}</span>
          </li>
        );
      })}

      <li
        className={`search-suggest__all${options.length - 1 === active ? ' search-suggest__all--active' : ''}`}
        {...optionProps(options[options.length - 1], options.length - 1)}
      >
        <FontAwesomeIcon icon={faMagnifyingGlass} />
        <span>
          Tìm tất cả tour theo “<strong>{value.trim()}</strong>”
        </span>
        <FontAwesomeIcon icon={faArrowRight} className="search-suggest__all-arrow" />
      </li>
    </ul>
  );

  return (
    <div className={`search-field search-suggest ${className}`} ref={rootRef}>
      {icon && <FontAwesomeIcon icon={icon} className="search-field__icon" />}
      <input
        ref={inputRef}
        id={id}
        name="keyword"
        className={`${inputClassName} search-suggest__input`}
        placeholder={placeholder}
        aria-label={ariaLabel}
        tabIndex={tabIndex}
        maxLength={100}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isShown}
        aria-controls={isShown ? listId : undefined}
        aria-activedescendant={isShown && active >= 0 ? optionId(active) : undefined}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setActive(-1);
          if (!isOpen) open();
        }}
        onFocus={() => {
          open();
          onActivate?.(rootRef.current);
        }}
        onClick={() => !isOpen && open()}
        onKeyDown={handleKeyDown}
      />
      {/* Chỉ xoay khi thật sự đang chờ kết quả tìm tour (bảng gợi ý đang mở), xong thì đổi thành nút xóa */}
      {isShown && isSearchingTours ? (
        <span className="search-field__spinner" role="status" aria-label="Đang tìm gợi ý" />
      ) : (
        value && (
          <button
            type="button"
            className="search-field__clear"
            aria-label="Xóa nội dung tìm kiếm"
            tabIndex={tabIndex}
            onMouseDown={(event) => event.preventDefault()}
            onClick={clear}
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        )
      )}

      {isShown && <div className="search-popover search-suggest__panel">{renderResults()}</div>}
    </div>
  );
};

export default DestinationSearchField;
