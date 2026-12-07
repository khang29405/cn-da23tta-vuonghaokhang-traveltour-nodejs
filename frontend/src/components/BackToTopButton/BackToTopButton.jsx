import { useSyncExternalStore } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUp } from '@fortawesome/free-solid-svg-icons';
import './BackToTopButton.css';

// Cuộn gần hết màn hình đầu là hiện nút; trang chỉ dài khoảng một màn hình thì nút không hiện
const SHOW_AFTER_SCREENS = 0.8;

const subscribe = (onChange) => {
  window.addEventListener('scroll', onChange, { passive: true });
  window.addEventListener('resize', onChange);
  return () => {
    window.removeEventListener('scroll', onChange);
    window.removeEventListener('resize', onChange);
  };
};

const getIsPastThreshold = () => window.scrollY > window.innerHeight * SHOW_AFTER_SCREENS;

// Chỉ đặt ở các trang dài (trang chủ, danh sách tour, chi tiết tour, chính sách), không đặt trong Layout chung
// để nút không nổi lên trên các trang form
const BackToTopButton = () => {
  const isVisible = useSyncExternalStore(subscribe, getIsPastThreshold);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      className={`back-to-top${isVisible ? ' back-to-top--visible' : ''}`}
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      onClick={scrollToTop}
    >
      <FontAwesomeIcon icon={faArrowUp} />
    </button>
  );
};

export default BackToTopButton;
