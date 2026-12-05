import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faClipboardList,
  faHandHoldingDollar,
  faMapLocationDot,
  faSackDollar,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { ADMIN_PATH } from '../../../config/roles.js';
import { NOT_FULLY_PAID_FILTER } from '../../../config/booking.js';
import { formatNumber, formatPrice } from '../../../utils/format.js';
import useCountUp from '../../../hooks/useCountUp.js';

const BOOKINGS_PATH = `${ADMIN_PATH}/don-dat-tour`;
const TILE_COUNT = 5;

export const OverviewTilesSkeleton = () => (
  <div className="stat-tiles" aria-hidden="true">
    {Array.from({ length: TILE_COUNT }, (_, index) => (
      <div key={index} className="stat-tile">
        <span className="skeleton stat-tile__skeleton-label" />
        <span className="skeleton stat-tile__skeleton-value" />
        <span className="skeleton stat-tile__skeleton-sub" />
      </div>
    ))}
  </div>
);

// value là số thô, format quyết định cách ghi (tiền hay số lượng) để con số chạy được từ 0 lên
const StatTile = ({ icon, label, value, format = formatNumber, children }) => {
  const shownValue = useCountUp(value);
  return (
    <div className="stat-tile stat-tile--animated">
      <p className="stat-tile__label">
        <FontAwesomeIcon icon={icon} className="stat-tile__icon" />
        {label}
      </p>
      {/* Đọc màn hình chỉ đọc số thật, không đọc từng số đang chạy */}
      <p className="stat-tile__value" aria-label={format(value)}>
        <span aria-hidden="true">{format(shownValue)}</span>
      </p>
      <div className="stat-tile__sub">{children}</div>
    </div>
  );
};

const OverviewTiles = ({ overview }) => {
  const pending = overview.so_don_theo_trang_thai.cho_xac_nhan;
  return (
    <div className="stat-tiles">
      <StatTile icon={faSackDollar} label="Doanh thu đã thu" value={overview.tong_doanh_thu} format={formatPrice}>
        Tổng các phiếu thu đã ghi nhận
      </StatTile>

      <StatTile icon={faHandHoldingDollar} label="Còn phải thu" value={overview.tien_con_phai_thu} format={formatPrice}>
        {overview.so_don_chua_thanh_toan_du > 0 ? (
          <Link
            to={`${BOOKINGS_PATH}?status=da_xac_nhan&paymentStatus=${NOT_FULLY_PAID_FILTER}&sort=departure`}
            className="stat-tile__link"
          >
            {overview.so_don_chua_thanh_toan_du} đơn đã xác nhận còn nợ
            <FontAwesomeIcon icon={faArrowRight} />
          </Link>
        ) : (
          'Không có đơn đã xác nhận nào còn nợ'
        )}
      </StatTile>

      <StatTile icon={faClipboardList} label="Đơn đặt tour" value={overview.so_don}>
        {pending > 0 ? (
          <Link to={`${BOOKINGS_PATH}?status=cho_xac_nhan`} className="stat-tile__link">
            {pending} đơn chờ xác nhận
            <FontAwesomeIcon icon={faArrowRight} />
          </Link>
        ) : (
          'Không có đơn chờ xác nhận'
        )}
      </StatTile>

      <StatTile icon={faUsers} label="Khách hàng" value={overview.so_khach_hang}>
        Tài khoản khách hàng đã đăng ký
      </StatTile>

      <StatTile icon={faMapLocationDot} label="Tour đang hiện" value={overview.so_tour_dang_hien}>
        Trên tổng số {overview.so_tour} tour
      </StatTile>
    </div>
  );
};

export default OverviewTiles;
