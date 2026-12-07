import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCalendarDays,
  faChevronRight,
  faCircleExclamation,
  faEnvelope,
  faRotateRight,
  faUserTag,
} from '@fortawesome/free-solid-svg-icons';
import UserAvatar from '../../components/UserAvatar/UserAvatar.jsx';
import ProfileInfoForm from './ProfileInfoForm.jsx';
import ChangePasswordForm from './ChangePasswordForm.jsx';
import { ProfileCompletion, ProfileShortcuts } from './ProfileSide.jsx';
import ProfileNextTrip from './ProfileNextTrip.jsx';
import { getProfile } from '../../api/profileApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { ROLES, ROLE_LABELS } from '../../config/roles.js';
import { useAuth } from '../../context/authContext.js';
import { formatDateOnly } from '../../utils/format.js';
import './ProfilePage.css';

const ProfileSkeleton = () => (
  <div className="profile-page__layout" aria-busy="true" aria-label="Đang tải hồ sơ">
    <div className="card profile-summary">
      <span className="skeleton profile-skeleton__avatar" />
      <span className="skeleton profile-skeleton__line" />
      <span className="skeleton profile-skeleton__line profile-skeleton__line--short" />
    </div>
    <div className="profile-page__forms">
      {[5, 4].map((rows) => (
        <div key={rows} className="card profile-section">
          <span className="skeleton profile-skeleton__title" />
          {Array.from({ length: rows }, (_, index) => (
            <span key={index} className="skeleton profile-skeleton__field" />
          ))}
        </div>
      ))}
    </div>
  </div>
);

// Dùng chung cho mọi vai trò (khách hàng, nhân viên, quản trị viên); mỗi người chỉ thấy hồ sơ của mình
const ProfilePage = () => {
  // Lấy vai trò từ phiên đăng nhập (có ngay) để bố cục không nhảy khi hồ sơ tải xong
  const isCustomer = useAuth().user.vai_tro === ROLES.CUSTOMER;
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState('');

  const loadProfile = useCallback(async () => {
    setLoadError('');
    try {
      setProfile(await getProfile());
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const renderContent = () => {
    if (loadError) {
      return (
        <div className="alert alert--error profile-page__error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không tải được hồ sơ. {loadError}</span>
          <button type="button" className="btn btn--outline btn--sm" onClick={loadProfile}>
            <FontAwesomeIcon icon={faRotateRight} />
            Thử lại
          </button>
        </div>
      );
    }
    if (!profile) return <ProfileSkeleton />;

    return (
      <div className={`profile-page__layout${isCustomer ? ' profile-page__layout--with-trip' : ''}`}>
        <aside className="profile-page__side" aria-label="Tóm tắt tài khoản">
          <div className="card profile-summary">
            <UserAvatar user={profile} size="lg" />
            <p className="profile-summary__name">{profile.ho_ten}</p>
            <p className="profile-summary__email">
              <FontAwesomeIcon icon={faEnvelope} />
              {profile.email}
            </p>
            <dl className="profile-summary__meta">
              <div>
                <dt>
                  <FontAwesomeIcon icon={faUserTag} />
                  Vai trò
                </dt>
                <dd>{ROLE_LABELS[profile.vai_tro]}</dd>
              </div>
              <div>
                <dt>
                  <FontAwesomeIcon icon={faCalendarDays} />
                  Ngày tham gia
                </dt>
                <dd>{formatDateOnly(profile.ngay_tao.slice(0, 10))}</dd>
              </div>
            </dl>
          </div>
          <ProfileCompletion profile={profile} />
          <ProfileShortcuts role={profile.vai_tro} />
        </aside>
        {isCustomer && (
          <div className="profile-page__trip">
            <ProfileNextTrip />
          </div>
        )}
        <div className="profile-page__forms">
          <ProfileInfoForm profile={profile} onSaved={setProfile} />
          <ChangePasswordForm />
        </div>
      </div>
    );
  };

  return (
    <div className={`container profile-page${isCustomer ? ' profile-page--wide' : ''}`}>
      <nav className="breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <FontAwesomeIcon icon={faChevronRight} />
        <span aria-current="page">Hồ sơ</span>
      </nav>
      <h1 className="profile-page__title">Hồ sơ cá nhân</h1>
      {renderContent()}
    </div>
  );
};

export default ProfilePage;
