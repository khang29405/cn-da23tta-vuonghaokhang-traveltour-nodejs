import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import Pagination from '../../components/Pagination/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import ManageBookingFilters from './ManageBookingFilters.jsx';
import PaymentReminderBadge from './PaymentReminderBadge.jsx';
import { getManageBookings } from '../../api/manageBookingApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { BOOKING_STATUS, PAYMENT_STATUS } from '../../config/booking.js';
import { getPaymentReminder, getReturnDate, isReadyToComplete } from '../../utils/bookingPolicy.js';
import {
  formatBookingCode,
  formatDateOnly,
  formatDateTime,
  formatDuration,
  formatPrice,
  toDateInputValue,
} from '../../utils/format.js';
import './ManageBookingsPage.css';

const COLUMN_COUNT = 7;
const FILTER_KEYS = ['keyword', 'paymentStatus', 'departureFrom', 'departureTo', 'bookedFrom', 'bookedTo', 'sort'];
const TABS = [{ value: '', label: 'Tất cả' }, ...Object.entries(BOOKING_STATUS).map(([value, { label }]) => ({ value, label }))];

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

// Dùng chung cho khu nhân viên và khu quản trị; đường dẫn chi tiết là tương đối nên tự theo khu đang đứng
const ManageBookingsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const status = searchParams.get('status') ?? '';
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  filters.sort ||= 'newest';
  const hasFilter = FILTER_KEYS.some((key) => key !== 'sort' && filters[key]);
  const listSearch = searchParams.toString();

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [today] = useState(() => toDateInputValue(new Date()));
  const latestRequest = useRef(0);

  const goToPage = useCallback(
    (nextPage, options) =>
      setSearchParams((current) => {
        if (nextPage > 1) current.set('page', nextPage);
        else current.delete('page');
        return current;
      }, options),
    [setSearchParams],
  );

  const changeFilters = useCallback(
    (changes) =>
      setSearchParams(
        (current) => {
          Object.entries(changes).forEach(([key, value]) => {
            // Sắp xếp mặc định không ghi lên URL cho gọn
            if (value && !(key === 'sort' && value === 'newest')) current.set(key, value);
            else current.delete(key);
          });
          current.delete('page');
          return current;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  // Xóa bộ lọc giữ tab trạng thái đang chọn
  const clearFilters = useCallback(
    () => changeFilters(Object.fromEntries(FILTER_KEYS.map((key) => [key, '']))),
    [changeFilters],
  );

  const loadBookings = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const result = await getManageBookings({ ...Object.fromEntries(new URLSearchParams(listSearch)), page });
      if (requestId !== latestRequest.current) return;
      setData(result);
      if (result.pagination.page !== page) goToPage(result.pagination.page, { replace: true });
    } catch (error) {
      if (requestId === latestRequest.current) setLoadError(getErrorMessage(error));
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false);
    }
  }, [listSearch, page, goToPage]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const bookings = data?.items ?? [];

  const renderRows = () => {
    if (bookings.length === 0) {
      let emptyText = 'Chưa có đơn đặt tour nào.';
      if (isLoading) emptyText = 'Đang tải danh sách...';
      else if (hasFilter) emptyText = 'Không có đơn nào khớp với bộ lọc.';
      else if (status) emptyText = 'Không có đơn nào ở trạng thái này.';
      return (
        <tr>
          <td colSpan={COLUMN_COUNT} className="booking-table__empty">
            {emptyText}
            {hasFilter && !isLoading && (
              <button type="button" className="booking-table__empty-action" onClick={clearFilters}>
                Xóa bộ lọc
              </button>
            )}
          </td>
        </tr>
      );
    }
    return bookings.map((booking) => {
      const code = formatBookingCode(booking.ma_don, booking.ngay_dat);
      const reminder = getPaymentReminder(booking, today);
      return (
        <tr key={booking.ma_don} className={booking.trang_thai_don === 'da_huy' ? 'booking-table__row--muted' : undefined}>
          <td>
            <Link to={String(booking.ma_don)} state={{ listSearch }} className="booking-table__code">
              {code}
            </Link>
            <span className="booking-table__sub">{formatDateTime(booking.ngay_dat)}</span>
          </td>
          <td className="booking-table__wrap">
            <span className="booking-table__strong">{booking.ho_ten_lien_he}</span>
            <span className="booking-table__sub">{booking.so_dien_thoai_lien_he}</span>
          </td>
          <td className="booking-table__tour">
            <span className="booking-table__strong">{booking.ten_tour}</span>
            <span className="booking-table__sub">
              {/* Dấu cách không ngắt dòng để "1 khách", "Đi 03/12/2026" không bị tách khi cột Tour hẹp */}
              Đi&nbsp;{formatDateOnly(booking.ngay_khoi_hanh)} · {formatDuration(booking.so_ngay, booking.so_dem)} ·{' '}
              {booking.so_luong_khach}&nbsp;khách
            </span>
          </td>
          <td className="booking-table__money">
            <span className="booking-table__total">{formatPrice(booking.tong_tien)}</span>
            <span className="booking-table__sub">Đã thu {formatPrice(booking.tong_da_thu)}</span>
          </td>
          <td>
            <div className="booking-table__badges">
              <StatusBadge statusMap={BOOKING_STATUS} value={booking.trang_thai_don} />
              {isReadyToComplete(booking, today) && (
                <span
                  className="status-badge booking-table__ready"
                  title={`Chuyến đã về ngày ${formatDateOnly(getReturnDate(booking))} và đã thu đủ, mở đơn để bấm Hoàn tất`}
                >
                  Chờ hoàn tất
                </span>
              )}
            </div>
          </td>
          <td>
            <div className="booking-table__badges">
              <StatusBadge statusMap={PAYMENT_STATUS} value={booking.trang_thai_thanh_toan} />
              <PaymentReminderBadge reminder={reminder} />
            </div>
          </td>
          <td className="booking-table__action">
            <Link to={String(booking.ma_don)} state={{ listSearch }} className="btn btn--outline btn--sm">
              Xem
            </Link>
          </td>
        </tr>
      );
    });
  };

  return (
    <>
      <div className="manage-bookings__toolbar">
        <h1 className="dashboard-page__title manage-bookings__title">Đơn đặt tour</h1>
        <button type="button" className="btn btn--outline btn--sm" onClick={loadBookings} disabled={isLoading}>
          <FontAwesomeIcon icon={faRotateRight} />
          Tải lại
        </button>
      </div>

      <div className="page-tabs" role="tablist" aria-label="Lọc theo trạng thái đơn">
        {TABS.map(({ value, label }) => (
          <button
            key={value || 'all'}
            type="button"
            role="tab"
            aria-selected={status === value}
            className={`page-tabs__tab${status === value ? ' page-tabs__tab--active' : ''}`}
            onClick={() => changeFilters({ status: value })}
          >
            {label}
            {data && <span className="manage-bookings__tab-count">{data.counts[value || 'all']}</span>}
          </button>
        ))}
      </div>

      <ManageBookingFilters filters={filters} hasFilter={hasFilter} onChange={changeFilters} onClear={clearFilters} />

      {loadError ? (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {loadError}
        </p>
      ) : (
        <>
          <div className={`booking-table__wrapper${isLoading && bookings.length > 0 ? ' booking-table__wrapper--loading' : ''}`}>
            <table className="booking-table">
              <thead>
                <tr>
                  <th scope="col">Mã đơn</th>
                  <th scope="col">Người liên hệ</th>
                  <th scope="col">Tour</th>
                  <th scope="col" className="booking-table__money">
                    Tổng tiền
                  </th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thanh toán</th>
                  <th scope="col" className="booking-table__action">
                    <span className="visually-hidden">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>{renderRows()}</tbody>
            </table>
          </div>
          {data && <Pagination pagination={data.pagination} itemLabel="đơn" onPageChange={goToPage} disabled={isLoading} />}
        </>
      )}
    </>
  );
};

export default ManageBookingsPage;
