import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowUpRightFromSquare,
  faChevronDown,
  faChevronUp,
  faCircleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { getRevenueByTour } from '../../../api/statisticsApi.js';
import { getErrorMessage } from '../../../api/axiosClient.js';
import { formatDateOnly, formatNumber, formatPrice, formatTourCode, toDateInputValue } from '../../../utils/format.js';

const COLUMN_COUNT = 5;
const SKELETON_ROWS = 4;
// Mặc định chỉ hiện nhóm doanh thu cao nhất cho bảng gọn; dòng tổng cộng vẫn tính đủ mọi tour
const TOP_COUNT = 10;
const percentFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

const getPresetRange = (preset) => {
  const today = new Date();
  const year = today.getFullYear();
  if (preset === 'month') {
    return {
      from: toDateInputValue(new Date(year, today.getMonth(), 1)),
      to: toDateInputValue(new Date(year, today.getMonth() + 1, 0)),
    };
  }
  if (preset === 'year') return { from: `${year}-01-01`, to: `${year}-12-31` };
  return { from: '', to: '' };
};

const PRESETS = [
  { value: 'month', label: 'Tháng này' },
  { value: 'year', label: 'Năm nay' },
  { value: 'all', label: 'Toàn bộ' },
];

const findPreset = (range) =>
  PRESETS.find(({ value }) => {
    const presetRange = getPresetRange(value);
    return presetRange.from === range.from && presetRange.to === range.to;
  })?.value ?? '';

const describeRange = ({ from, to }) => {
  if (from && to) return `khởi hành từ ${formatDateOnly(from)} đến ${formatDateOnly(to)}`;
  if (from) return `khởi hành từ ${formatDateOnly(from)}`;
  if (to) return `khởi hành đến ${formatDateOnly(to)}`;
  return 'toàn bộ thời gian';
};

// Thanh ngang trong ô: độ dài theo tỉ lệ, con số luôn ghi bên cạnh nên không phải đọc bằng mắt
const InlineBar = ({ ratio, modifier }) => (
  <span className="inline-bar" aria-hidden="true">
    <span
      className={`inline-bar__fill${modifier ? ` inline-bar__fill--${modifier}` : ''}`}
      style={{ width: `${Math.min(ratio, 1) * 100}%` }}
    />
  </span>
);

