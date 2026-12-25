import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBell } from '@fortawesome/free-regular-svg-icons';
import { faCheckDouble, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { getNotifications, readAllNotifications, readNotification } from '../../api/notificationApi.js';
import { useUnreadNotificationCount } from '../../hooks/useUnreadNotificationCount.js';
import { useDismiss } from '../../hooks/useDismiss.js';
import { useAuth } from '../../context/authContext.js';
import { formatBookingCode, formatDateTime } from '../../utils/format.js';
import { DEFAULT_TYPE, NOTIFICATION_TYPES, getNotificationLink } from './notificationTypes.js';
import './NotificationBell.css';

const PAGE_SIZE = 10;
// Số tiền, ngày, số điện thoại trong nội dung: in đậm để đọc lướt vẫn thấy
const KEY_FACT = /(\d{1,3}(?:\.\d{3})+ đ|\d{2}\/\d{2}\/\d{4}|0\d{9})/;

// ngay_tao là giờ máy chủ không kèm múi giờ, trình duyệt hiểu là giờ máy người dùng (cùng giờ Việt Nam)
const formatTime = (value) => {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} giờ trước`;
  return formatDateTime(value);
};

const highlight = (text) =>
  text.split(KEY_FACT).map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part));

const NotificationItem = ({ notification, role, onOpen }) => {
  const { icon, tone, action } = NOTIFICATION_TYPES[notification.loai] ?? DEFAULT_TYPE;
  const link = getNotificationLink(notification, role);
  const textRef = useRef(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLong, setIsLong] = useState(false);

  // Chỉ hiện "Xem thêm" khi nội dung thật sự bị cắt ở 2 dòng
  useLayoutEffect(() => {
    const element = textRef.current;
    if (element && !isExpanded) setIsLong(element.scrollHeight > element.clientHeight + 1);
  }, [isExpanded, notification.noi_dung]);

  const context = [
    notification.ngay_dat && formatBookingCode(notification.ma_don, notification.ngay_dat),
    notification.ten_tour,
  ].filter(Boolean);

  return (
    <li className={`notification-item notification-item--${tone}${notification.da_doc ? '' : ' notification-item--unread'}`}>
      <span className="notification-item__icon" aria-hidden="true">
        <FontAwesomeIcon icon={icon} />
      </span>
      <div className="notification-item__body">
        <p className="notification-item__head">
          {link ? (
            <Link to={link} className="notification-item__title" onClick={() => onOpen(notification)}>
              {!notification.da_doc && <span className="visually-hidden">Chưa đọc: </span>}
              {notification.tieu_de}
            </Link>
          ) : (
            <span className="notification-item__title">{notification.tieu_de}</span>
          )}
          <span className="notification-item__time">{formatTime(notification.ngay_tao)}</span>
        </p>
        <p
          ref={textRef}
          className={`notification-item__text${isExpanded ? '' : ' notification-item__text--clamped'}`}
        >
          {highlight(notification.noi_dung)}
        </p>
        {(isLong || isExpanded) && (
          <button
            type="button"
            className="notification-item__more"
            onClick={() => setIsExpanded((expanded) => !expanded)}
            aria-expanded={isExpanded}
          >
            {isExpanded ? 'Thu gọn' : 'Xem thêm'}
          </button>
        )}
        {context.length > 0 && (
          <p className="notification-item__context">
            <span className="notification-item__trip">{context.join(' · ')}</span>
            {link && (
              <span className="notification-item__action" aria-hidden="true">
                {action}
                <FontAwesomeIcon icon={faChevronRight} />
              </span>
            )}
          </p>
        )}
      </div>
    </li>
  );
};

const NotificationSkeleton = () => (
  <ul className="notification-bell__list" aria-hidden="true">
    {[0, 1, 2].map((key) => (
      <li key={key} className="notification-item">
        <span className="skeleton notification-item__icon" />
        <span className="notification-item__body">
          <span className="skeleton notification-item__line" />
          <span className="skeleton notification-item__line notification-item__line--short" />
        </span>
      </li>
    ))}
  </ul>
);

const NotificationBell = () => {
  const { user } = useAuth();
  const [unread, setUnread] = useUnreadNotificationCount();
  const [isOpen, setIsOpen] = useState(false);
  const [list, setList] = useState({ items: [], page: 0, totalPages: 1 });
  const [status, setStatus] = useState('idle');
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);

  const close = useCallback(({ restoreFocus } = {}) => {
    setIsOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);
  useDismiss(wrapRef, isOpen, close);

  const loadPage = async (page) => {
    setStatus(page === 1 ? 'loading' : 'loading-more');
    try {
      const data = await getNotifications({ page, limit: PAGE_SIZE });
      setList((current) => ({
        items: page === 1 ? data.items : [...current.items, ...data.items],
        page,
        totalPages: data.pagination.totalPages,
      }));
      setUnread(data.chua_doc);
      setStatus('ready');
    } catch {
      setStatus(page === 1 ? 'error' : 'ready');
    }
  };

  // Mỗi lần mở đều tải lại trang đầu để thấy thông báo mới nhất
  const toggle = () => {
    if (isOpen) {
      close();
      return;
    }
    setIsOpen(true);
    loadPage(1);
  };

  const markLocal = (predicate) =>
    setList((current) => ({
      ...current,
      items: current.items.map((item) => (predicate(item) ? { ...item, da_doc: true } : item)),
    }));

  // Đánh dấu ngay trên giao diện rồi mới gọi API: người dùng đã rời sang trang đơn, lỗi thì lần tải sau tự sửa lại số
  const handleOpen = (notification) => {
    close();
    if (notification.da_doc) return;
    markLocal((item) => item.ma_thong_bao === notification.ma_thong_bao);
    setUnread((count) => Math.max(count - 1, 0));
    readNotification(notification.ma_thong_bao)
      .then((data) => setUnread(data.chua_doc))
      .catch(() => {});
  };

  const handleReadAll = async () => {
    try {
      await readAllNotifications();
      markLocal(() => true);
      setUnread(0);
    } catch {
      // Lỗi mạng: giữ nguyên, người dùng bấm lại được
    }
  };

  const badge = unread > 99 ? '99+' : unread;

  return (
    <div className="notification-bell" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="notification-bell__toggle"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
        title="Thông báo"
      >
        <FontAwesomeIcon icon={faBell} />
        {unread > 0 && (
          <span className="notification-bell__badge" aria-hidden="true">
            {badge}
          </span>
        )}
      </button>

      {isOpen && (
        <section className="notification-bell__panel" aria-label="Thông báo">
          <header className="notification-bell__header">
            <p className="notification-bell__heading">Thông báo</p>
            <button
              type="button"
              className="notification-bell__read-all"
              onClick={handleReadAll}
              disabled={unread === 0}
            >
              <FontAwesomeIcon icon={faCheckDouble} />
              Đánh dấu đã đọc tất cả
            </button>
          </header>

          {status === 'loading' && <NotificationSkeleton />}
          {status === 'error' && (
            <div className="notification-bell__message">
              <p>Không tải được thông báo.</p>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => loadPage(1)}>
                Thử lại
              </button>
            </div>
          )}
          {(status === 'ready' || status === 'loading-more') && list.items.length === 0 && (
            <div className="notification-bell__message">
              <FontAwesomeIcon icon={faBell} className="notification-bell__empty-icon" />
              <p>Chưa có thông báo nào.</p>
            </div>
          )}
          {(status === 'ready' || status === 'loading-more') && list.items.length > 0 && (
            <ul className="notification-bell__list">
              {list.items.map((notification) => (
                <NotificationItem
                  key={notification.ma_thong_bao}
                  notification={notification}
                  role={user.vai_tro}
                  onOpen={handleOpen}
                />
              ))}
              {list.page < list.totalPages && (
                <li className="notification-bell__more">
                  <button
                    type="button"
                    className="notification-bell__more-button"
                    onClick={() => loadPage(list.page + 1)}
                    disabled={status === 'loading-more'}
                  >
                    {status === 'loading-more' ? 'Đang tải...' : 'Xem thêm thông báo cũ hơn'}
                  </button>
                </li>
              )}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};

export default NotificationBell;
