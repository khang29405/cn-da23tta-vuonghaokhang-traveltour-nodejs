import { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faXmark } from '@fortawesome/free-solid-svg-icons';
import DestinationList from './DestinationList.jsx';
import ContactDetails from './ContactDetails.jsx';
import { useTourDestinations } from './useTourDestinations.js';

const linkClassName = ({ isActive }) => `mobile-nav__link${isActive ? ' mobile-nav__link--active' : ''}`;

// Menu trượt từ cạnh trái cho màn hình dưới 1024px (không đủ chỗ cho cả hàng menu).
// Điểm đến, Liên hệ mở rộng ngay trong menu; mỗi lần chỉ mở một mục cho menu khỏi dài
const MobileNav = ({ onClose }) => {
  const [expanded, setExpanded] = useState(null);
  const closeRef = useRef(null);
  const destinations = useTourDestinations(expanded === 'destinations');

  // Khóa cuộn trang phía sau trong lúc mở menu, Esc để đóng
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const handleKeyDown = (event) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const toggle = (key) => setExpanded((current) => (current === key ? null : key));

  const renderToggle = (key, label) => (
    <button
      type="button"
      className={`mobile-nav__link${expanded === key ? ' mobile-nav__link--expanded' : ''}`}
      aria-expanded={expanded === key}
      onClick={() => toggle(key)}
    >
      {label}
      <FontAwesomeIcon icon={faChevronDown} className="mobile-nav__caret" />
    </button>
  );

  return (
    <div className="mobile-nav">
      <div className="mobile-nav__backdrop" onClick={onClose} aria-hidden="true" />
      <div id="mobile-nav" className="mobile-nav__panel" role="dialog" aria-label="Menu">
        <div className="mobile-nav__header">
          <span className="mobile-nav__title">Menu</span>
          <button ref={closeRef} type="button" className="mobile-nav__close" aria-label="Đóng menu" onClick={onClose}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <nav className="mobile-nav__links" aria-label="Menu chính">
          <NavLink to="/" end className={linkClassName} onClick={onClose}>
            Trang chủ
          </NavLink>
          <NavLink to="/tour" className={linkClassName} onClick={onClose}>
            Tour du lịch
          </NavLink>
          {renderToggle('destinations', 'Điểm đến')}
          {expanded === 'destinations' && (
            <div className="mobile-nav__sub nav-destinations">
              <DestinationList
                items={destinations.items}
                error={destinations.error}
                onRetry={destinations.retry}
                onNavigate={onClose}
              />
            </div>
          )}
          {renderToggle('contact', 'Liên hệ')}
          {expanded === 'contact' && (
            <div className="mobile-nav__sub">
              <ContactDetails onNavigate={onClose} />
            </div>
          )}
        </nav>
      </div>
    </div>
  );
};

export default MobileNav;
