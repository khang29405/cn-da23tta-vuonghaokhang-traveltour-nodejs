import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCommentDots, faPhone } from '@fortawesome/free-solid-svg-icons';
import siteInfo from '../../config/siteInfo.js';
import './ContactLinks.css';

// Dùng trong câu chữ ("vui lòng liên hệ ..."), để chỗ nào nhắc tới hotline cũng có Zalo đi kèm như footer
const ContactLinks = () => (
  <span className="contact-links">
    <a href={siteInfo.hotlineHref}>
      <FontAwesomeIcon icon={faPhone} />
      {siteInfo.hotline}
    </a>{' '}
    hoặc{' '}
    <a href={siteInfo.zalo} target="_blank" rel="noreferrer">
      <FontAwesomeIcon icon={faCommentDots} />
      nhắn tin qua Zalo
    </a>
  </span>
);

export default ContactLinks;
