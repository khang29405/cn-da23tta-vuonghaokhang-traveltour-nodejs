import { useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationDot, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import DestinationSearchField from './DestinationSearchField.jsx';
import DeparturePointField from './DeparturePointField.jsx';
import DateField from './DateField.jsx';
import './SearchFields.css';

// Khung tìm kiếm dùng chung cho trang chủ và đầu trang /tour, để ba trường đi đâu, đi từ đâu, đi ngày nào
// ở hai trang luôn cùng một kiểu ô. value: { keyword, destination, departurePoint, departureFrom };
// onChange nhận phần vừa đổi. onActivate (trang chủ): cuộn ô vừa bấm lên đầu màn hình.
// compact (trang /tour): thanh một hàng, ẩn nhãn (vẫn còn cho trình đọc màn hình), bảng thả xuống nhỏ hơn
const TourSearchPanel = ({
  value,
  destinations,
  departurePoints,
  onChange,
  onSubmit,
  onActivate,
  openDateAfterDestination = true,
  compact = false,
  className = '',
  formRef,
}) => {
  const [isDateOpen, setIsDateOpen] = useState(false);
  const dateFieldRef = useRef(null);

  const openDate = (isOpen) => {
    setIsDateOpen(isOpen);
    if (isOpen) onActivate?.(dateFieldRef.current);
  };

  // Trang chủ: chọn xong điểm đến thì mở luôn lịch để chọn ngày, như các trang đặt chỗ thường làm
  const selectDestination = (destination) => {
    onChange({ keyword: destination.ten_diem_den, destination: String(destination.ma_diem_den) });
    if (openDateAfterDestination) openDate(true);
  };

  const labelClassName = compact ? 'form-label visually-hidden' : 'form-label';

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form
      className={`search-panel${compact ? ' search-panel--compact' : ''} ${className}`}
      onSubmit={handleSubmit}
      ref={formRef}
    >
      <div className="search-panel__fields">
        <div className="search-panel__field search-panel__field--wide">
          <label htmlFor="search-keyword" className={labelClassName}>
            Bạn muốn đi đâu?
          </label>
          {/* Sửa chữ sau khi đã chọn điểm đến thì quay về tìm theo chữ đang gõ */}
          <DestinationSearchField
            id="search-keyword"
            icon={faLocationDot}
            placeholder="Phú Quốc, Đà Lạt, Sa Pa..."
            value={value.keyword}
            destinations={destinations}
            onChange={(keyword) => onChange({ keyword, destination: '' })}
            onActivate={onActivate}
            onSelectDestination={selectDestination}
            onSearch={onSubmit}
          />
        </div>

        <div className="search-panel__field search-panel__field--departure">
          <label htmlFor="search-departure" className={labelClassName}>
            Khởi hành từ
          </label>
          <DeparturePointField
            id="search-departure"
            value={value.departurePoint}
            points={departurePoints}
            onChange={(departurePoint) => onChange({ departurePoint })}
            onActivate={onActivate}
          />
        </div>

        <div className="search-panel__field search-panel__field--date" ref={dateFieldRef}>
          <label htmlFor="search-date" className={labelClassName}>
            Ngày khởi hành
          </label>
          <DateField
            id="search-date"
            value={value.departureFrom}
            onChange={(departureFrom) => onChange({ departureFrom })}
            isOpen={isDateOpen}
            onOpenChange={openDate}
            compact={compact}
          />
        </div>

        <button type="submit" className="btn btn--accent search-panel__submit">
          <FontAwesomeIcon icon={faMagnifyingGlass} />
          <span className="search-panel__submit-text">Tìm tour</span>
        </button>
      </div>
    </form>
  );
};

export default TourSearchPanel;
