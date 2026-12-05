import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import { PAYMENT_STATUS, NOT_FULLY_PAID_FILTER } from '../../config/booking.js';
import './ManageBookingFilters.css';

const SEARCH_DELAY = 400;

const DATE_FIELDS = {
  departure: { label: 'Ngày khởi hành', from: 'departureFrom', to: 'departureTo' },
  booked: { label: 'Ngày đặt', from: 'bookedFrom', to: 'bookedTo' },
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới đặt trước' },
  { value: 'departure', label: 'Ngày khởi hành gần nhất' },
];

const ManageBookingFilters = ({ filters, hasFilter, onChange, onClear }) => {
  const [keyword, setKeyword] = useState(filters.keyword);
  // Lọc theo ngày đặt khi URL đang có ngày đặt, còn lại mặc định ngày khởi hành
  const [dateField, setDateField] = useState(filters.bookedFrom || filters.bookedTo ? 'booked' : 'departure');
  const { from: fromKey, to: toKey } = DATE_FIELDS[dateField];

  // Như ô tìm tour ở trang quản lý tour: URL đổi từ ngoài thì cập nhật ô, gõ xong một lúc mới tìm
  useEffect(() => {
    setKeyword((current) => (current.trim() === filters.keyword ? current : filters.keyword));
  }, [filters.keyword]);

  useEffect(() => {
    const trimmed = keyword.trim();
    if (trimmed === filters.keyword) return undefined;
    const timer = setTimeout(() => onChange({ keyword: trimmed }), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [keyword, filters.keyword, onChange]);

  const handleSubmit = (event) => {
    event.preventDefault();
    onChange({ keyword: keyword.trim() });
  };

  const handleSelect = (event) => onChange({ [event.target.name]: event.target.value });

  // Đổi loại ngày thì giữ nguyên khoảng ngày đã chọn, chỉ chuyển sang lọc theo loại ngày mới
  const handleDateFieldChange = (event) => {
    const next = DATE_FIELDS[event.target.value];
    onChange({ [fromKey]: '', [toKey]: '', [next.from]: filters[fromKey], [next.to]: filters[toKey] });
    setDateField(event.target.value);
  };

  const handleClear = () => {
    setKeyword('');
    setDateField('departure');
    onClear();
  };

  return (
    <form className="booking-filters" role="search" onSubmit={handleSubmit}>
      <div className="booking-filters__search">
        <FontAwesomeIcon icon={faMagnifyingGlass} className="booking-filters__search-icon" />
        <input
          type="search"
          className="input booking-filters__search-input"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Mã đơn, tên khách, số điện thoại, email"
          aria-label="Tìm theo mã đơn, tên khách, số điện thoại hoặc email"
          maxLength={100}
        />
      </div>

      <select
        name="paymentStatus"
        className="input booking-filters__select"
        value={filters.paymentStatus}
        onChange={handleSelect}
        aria-label="Lọc theo trạng thái thanh toán"
      >
        <option value="">Mọi trạng thái thanh toán</option>
        {/* "Còn nợ" là bộ lọc gộp, không phải trạng thái thứ tư: tách nhóm và ghi rõ gồm gì để khỏi nhầm với "Chưa thanh toán" */}
        <optgroup label="Gộp: chưa thanh toán + đã đặt cọc">
          <option value={NOT_FULLY_PAID_FILTER}>Còn nợ</option>
        </optgroup>
        <optgroup label="Từng trạng thái">
          {Object.entries(PAYMENT_STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </optgroup>
      </select>

      <select
        name="sort"
        className="input booking-filters__select"
        value={filters.sort}
        onChange={handleSelect}
        aria-label="Sắp xếp"
      >
        {SORT_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <div className="booking-filters__dates">
        <select
          className="input booking-filters__date-field"
          value={dateField}
          onChange={handleDateFieldChange}
          aria-label="Lọc theo loại ngày"
        >
          {Object.entries(DATE_FIELDS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <input
          type="date"
          name={fromKey}
          className="input booking-filters__date"
          value={filters[fromKey]}
          max={filters[toKey] || undefined}
          onChange={handleSelect}
          aria-label={`${DATE_FIELDS[dateField].label} từ`}
        />
        <span className="booking-filters__dash" aria-hidden="true">
          –
        </span>
        <input
          type="date"
          name={toKey}
          className="input booking-filters__date"
          value={filters[toKey]}
          min={filters[fromKey] || undefined}
          onChange={handleSelect}
          aria-label={`${DATE_FIELDS[dateField].label} đến`}
        />
      </div>

      {hasFilter && (
        <button type="button" className="btn btn--outline booking-filters__clear" onClick={handleClear}>
          <FontAwesomeIcon icon={faXmark} />
          Xóa bộ lọc
        </button>
      )}
    </form>
  );
};

export default ManageBookingFilters;
