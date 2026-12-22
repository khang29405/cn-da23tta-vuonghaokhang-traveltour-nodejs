import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLayerGroup } from '@fortawesome/free-solid-svg-icons';
import { getTourTypeStyle } from '../../config/tourTypeStyles.js';
import { PRICE_RANGES, getPriceLabel, toPriceValue } from './priceRanges.js';
import { DURATION_RANGES, getDurationLabel, toDurationValue } from './durationRanges.js';
import './TourSearchFilters.css';

const FilterGroup = ({ title, children }) => (
  <div className="filter-group" role="group" aria-label={title}>
    <p className="filter-group__title">{title}</p>
    {children}
  </div>
);

const ListSkeleton = ({ rows }) => (
  <div className="radio-options" aria-hidden="true">
    {Array.from({ length: rows }, (_, index) => (
      <span key={index} className="skeleton filter-skeleton" />
    ))}
  </div>
);

// Nhóm chọn một trong nhiều; dòng đầu (value '') là bỏ lọc. Dòng có icon thì ẩn nút tròn (icon đã đánh dấu dòng),
// nhưng vẫn giữ input để chọn bằng bàn phím và trình đọc màn hình như cũ
const RadioOptions = ({ name, options, value, onChange }) => (
  <div className="radio-options">
    {options.map((option) => (
      <label key={option.value || 'all'} className={`radio-option${option.icon ? ' radio-option--icon' : ''}`}>
        <input
          type="radio"
          name={name}
          value={option.value}
          checked={option.value === value}
          onChange={() => onChange(option.value)}
          className={option.icon ? 'visually-hidden' : undefined}
        />
        {option.icon && <FontAwesomeIcon icon={option.icon} className="radio-option__icon" />}
        <span>{option.label}</span>
      </label>
    ))}
  </div>
);

// Cột lọc chỉ chứa các bộ lọc thu hẹp kết quả; đi đâu, đi từ đâu, ngày nào nằm ở khung tìm kiếm trên đầu trang
// (giống trang chủ). Mỗi nhóm chọn một, dòng "Mọi..." để bỏ lọc
const TourSearchFilters = ({ filters, categories, onChange }) => {
  const isLoading = !categories;
  const { tourTypes = [], transports = [] } = categories ?? {};

  // Khoảng giá trên URL không trùng mốc nào (ví dụ link chia sẻ) thì thêm một dòng ghi đúng khoảng đó
  const priceValue = toPriceValue(filters);
  const isCustomPrice = priceValue !== '' && !PRICE_RANGES.some((range) => toPriceValue(range) === priceValue);
  const priceOptions = [
    { value: '', label: 'Mọi mức giá' },
    ...PRICE_RANGES.map((range) => ({ value: toPriceValue(range), label: range.label })),
    ...(isCustomPrice ? [{ value: priceValue, label: getPriceLabel(filters) }] : []),
  ];

  const changePrice = (value) => {
    const [minPrice = '', maxPrice = ''] = value.split('-');
    onChange({ minPrice, maxPrice });
  };

  const durationValue = toDurationValue(filters);
  const isCustomDuration =
    durationValue !== '' && !DURATION_RANGES.some((range) => toDurationValue(range) === durationValue);
  const durationOptions = [
    { value: '', label: 'Mọi thời gian' },
    ...DURATION_RANGES.map((range) => ({ value: toDurationValue(range), label: range.label })),
    ...(isCustomDuration ? [{ value: durationValue, label: getDurationLabel(filters) }] : []),
  ];

  const changeDuration = (value) => {
    const [minDays = '', maxDays = ''] = value.split('-');
    onChange({ minDays, maxDays });
  };

  return (
    <div className="tour-search-filters">
      <FilterGroup title="Loại tour">
        {isLoading ? (
          <ListSkeleton rows={8} />
        ) : (
          <RadioOptions
            name="tourType"
            options={[
              { value: '', label: 'Mọi loại tour', icon: faLayerGroup },
              ...tourTypes.map((type) => ({
                value: String(type.ma_loai_tour),
                label: type.ten_loai_tour,
                icon: getTourTypeStyle(type.ten_loai_tour).icon,
              })),
            ]}
            value={filters.tourType}
            onChange={(tourType) => onChange({ tourType })}
          />
        )}
      </FilterGroup>

      <FilterGroup title="Mức giá">
        <RadioOptions name="price" options={priceOptions} value={priceValue} onChange={changePrice} />
      </FilterGroup>

      <FilterGroup title="Thời gian tour">
        <RadioOptions name="duration" options={durationOptions} value={durationValue} onChange={changeDuration} />
      </FilterGroup>

      <FilterGroup title="Phương tiện">
        {isLoading ? (
          <ListSkeleton rows={3} />
        ) : (
          <RadioOptions
            name="transport"
            options={[
              { value: '', label: 'Mọi phương tiện' },
              ...transports.map((transport) => ({
                value: String(transport.ma_phuong_tien),
                label: transport.ten_phuong_tien,
              })),
            ]}
            value={filters.transport}
            onChange={(transport) => onChange({ transport })}
          />
        )}
      </FilterGroup>
    </div>
  );
};

export default TourSearchFilters;
