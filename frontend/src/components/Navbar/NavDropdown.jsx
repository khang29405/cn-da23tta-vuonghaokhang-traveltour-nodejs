import { useCallback, useId, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { useDismiss } from '../../hooks/useDismiss.js';

// Mục menu có bảng thả xuống (Điểm đến, Liên hệ) trên máy tính; bấm để mở, bấm ra ngoài hoặc Esc để đóng.
// Bấm một link trong bảng (chuyển trang, gọi điện...) cũng đóng bảng
// isActive: đang ở trang của mục này (ví dụ /diem-den) thì tô màu như các link khác trên menu
const NavDropdown = ({ label, panelClassName = '', isActive = false, onOpen, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  const close = useCallback((options) => {
    setIsOpen(false);
    if (options?.restoreFocus) buttonRef.current?.focus();
  }, []);
  useDismiss(rootRef, isOpen, close);

  const toggle = () => {
    if (!isOpen) onOpen?.();
    setIsOpen(!isOpen);
  };

  return (
    <div className="nav-dropdown" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`navbar__link nav-dropdown__toggle${isOpen ? ' nav-dropdown__toggle--open' : ''}${
          isActive ? ' navbar__link--active' : ''
        }`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={toggle}
      >
        {label}
        <FontAwesomeIcon icon={faChevronDown} className="nav-dropdown__caret" />
      </button>
      {isOpen && (
        <div
          id={panelId}
          className={`nav-dropdown__panel ${panelClassName}`}
          onClick={(event) => event.target.closest('a') && setIsOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export default NavDropdown;
