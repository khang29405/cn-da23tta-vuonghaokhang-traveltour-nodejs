import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faUserGroup } from '@fortawesome/free-solid-svg-icons';
import TourImage from '../../components/TourImage/TourImage.jsx';
import { toAssetUrl } from '../../utils/assetUrl.js';
import { formatPrice } from '../../utils/format.js';
import './FeaturedDestinations.css';

// 1 ô lớn + 4 ô nhỏ vừa khít lưới 4 cột x 2 hàng. API đã xếp điểm đến nhiều lượt đặt nhất lên đầu nên ô lớn là nơi đó
const MOSAIC_SIZE = 5;

// Lưới ảnh ghép để khác các dải thẻ cuộn ngang bên dưới. Bấm vào mở /tour lọc theo điểm đến
const FeaturedDestinations = ({ destinations }) => (
  <ul className="destination-mosaic">
    {destinations.slice(0, MOSAIC_SIZE).map((destination, index) => (
      <li key={destination.ma_diem_den} className={`destination-tile${index === 0 ? ' destination-tile--large' : ''}`}>
        <Link to={`/tour?destination=${destination.ma_diem_den}`} className="destination-tile__link">
          <TourImage src={toAssetUrl(destination.anh_dai_dien)} alt="" imageClassName="destination-tile__img" lazy />
          {destination.so_khach_dat > 0 && (
            <span className="destination-tile__booked">
              <FontAwesomeIcon icon={faUserGroup} />
              {destination.so_khach_dat} khách đã đặt
            </span>
          )}
          <span className="destination-tile__caption">
            <span className="destination-tile__name">{destination.ten_diem_den}</span>
            <span className="destination-tile__meta">
              <span className="destination-tile__province">{destination.tinh_thanh} · </span>
              {destination.so_tour} tour
            </span>
            <span className="destination-tile__price">
              từ <strong>{formatPrice(destination.gia_thap_nhat)}</strong>
            </span>
          </span>
          <span className="destination-tile__go" aria-hidden="true">
            <FontAwesomeIcon icon={faArrowRight} />
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

export default FeaturedDestinations;