const TourRevenue = ({ reloadKey }) => {
  const [range, setRange] = useState(() => getPresetRange('year'));
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showAll, setShowAll] = useState(false);
  const latestRequest = useRef(0);
  const activePreset = findPreset(range);

  // Đổi khoảng ngày thì quay về chỉ xem top, tránh bảng mới mở bung hết
  const changeRange = (nextRange) => {
    setRange(nextRange);
    setShowAll(false);
  };

  useEffect(() => {
    // Ô ngày đang gõ dở (từ > đến) thì chờ, không gửi khoảng ngược lên để nhận 400
    if (range.from && range.to && range.from > range.to) return;
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setLoadError('');
    getRevenueByTour(range)
      .then((result) => {
        if (requestId === latestRequest.current) setData(result);
      })
      .catch((error) => {
        if (requestId === latestRequest.current) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (requestId === latestRequest.current) setIsLoading(false);
      });
  }, [range, reloadKey]);

  const tours = data?.tours ?? [];
  const hiddenCount = Math.max(0, tours.length - TOP_COUNT);
  const visibleTours = showAll ? tours : tours.slice(0, TOP_COUNT);
  const maxRevenue = Math.max(0, ...tours.map((tour) => tour.doanh_thu));
  const totals = tours.reduce(
    (sum, tour) => ({
      bookings: sum.bookings + tour.so_don,
      guests: sum.guests + tour.so_khach,
      seats: sum.seats + tour.tong_so_cho,
      booked: sum.booked + tour.so_cho_da_dat,
    }),
    { bookings: 0, guests: 0, seats: 0, booked: 0 },
  );

  const renderRows = () => {
    if (!data) {
      return Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <tr key={index} aria-hidden="true">
          {Array.from({ length: COLUMN_COUNT }, (__, cell) => (
            <td key={cell}>
              <span className="skeleton stats-table__skeleton" />
            </td>
          ))}
        </tr>
      ));
    }
    if (tours.length === 0) {
      return (
        <tr>
          <td colSpan={COLUMN_COUNT} className="stats-table__empty">
            Không có tour nào có lịch khởi hành hoặc doanh thu trong khoảng này.
          </td>
        </tr>
      );
    }
    return visibleTours.map((tour) => (
      <tr key={tour.ma_tour}>
        <td className="stats-table__tour">
          <a href={`/tour/${tour.ma_tour}`} target="_blank" rel="noreferrer" className="stats-table__tour-name">
            {tour.ten_tour}
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
          </a>
          <span className="stats-table__sub">{formatTourCode(tour.ma_tour)}</span>
        </td>
        <td className="stats-table__bar-cell">
          <span className="stats-table__strong">{formatPrice(tour.doanh_thu)}</span>
          <InlineBar ratio={maxRevenue > 0 ? tour.doanh_thu / maxRevenue : 0} />
        </td>
        <td className="stats-table__number">{tour.so_don}</td>
        <td className="stats-table__number">{tour.so_khach}</td>
        <td className="stats-table__bar-cell">
          {tour.ty_le_lap_day === null ? (
            <span className="stats-table__sub">Lịch trong khoảng đã hủy</span>
          ) : (
            <>
              <span className="stats-table__strong">{percentFormatter.format(tour.ty_le_lap_day)}%</span>
              <InlineBar ratio={tour.ty_le_lap_day / 100} modifier="occupancy" />
              <span className="stats-table__sub">
                {tour.so_cho_da_dat}/{tour.tong_so_cho} chỗ đã đặt
              </span>
            </>
          )}
        </td>
      </tr>
    ));
  };

  return (
    <section className="stats-section" aria-labelledby="tour-revenue-title">
      <div className="stats-section__header">
        <div>
          <h2 id="tour-revenue-title" className="stats-section__title">
            Doanh thu theo tour
          </h2>
          <p className="stats-section__note">Các chuyến {describeRange(data ? { from: data.tu_ngay, to: data.den_ngay } : range)}</p>
        </div>
      </div>

      <div className="stats-range">
        <div className="stats-range__presets" role="group" aria-label="Chọn nhanh khoảng ngày">
          {PRESETS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={`stats-range__preset${activePreset === value ? ' stats-range__preset--active' : ''}`}
              aria-pressed={activePreset === value}
              onClick={() => changeRange(getPresetRange(value))}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="stats-range__dates">
          <input
            type="date"
            className="input"
            value={range.from}
            max={range.to || undefined}
            onChange={(event) => changeRange({ ...range, from: event.target.value })}
            aria-label="Ngày khởi hành từ"
          />
          <span aria-hidden="true">–</span>
          <input
            type="date"
            className="input"
            value={range.to}
            min={range.from || undefined}
            onChange={(event) => changeRange({ ...range, to: event.target.value })}
            aria-label="Ngày khởi hành đến"
          />
        </div>
      </div>

      {loadError ? (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {loadError}
        </p>
      ) : (
        <div className={`stats-table__wrapper${isLoading && data ? ' stats-table__wrapper--loading' : ''}`}>
          <table className="stats-table">
            <thead>
              <tr>
                <th scope="col">Tour</th>
                <th scope="col">Doanh thu</th>
                <th scope="col" className="stats-table__number">
                  Số đơn
                </th>
                <th scope="col" className="stats-table__number">
                  Số khách
                </th>
                <th scope="col">Lấp đầy</th>
              </tr>
            </thead>
            <tbody>
              {renderRows()}
              {hiddenCount > 0 && (
                <tr className="stats-table__toggle-row">
                  <td colSpan={COLUMN_COUNT}>
                    <button
                      type="button"
                      className="stats-table__toggle"
                      aria-expanded={showAll}
                      onClick={() => setShowAll((value) => !value)}
                    >
                      {showAll ? 'Thu gọn, chỉ xem top 10' : `Xem tất cả ${tours.length} tour (còn ${hiddenCount} tour)`}
                      <FontAwesomeIcon icon={showAll ? faChevronUp : faChevronDown} />
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
            {tours.length > 0 && (
              <tfoot>
                <tr>
                  <th scope="row">Tổng cộng ({tours.length} tour)</th>
                  <td className="stats-table__strong">{formatPrice(data.tong_doanh_thu)}</td>
                  <td className="stats-table__number">{formatNumber(totals.bookings)}</td>
                  <td className="stats-table__number">{formatNumber(totals.guests)}</td>
                  <td>
                    {totals.seats > 0 &&
                      `${percentFormatter.format(Math.round((totals.booked / totals.seats) * 1000) / 10)}% · ${formatNumber(totals.booked)}/${formatNumber(totals.seats)} chỗ`}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      <p className="stats-section__footnote">
        Số đơn, số khách chỉ tính đơn đã có phiếu thu. Lấp đầy tính trên các lịch chưa hủy, chỗ đã đặt gồm cả đơn chờ
        xác nhận vì đơn đó đang giữ chỗ.
      </p>
    </section>
  );
};

export default TourRevenue;
