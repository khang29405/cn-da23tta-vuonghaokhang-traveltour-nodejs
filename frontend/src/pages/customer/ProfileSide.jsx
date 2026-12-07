import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChevronRight,
  faCircleCheck,
  faClipboardList,
  faGaugeHigh,
  faBriefcase,
  faHandHoldingDollar,
  faHeart,
  faHourglassHalf,
  faListCheck,
  faRoute,
  faPlaneDeparture,
  faStar,
  faSuitcaseRolling,
} from '@fortawesome/free-solid-svg-icons';
import { faCircle } from '@fortawesome/free-regular-svg-icons';
import { getMyBookings } from '../../api/bookingApi.js';
import { getFavorites } from '../../api/favoriteApi.js';
import { getManageBookings } from '../../api/manageBookingApi.js';
import { usePendingReviews } from '../../hooks/usePendingReviews.js';
import { ROLES, ADMIN_PATH, STAFF_PATH } from '../../config/roles.js';
import { MY_BOOKINGS_PATH, FAVORITES_PATH, NOT_FULLY_PAID_FILTER } from '../../config/booking.js';

// Ô còn thiếu là <label> trỏ tới ô nhập bên form, bấm vào là con trỏ nhảy sang đó để điền luôn
export const ProfileCompletion = ({ profile }) => {
  const isCustomer = profile.vai_tro === ROLES.CUSTOMER;
  const items = [
    { id: 'profile-ho_ten', label: 'Họ và tên', done: Boolean(profile.ho_ten) },
    {
      id: 'profile-so_dien_thoai',
      label: 'Số điện thoại',
      done: Boolean(profile.so_dien_thoai),
      hint: isCustomer ? 'Điền sẵn khi đặt tour' : 'Để liên hệ khi cần',
    },
    { id: 'profile-dia_chi', label: 'Địa chỉ', done: Boolean(profile.dia_chi), hint: 'Không bắt buộc' },
  ];
  const doneCount = items.filter((item) => item.done).length;
  const percent = Math.round((doneCount / items.length) * 100);
  const isComplete = doneCount === items.length;

  return (
    <section className="card profile-side-card" aria-labelledby="profile-completion-title">
      <div className="profile-completion__head">
        <h2 id="profile-completion-title" className="profile-side-card__title">
          <FontAwesomeIcon icon={faListCheck} className="profile-title-icon" />
          {isComplete ? 'Hồ sơ đã đầy đủ' : 'Hoàn thiện hồ sơ'}
        </h2>
        <span className="profile-completion__percent">{percent}%</span>
      </div>
      <div
        className={`profile-completion__bar${isComplete ? ' profile-completion__bar--done' : ''}`}
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Mức độ hoàn thiện hồ sơ"
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <ul className="profile-completion__list">
        {items.map(({ id, label, done, hint }) =>
          done ? (
            <li key={id} className="profile-completion__item profile-completion__item--done">
              <FontAwesomeIcon icon={faCircleCheck} />
              {label}
            </li>
          ) : (
            <li key={id}>
              <label htmlFor={id} className="profile-completion__item profile-completion__item--todo">
                <FontAwesomeIcon icon={faCircle} />
                <span>
                  Thêm {label.toLowerCase()}
                  {hint && <small>{hint}</small>}
                </span>
              </label>
            </li>
          ),
        )}
      </ul>
    </section>
  );
};

