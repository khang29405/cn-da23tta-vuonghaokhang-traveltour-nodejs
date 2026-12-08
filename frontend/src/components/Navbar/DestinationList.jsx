import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import TourImage from '../TourImage/TourImage.jsx';
import { toAssetUrl } from '../../utils/assetUrl.js';

// Danh sách đã xếp theo lượt đặt; nhiều điểm đến thì chỉ hiện chừng này, đủ cả ở trang /diem-den
const MAX_DESTINATIONS = 12;

// Phần thân của menu Điểm đến, dùng cho bảng thả xuống (máy tính) và mục mở rộng trong menu điện thoại
const DestinationList = ({ items, error, onRetry, onNavigate }) => {
  if (error) {
    return (
      <div className="nav-destinations__state">
        <p>Không tải được danh sách điểm đến.</p>
        <button type="button" className="btn btn--outline btn--sm" onClick={onRetry}>
          <FontAwesomeIcon icon={faRotateRight} />
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <>
      <ul className="nav-destinations__grid" aria-busy={!items}>
        {items
          ? items.slice(0, MAX_DESTINATIONS).map((destination) => (
              <li key={destination.ma_diem_den}>
                <Link
                  to={`/tour?destination=${destination.ma_diem_den}`}
                  className="nav-destinations__item"
                  onClick={onNavigate}
                >
                  <span className="nav-destinations__thumb">
                    <TourImage src={toAssetUrl(destination.anh_dai_dien)} alt="" lazy />
                  </span>
                  <span className="nav-destinations__text">
                    <span className="nav-destinations__name">{destination.ten_diem_den}</span>
                    <span className="nav-destinations__meta">
                      {destination.tinh_thanh} · {destination.so_tour} tour
                    </span>
                  </span>
                </Link>
              </li>
            ))
          : Array.from({ length: 6 }, (_, index) => (
              <li key={index} className="nav-destinations__item" aria-hidden="true">
                <span className="skeleton nav-destinations__thumb" />
                <span className="nav-destinations__text">
                  <span className="skeleton nav-destinations__line" />
                  <span className="skeleton nav-destinations__line nav-destinations__line--short" />
                </span>
              </li>
            ))}
      </ul>
      <Link to="/diem-den" className="nav-destinations__all" onClick={onNavigate}>
        Xem tất cả điểm đến
        <FontAwesomeIcon icon={faArrowRight} />
      </Link>
    </>
  );
};

export default DestinationList;
