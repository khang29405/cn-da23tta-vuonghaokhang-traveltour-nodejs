import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChevronDown,
  faGaugeHigh,
  faClipboardList,
  faHeart,
  faIdCard,
  faReceipt,
  faRightFromBracket,
  faFileContract,
} from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/authContext.js';
import UserAvatar from '../UserAvatar/UserAvatar.jsx';
import { ROLES, ROLE_LABELS, ADMIN_PATH, STAFF_PATH, PROFILE_PATH } from '../../config/roles.js';
import { MY_BOOKINGS_PATH, FAVORITES_PATH } from '../../config/booking.js';
import { POLICY_PATH } from '../../config/bookingPolicy.js';
import { usePendingReviews } from '../../hooks/usePendingReviews.js';

// Mục riêng theo vai trò; mục Hồ sơ dùng chung nên đặt riêng ở dưới, vai trò nào cũng có
const roleLinks = {
  [ROLES.CUSTOMER]: [
    { to: MY_BOOKINGS_PATH, label: 'Đơn của tôi', icon: faReceipt },
    { to: FAVORITES_PATH, label: 'Tour yêu thích', icon: faHeart },
  ],
  [ROLES.ADMIN]: [{ to: ADMIN_PATH, label: 'Trang quản trị', icon: faGaugeHigh }],
  [ROLES.STAFF]: [{ to: STAFF_PATH, label: 'Xử lý đơn đặt tour', icon: faClipboardList }],
};

const AccountMenu = ({ user }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  // Nhắc khách còn chuyến đi chưa đánh giá: chấm số trên ảnh đại diện và nhãn cạnh mục Đơn của tôi
  const { bookings: toReview } = usePendingReviews(user.vai_tro === ROLES.CUSTOMER);
  const reviewCount = toReview.length;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    navigate('/');
  };

  return (
    <div className="account-menu" ref={menuRef}>
      <button
        type="button"
        className="account-menu__toggle"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={`Tài khoản: ${user.ho_ten}${reviewCount ? `, ${reviewCount} chuyến đi chờ đánh giá` : ''}`}
      >
        <span className="account-menu__avatar-wrap">
          <UserAvatar user={user} />
          {reviewCount > 0 && (
            <span className="account-menu__dot" aria-hidden="true">
              {reviewCount}
            </span>
          )}
        </span>
        <span className="account-menu__name">{user.ho_ten}</span>
        <FontAwesomeIcon icon={faChevronDown} className="account-menu__caret" />
      </button>

      {isOpen && (
        <div className="account-menu__panel">
          <div className="account-menu__info">
            <p className="account-menu__info-name">{user.ho_ten}</p>
            <p className="account-menu__info-email">{user.email}</p>
            <p className="account-menu__role">{ROLE_LABELS[user.vai_tro]}</p>
          </div>

          {roleLinks[user.vai_tro]?.map(({ to, label, icon }) => (
            <Link key={to} to={to} className="account-menu__item" onClick={() => setIsOpen(false)}>
              <FontAwesomeIcon icon={icon} />
              {label}
              {to === MY_BOOKINGS_PATH && reviewCount > 0 && (
                <span className="account-menu__badge">Chờ đánh giá ({reviewCount})</span>
              )}
            </Link>
          ))}

          <Link to={PROFILE_PATH} className="account-menu__item" onClick={() => setIsOpen(false)}>
            <FontAwesomeIcon icon={faIdCard} />
            Hồ sơ cá nhân
          </Link>

          {/* Khách chưa đăng nhập xem chính sách qua link ở footer */}
          <Link to={POLICY_PATH} className="account-menu__item" onClick={() => setIsOpen(false)}>
            <FontAwesomeIcon icon={faFileContract} />
            Chính sách đặt và hủy tour
          </Link>

          <button type="button" className="account-menu__item account-menu__item--logout" onClick={handleLogout}>
            <FontAwesomeIcon icon={faRightFromBracket} />
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
