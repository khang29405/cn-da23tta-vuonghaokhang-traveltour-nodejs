import { Link, NavLink, Outlet } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUpRightFromSquare, faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import Logo from '../Logo/Logo.jsx';
import UserAvatar from '../UserAvatar/UserAvatar.jsx';
import NotificationBell from '../NotificationBell/NotificationBell.jsx';
import { useAuth } from '../../context/authContext.js';
import { ROLE_LABELS, PROFILE_PATH } from '../../config/roles.js';
import { NEW_CONTACT_REQUESTS } from '../../config/dashboardMenus.js';
import { useNewContactRequestCount } from '../../hooks/useNewContactRequestCount.js';
import './DashboardLayout.css';

const linkClassName = ({ isActive }) => `dashboard__link${isActive ? ' dashboard__link--active' : ''}`;

const DashboardLayout = ({ title, basePath, menu }) => {
  const { user, logout } = useAuth();
  const counts = {
    [NEW_CONTACT_REQUESTS]: useNewContactRequestCount(menu.some((item) => item.countKey === NEW_CONTACT_REQUESTS)),
  };

  return (
    <div className="dashboard">
      <header className="dashboard__header">
        <div className="dashboard__brand">
          <Logo />
          <span className="dashboard__area">{title}</span>
        </div>

        <div className="dashboard__account">
          <Link to="/" className="dashboard__site-link" target="_blank" rel="noreferrer">
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
            <span className="dashboard__hide-mobile">Xem trang web</span>
          </Link>
          <NotificationBell />
          <Link to={PROFILE_PATH} className="dashboard__user" title="Hồ sơ cá nhân" aria-label={`Hồ sơ cá nhân của ${user.ho_ten}`}>
            <UserAvatar user={user} />
            <span className="dashboard__hide-mobile">
              {user.ho_ten}
              <small className="dashboard__user-role">{ROLE_LABELS[user.vai_tro]}</small>
            </span>
          </Link>
          {/* Không tự chuyển trang: ProtectedRoute thấy đã đăng xuất sẽ đưa về trang đăng nhập */}
          <button type="button" className="btn btn--outline btn--sm" onClick={logout} aria-label="Đăng xuất">
            <FontAwesomeIcon icon={faRightFromBracket} />
            <span className="dashboard__hide-mobile">Đăng xuất</span>
          </button>
        </div>
      </header>

      <div className="dashboard__body">
        <nav className="dashboard__sidebar" aria-label={`Menu ${title.toLowerCase()}`}>
          {menu.map(({ path, label, icon, countKey }) => {
            const count = counts[countKey] ?? 0;
            return (
              <NavLink key={path} to={path ? `${basePath}/${path}` : basePath} end={!path} className={linkClassName}>
                <FontAwesomeIcon icon={icon} className="dashboard__link-icon" />
                {label}
                {count > 0 && (
                  <span className="dashboard__count" title={`${count} yêu cầu mới chưa xử lý`}>
                    {count > 99 ? '99+' : count}
                    <span className="visually-hidden"> yêu cầu mới</span>
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <main className="dashboard__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
