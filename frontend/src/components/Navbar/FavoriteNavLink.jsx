import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart } from '@fortawesome/free-regular-svg-icons';
import { FAVORITES_PATH } from '../../config/booking.js';

// Lối vào nhanh trang Tour yêu thích (giống mục "Saved" của các trang đặt chỗ)
const FavoriteNavLink = () => (
  <NavLink
    to={FAVORITES_PATH}
    className={({ isActive }) => `navbar__favorite${isActive ? ' navbar__favorite--active' : ''}`}
    aria-label="Tour yêu thích"
    title="Tour yêu thích"
  >
    <FontAwesomeIcon icon={faHeart} />
    <span className="navbar__favorite-text">Yêu thích</span>
  </NavLink>
);

export default FavoriteNavLink;
