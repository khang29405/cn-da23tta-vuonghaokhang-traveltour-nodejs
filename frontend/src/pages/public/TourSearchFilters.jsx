import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getTourTypeStyle, tourTypeCssVars } from '../../config/tourTypeStyles.js';
import { PRICE_RANGES, getPriceLabel, toPriceValue } from './priceRanges.js';
import './TourSearchFilters.css';

const FilterGroup = ({ title, children }) => (
  <div className="filter-group" role="group" aria-label={title}>
    <p className="filter-group__title">{title}</p>
    {children}
  </div>
);

const ListSkeleton = ({ rows }) => (
  <div className="type-options" aria-hidden="true">
    {Array.from({ length: rows }, (_, index) => (
      <span key={index} className="skeleton filter-skeleton" />
    ))}
  </div>
);

// Nhóm chọn một trong nhiều; dòng đầu (value '') là bỏ lọc
const RadioOptions = ({ name, options, value, onChange }) => (
  <div className="radio-options">
    {options.map((option) => (
      <label key={option.value || 'all'} className="radio-option">
        <input
          type="radio"
          name={name}
          value={option.value}
          checked={option.value === value}
          onChange={() => onChange(option.value)}
        />
        <span>{option.label}</span>
      </label>
    ))}
  </div>
);

// Cột lọc chỉ chứa các bộ lọc thu hẹp kết quả; đi đâu, đi từ đâu, ngày nào nằm ở khung tìm kiếm trên đầu trang
// (giống trang chủ). Loại tour: bấm lại mục đang chọn thì bỏ chọn; giá và phương tiện có dòng "Mọi..." để bỏ lọc
const TourSearchFilters = ({ filters, categories, onChange }) => {
  const isLoading = !categories;
  const { tourTypes = [], transports = [] } = categories ?? {};

  const toggle = (key, value) => onChange({ [key]: filters[key] === value ? '' : value });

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

  return (
    <div className="tour-search-filters">
      <FilterGroup title="Loại tour">
        {isLoading ? (
          <ListSkeleton rows={8} />
        ) : (
          <div className="type-options">
            {tourTypes.map((type) => {
              const value = String(type.ma_loai_tour);
              const selected = filters.tourType === value;
              return (
                <button
                  key={value}
                  type="button"
                  className={`type-option${selected ? ' type-option--selected' : ''}`}
                  style={tourTypeCssVars(type.ten_loai_tour)}
                  aria-pressed={selected}
                  onClick={() => toggle('tourType', value)}
                >
                  <span className="type-option__icon">
                    <FontAwesomeIcon icon={getTourTypeStyle(type.ten_loai_tour).icon} />
                  </span>
                  <span className="type-option__name">{type.ten_loai_tour}</span>
                </button>
              );
            })}
          </div>
        )}
      </FilterGroup>

      <FilterGroup title="Mức giá">
        <RadioOptions name="price" options={priceOptions} value={priceValue} onChange={changePrice} />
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