const CustomerShortcuts = () => {
  const [stats, setStats] = useState(null);
  const { bookings: toReview } = usePendingReviews(true);

  useEffect(() => {
    let ignore = false;
    // Chỉ cần số đếm nên lấy 1 dòng; counts của đơn luôn tính trên mọi đơn của khách
    Promise.all([getMyBookings({ limit: 1 }), getFavorites({ limit: 1 })])
      .then(([bookings, favorites]) => {
        if (ignore) return;
        const { counts } = bookings;
        setStats({
          upcoming: counts.cho_xac_nhan + counts.da_xac_nhan,
          done: counts.hoan_tat,
          favorites: favorites.pagination.total,
        });
      })
      .catch(() => {
        // Chỉ là lối tắt, tải lỗi thì ẩn số đếm thay vì báo lỗi lên trang hồ sơ
        if (!ignore) setStats(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // tone: mỗi mục một màu riêng (xem .profile-shortcuts__link--*), hợp với màu đang dùng cho mục đó ở nơi khác
  const links = [
    { to: MY_BOOKINGS_PATH, label: 'Chuyến sắp tới', icon: faPlaneDeparture, value: stats?.upcoming, tone: 'upcoming' },
    {
      to: `${MY_BOOKINGS_PATH}?status=hoan_tat`,
      label: 'Đã hoàn tất',
      icon: faSuitcaseRolling,
      value: stats?.done,
      tone: 'done',
    },
    {
      to: `${MY_BOOKINGS_PATH}?status=hoan_tat`,
      label: 'Chờ đánh giá',
      icon: faStar,
      value: stats ? toReview.length : undefined,
      tone: 'review',
    },
    { to: FAVORITES_PATH, label: 'Tour yêu thích', icon: faHeart, value: stats?.favorites, tone: 'favorite' },
  ];

  return <ShortcutCard title="Chuyến đi của bạn" icon={faRoute} links={links} isLoading={stats === null} />;
};

const ShortcutCard = ({ title, icon, links, isLoading }) => (
  <nav className="card profile-side-card" aria-labelledby="profile-shortcuts-title">
    <h2 id="profile-shortcuts-title" className="profile-side-card__title">
      <FontAwesomeIcon icon={icon} className="profile-title-icon" />
      {title}
    </h2>
    <ul className="profile-shortcuts">
      {links.map(({ to, label, icon: linkIcon, value, tone, counted = true }) => (
        <li key={label}>
          <Link to={to} className={`profile-shortcuts__link profile-shortcuts__link--${tone}`}>
            <FontAwesomeIcon icon={linkIcon} className="profile-shortcuts__icon" />
            <span className="profile-shortcuts__label">{label}</span>
            {counted && isLoading && <span className="skeleton profile-shortcuts__count-skeleton" />}
            {value !== undefined && <span className="profile-shortcuts__count">{value}</span>}
            <FontAwesomeIcon icon={faChevronRight} className="profile-shortcuts__caret" />
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

// Quản trị viên kế thừa quyền nhân viên: cùng hai số việc cần làm, chỉ khác khu vực mở ra
const WORKSPACES = {
  [ROLES.ADMIN]: { basePath: ADMIN_PATH, label: 'Vào trang quản trị', icon: faGaugeHigh },
  [ROLES.STAFF]: { basePath: STAFF_PATH, label: 'Xử lý đơn đặt tour', icon: faClipboardList },
};

const WorkShortcuts = ({ workspace }) => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      getManageBookings({ status: 'cho_xac_nhan', limit: 1 }),
      getManageBookings({ status: 'da_xac_nhan', paymentStatus: NOT_FULLY_PAID_FILTER, limit: 1 }),
    ])
      .then(([pending, unpaid]) => {
        if (!ignore) setStats({ pending: pending.pagination.total, unpaid: unpaid.pagination.total });
      })
      .catch(() => {
        if (!ignore) setStats(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const bookingsPath = `${workspace.basePath}/don-dat-tour`;
  const links = [
    {
      to: `${bookingsPath}?status=cho_xac_nhan`,
      label: 'Đơn chờ xác nhận',
      icon: faHourglassHalf,
      value: stats?.pending,
      tone: 'pending',
    },
    {
      // Cùng bộ lọc với ô "còn nợ" ở trang Tổng quan: đơn đi sớm nhất lên đầu để nhắc thu trước
      to: `${bookingsPath}?status=da_xac_nhan&paymentStatus=${NOT_FULLY_PAID_FILTER}&sort=departure`,
      label: 'Đơn còn nợ',
      icon: faHandHoldingDollar,
      value: stats?.unpaid,
      tone: 'debt',
    },
    { to: workspace.basePath, label: workspace.label, icon: workspace.icon, tone: 'upcoming', counted: false },
  ];

  return <ShortcutCard title="Công việc" icon={faBriefcase} links={links} isLoading={stats === null} />;
};

export const ProfileShortcuts = ({ role }) => {
  if (role === ROLES.CUSTOMER) return <CustomerShortcuts />;
  return WORKSPACES[role] ? <WorkShortcuts workspace={WORKSPACES[role]} /> : null;
};
