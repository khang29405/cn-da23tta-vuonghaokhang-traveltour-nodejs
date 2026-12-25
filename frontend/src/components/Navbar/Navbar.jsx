import { useCallback, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars, faCircleUser } from '@fortawesome/free-solid-svg-icons';
import Logo from '../Logo/Logo.jsx';
import AccountMenu from './AccountMenu.jsx';
import FavoriteNavLink from './FavoriteNavLink.jsx';
import NotificationBell from '../NotificationBell/NotificationBell.jsx';
import NavDropdown from './NavDropdown.jsx';
import DestinationList from './DestinationList.jsx';
import ContactDetails from './ContactDetails.jsx';
import MobileNav from './MobileNav.jsx';
import { useTourDestinations } from './useTourDestinations.js';
import { useAuth } from '../../context/authContext.js';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { ROLES } from '../../config/roles.js';
import { CONTACT_PATH } from '../../config/contactRequest.js';
import './Navbar.css';

const linkClassName = ({ isActive }) => `navbar__link${isActive ? ' navbar__link--active' : ''}`;

const Navbar = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  // Từ 1024px đủ chỗ cho cả hàng menu; nhỏ hơn thì gom vào menu trượt mở bằng nút ☰
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [wantsDestinations, setWantsDestinations] = useState(false);
  const destinations = useTourDestinations(wantsDestinations);
  const menuButtonRef = useRef(null);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <button
          ref={menuButtonRef}
          type="button"
          className="navbar__menu-button"
          aria-label="Mở menu"
          aria-expanded={isMenuOpen}
          aria-controls={isMenuOpen ? 'mobile-nav' : undefined}
          onClick={() => setIsMenuOpen(true)}
        >
          <FontAwesomeIcon icon={faBars} />
        </button>

        <Logo />

        <nav className="navbar__menu" aria-label="Menu chính">
          <NavLink to="/" end className={linkClassName}>
            Trang chủ
          </NavLink>
          <NavLink to="/tour" className={linkClassName}>
            Tour du lịch
          </NavLink>
          <NavDropdown
            label="Điểm đến"
            panelClassName="nav-destinations"
            isActive={pathname === '/diem-den'}
            onOpen={() => setWantsDestinations(true)}
          >
            <p className="nav-destinations__heading">Điểm đến được đặt nhiều</p>
            <DestinationList items={destinations.items} error={destinations.error} onRetry={destinations.retry} />
          </NavDropdown>
          <NavDropdown label="Liên hệ" panelClassName="nav-dropdown__panel--contact" isActive={pathname === CONTACT_PATH}>
            <ContactDetails />
          </NavDropdown>
        </nav>

        <div className="navbar__actions">
          {user ? (
            <>
              {user.vai_tro === ROLES.CUSTOMER && <FavoriteNavLink />}
              <NotificationBell />
              <AccountMenu user={user} />
            </>
          ) : (
            <>
              <Link to="/dang-nhap" className="btn btn--outline btn--sm navbar__login" aria-label="Đăng nhập">
                <FontAwesomeIcon icon={faCircleUser} />
                <span className="navbar__login-text">Đăng nhập</span>
              </Link>
              <Link to="/dang-ky" className="btn btn--primary btn--sm navbar__register">
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>

      {isMenuOpen && !isDesktop && <MobileNav onClose={closeMenu} />}
    </header>
  );
};

export default Navbar;
