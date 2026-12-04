import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faXmark } from '@fortawesome/free-solid-svg-icons';
import TourImage from '../TourImage/TourImage.jsx';
import { addFavorite } from '../../api/favoriteApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { FAVORITES_PATH } from '../../config/booking.js';
import { notifyFavoriteChanged, onFavoriteChanged } from '../../utils/favoriteEvents.js';
import { toAssetUrl } from '../../utils/assetUrl.js';
import './FavoriteToast.css';

const TOAST_DURATION = 5000;

// Thông báo nhỏ góc dưới sau mỗi lần lưu/bỏ tour, cho khách biết tour đã vào đâu (kèm lối vào danh sách)
// hoặc hoàn tác khi lỡ bỏ nhầm. Đặt một lần trong Layout nên mọi trang dùng chung
const FavoriteToast = () => {
  const { pathname } = useLocation();
  const [toast, setToast] = useState(null);

  useEffect(
    () =>
      onFavoriteChanged(({ tour, isFavorite }) => {
        // Đang ở trang yêu thích thì tour lưu lại (hoàn tác) hiện ngay trong danh sách, không cần báo thêm
        if (isFavorite && window.location.pathname === FAVORITES_PATH) {
          setToast(null);
          return;
        }
        setToast({ id: Date.now(), tour, isFavorite, error: '' });
      }),
    [],
  );

  useEffect(() => {
    if (!toast || toast.error) return undefined;
    const timer = setTimeout(() => setToast(null), TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [toast]);

  // Đổi trang thì thông báo cũ không còn liên quan
  useEffect(() => setToast(null), [pathname]);

  if (!toast) return null;
  const { tour, isFavorite, error } = toast;

  const undo = async () => {
    try {
      await addFavorite(tour.ma_tour);
      notifyFavoriteChanged(tour, true);
    } catch (err) {
      const message = err.response?.status === 404 ? 'Tour đã ngừng mở bán nên không lưu lại được' : getErrorMessage(err);
      setToast((current) => current && { ...current, error: message });
    }
  };

  return (
    <div key={toast.id} className="favorite-toast" role="status">
      <div className="favorite-toast__thumb">
        <TourImage src={toAssetUrl(tour.anh_dai_dien)} alt="" />
        {isFavorite && (
          <span className="favorite-toast__badge" aria-hidden="true">
            <FontAwesomeIcon icon={faHeart} />
          </span>
        )}
      </div>
      <div className="favorite-toast__body">
        <p className="favorite-toast__title">
          {error || (isFavorite ? 'Đã lưu vào Tour yêu thích' : 'Đã bỏ khỏi Tour yêu thích')}
        </p>
        <p className="favorite-toast__name">{tour.ten_tour}</p>
      </div>
      {isFavorite ? (
        <Link to={FAVORITES_PATH} className="favorite-toast__action">
          Xem danh sách
        </Link>
      ) : (
        !error && (
          <button type="button" className="favorite-toast__action" onClick={undo}>
            Hoàn tác
          </button>
        )
      )}
      <button type="button" className="favorite-toast__close" onClick={() => setToast(null)} aria-label="Đóng thông báo">
        <FontAwesomeIcon icon={faXmark} />
      </button>
    </div>
  );
};

export default FavoriteToast;
