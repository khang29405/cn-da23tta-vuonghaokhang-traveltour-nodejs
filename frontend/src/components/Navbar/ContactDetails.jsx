import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faClock,
  faCommentDots,
  faEnvelope,
  faLocationDot,
  faPhone,
} from '@fortawesome/free-solid-svg-icons';
import siteInfo from '../../config/siteInfo.js';
import { CONTACT_PATH } from '../../config/contactRequest.js';

// Thông tin lấy từ siteInfo như footer; dùng cho bảng Liên hệ (máy tính) và mục mở rộng trong menu điện thoại
const ContactDetails = ({ onNavigate }) => (
  <div className="nav-contact">
    <a href={siteInfo.hotlineHref} className="nav-contact__hotline">
      <FontAwesomeIcon icon={faPhone} />
      <span>
        <span className="nav-contact__label">Hotline đặt tour</span>
        <strong>{siteInfo.hotline}</strong>
      </span>
    </a>
    <ul className="nav-contact__list">
      <li>
        <FontAwesomeIcon icon={faClock} />
        {siteInfo.workingHours}
      </li>
      <li>
        <FontAwesomeIcon icon={faEnvelope} />
        <a href={`mailto:${siteInfo.email}`}>{siteInfo.email}</a>
      </li>
      <li>
        <FontAwesomeIcon icon={faLocationDot} />
        {siteInfo.address}
      </li>
    </ul>
    <div className="nav-contact__actions">
      <a href={siteInfo.hotlineHref} className="btn btn--primary btn--sm">
        <FontAwesomeIcon icon={faPhone} />
        Gọi ngay
      </a>
      <a href={siteInfo.zalo} target="_blank" rel="noreferrer" className="btn btn--outline btn--sm">
        <FontAwesomeIcon icon={faCommentDots} />
        Nhắn Zalo
      </a>
    </div>
    <Link to={CONTACT_PATH} className="nav-contact__more" onClick={onNavigate}>
      Gửi yêu cầu tư vấn
      <FontAwesomeIcon icon={faArrowRight} />
    </Link>
  </div>
);

export default ContactDetails;
