import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileContract } from '@fortawesome/free-solid-svg-icons';
import { POLICY_PATH } from '../../config/bookingPolicy.js';
import './PolicyLink.css';

// Mặc định mở tab mới: đa số chỗ đặt link đang giữa thao tác (form đặt tour, hộp thoại), chuyển trang sẽ mất dữ liệu
const PolicyLink = ({ children = 'Chính sách đặt và hủy tour', newTab = true, className = '' }) => (
  <Link
    to={POLICY_PATH}
    className={`policy-link ${className}`.trim()}
    {...(newTab ? { target: '_blank', rel: 'noreferrer' } : {})}
  >
    <FontAwesomeIcon icon={faFileContract} />
    {children}
  </Link>
);

export default PolicyLink;
