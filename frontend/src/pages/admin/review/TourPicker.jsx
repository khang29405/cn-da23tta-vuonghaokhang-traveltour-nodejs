import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import { formatTourCode } from '../../../utils/format.js';
import './TourPicker.css';

// Bỏ dấu và chữ hoa để gõ "da lat" vẫn ra "Đà Lạt"
const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();

// Khớp theo tên tour hoặc mã: "T0009", "t9", "9" đều ra tour mã 9
const matches = (tour, query) => {
  if (!query) return true;
  const code = /^t?0*(\d+)$/i.exec(query);
  if (code && Number(code[1]) === tour.ma_tour) return true;
  return normalize(tour.ten_tour).includes(query);
};

const labelOf = (tour) => `${formatTourCode(tour.ma_tour)} · ${tour.ten_tour}`;

// Ô chọn tour có tìm kiếm thay cho <select> dài khi có nhiều tour. value là mã tour dạng chuỗi ('' = tất cả tour)
const TourPicker = ({ tours, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const selected = tours.find((tour) => String(tour.ma_tour) === value) ?? null;
  const results = useMemo(() => tours.filter((tour) => matches(tour, normalize(query))), [tours, query]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Giữ dòng đang chọn bằng bàn phím luôn trong tầm nhìn của danh sách cuộn
  useEffect(() => {
    if (isOpen) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, isOpen]);

  const open = () => {
    setQuery('');
    setActive(0);
    setIsOpen(true);
  };

  const choose = (tour) => {
    onChange(tour ? String(tour.ma_tour) : '');
    setIsOpen(false);
  };

  const handleKeyDown = (event) => {
    if (!isOpen && ['ArrowDown', 'Enter'].includes(event.key)) {
      event.preventDefault();
      open();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      if (results[active]) choose(results[active]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className={`tour-picker${isOpen ? ' tour-picker--open' : ''}`} ref={rootRef}>
      <FontAwesomeIcon icon={faMagnifyingGlass} className="tour-picker__icon" />
      <input
        type="text"
        className="input tour-picker__input"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label="Lọc theo tour (gõ tên hoặc mã tour)"
        value={isOpen ? query : selected ? labelOf(selected) : ''}
        placeholder={isOpen ? 'Tên hoặc mã tour' : 'Tất cả tour'}
        onFocus={open}
        onClick={() => !isOpen && open()}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />
      {selected ? (
        <button type="button" className="tour-picker__clear" onClick={() => choose(null)} aria-label="Bỏ lọc theo tour">
          <FontAwesomeIcon icon={faXmark} />
        </button>
      ) : (
        <FontAwesomeIcon icon={faChevronDown} className="tour-picker__caret" />
      )}

      {isOpen && (
        <ul className="tour-picker__list" id={listId} role="listbox" ref={listRef}>
          {results.length === 0 ? (
            <li className="tour-picker__empty">Không có tour nào khớp</li>
          ) : (
            results.map((tour, index) => (
              <li
                key={tour.ma_tour}
                role="option"
                aria-selected={String(tour.ma_tour) === value}
                className={`tour-picker__option${index === active ? ' tour-picker__option--active' : ''}${
                  String(tour.ma_tour) === value ? ' tour-picker__option--selected' : ''
                }`}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => {
                  // mousedown thay vì click: chọn trước khi ô nhập mất focus
                  event.preventDefault();
                  choose(tour);
                }}
              >
                <span className="tour-picker__code">{formatTourCode(tour.ma_tour)}</span>
                <span className="tour-picker__name">{tour.ten_tour}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

export default TourPicker;
