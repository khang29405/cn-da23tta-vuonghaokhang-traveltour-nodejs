import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart as faHeartSolid } from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';
import { addFavorite, removeFavorite } from '../../api/favoriteApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { useAuth } from '../../context/authContext.js';
import { ROLES } from '../../config/roles.js';
import { notifyFavoriteChanged, onFavoriteChanged, readFavoriteChoice } from '../../utils/favoriteEvents.js';
import './FavoriteButton.css';

// Tour khách bấm trái tim khi chưa đăng nhập: đăng nhập xong quay lại trang thì tự lưu.
// Hết hạn sau 10 phút để không tự lưu bất ngờ nếu khách bỏ dở đăng nhập rồi rất lâu sau mới quay lại
const PENDING_KEY = 'traveltour_pending_favorite';
const PENDING_TTL = 10 * 60 * 1000;
const ERROR_DURATION = 4000;

const savePending = (tourId) => {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ tourId, at: Date.now() }));
  } catch {
    // Trình duyệt chặn sessionStorage thì chỉ mất bước tự lưu sau khi đăng nhập
  }
};

const takePending = (tourId) => {
  try {
    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null');
    if (!pending || pending.tourId !== tourId) return false;
    sessionStorage.removeItem(PENDING_KEY);
    return Date.now() - pending.at < PENDING_TTL;
  } catch {
    return false;
  }
};

// variant "icon": nút tròn trên ảnh tour; "labeled": nút có chữ ở trang chi tiết.
// Nhân viên, quản trị không có danh sách yêu thích nên không thấy nút
const FavoriteButton = ({ tour, variant = 'icon' }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isCustomer = user?.vai_tro === ROLES.CUSTOMER;
  const tourId = tour.ma_tour;
  const initialFavorite = readFavoriteChoice(tourId) ?? Boolean(tour.da_yeu_thich);
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  // Tăng mỗi lần khách bấm lưu để hiệu ứng tỏa chấm chạy lại; 0 = chưa bấm (thẻ tải lên đã lưu sẵn thì không chạy)
  const [burst, setBurst] = useState(0);

  useEffect(() => setIsFavorite(initialFavorite), [initialFavorite]);

  useEffect(
    () =>
      onFavoriteChanged((detail) => {
        if (detail.tourId === tourId) setIsFavorite(detail.isFavorite);
      }),
    [tourId],
  );

  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(''), ERROR_DURATION);
    return () => clearTimeout(timer);
  }, [error]);

  const save = async (next) => {
    setIsFavorite(next);
    if (next) setBurst((count) => count + 1);
    setIsSaving(true);
    setError('');
    try {
      await (next ? addFavorite(tourId) : removeFavorite(tourId));
      // Thẻ tour có anh_dai_dien; trang chi tiết chỉ có bộ ảnh anh_tour (ảnh đại diện đứng đầu)
      const image = tour.anh_dai_dien ?? tour.anh_tour?.[0]?.duong_dan_anh ?? null;
      notifyFavoriteChanged({ ma_tour: tourId, ten_tour: tour.ten_tour, anh_dai_dien: image }, next);
    } catch (err) {
      setIsFavorite(!next);
      setError(err.response?.status === 404 ? 'Tour này đã ngừng mở bán' : getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (isCustomer && takePending(tourId) && !initialFavorite) save(true);
    // Chỉ chạy khi vừa có khách đăng nhập hoặc đổi tour; save đổi mỗi lần render nên không đưa vào
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomer, tourId]);

  if (user && !isCustomer) return null;

  // Đã đăng xuất mà trang chưa tải lại thì không hiện trạng thái của tài khoản cũ
  const active = isCustomer && isFavorite;

  const handleClick = () => {
    if (!user) {
      savePending(tourId);
      navigate('/dang-nhap', { state: { from: location, intent: 'favorite' } });
      return;
    }
    if (!isSaving) save(!isFavorite);
  };

  const label = active ? 'Bỏ khỏi danh sách yêu thích' : 'Lưu vào danh sách yêu thích';

  return (
    <div className={`favorite-button favorite-button--${variant}`}>
      <button
        type="button"
        className={`favorite-button__toggle${active ? ' favorite-button__toggle--active' : ''}`}
        onClick={handleClick}
        aria-pressed={active}
        aria-label={variant === 'icon' ? `${label}: ${tour.ten_tour}` : undefined}
        title={variant === 'icon' ? label : undefined}
      >
        <span className="favorite-button__heart">
          {/* key đổi theo trạng thái để hiệu ứng nảy chạy lại mỗi lần lưu */}
          <FontAwesomeIcon
            key={active ? 'on' : 'off'}
            icon={active ? faHeartSolid : faHeartRegular}
            className="favorite-button__icon"
          />
          {active && burst > 0 && <span key={burst} className="favorite-button__burst" aria-hidden="true" />}
        </span>
        {variant === 'labeled' && <span>{active ? 'Đã lưu' : 'Lưu'}</span>}
      </button>
      {error && (
        <p className="favorite-button__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export default FavoriteButton;
