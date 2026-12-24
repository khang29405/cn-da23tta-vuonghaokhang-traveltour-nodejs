import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faLocationDot,
  faPhone,
  faCommentDots,
  faClock,
  faHeadset,
  faMoneyBillWave,
  faBuildingColumns,
  faCreditCard,
  faArrowUp,
} from '@fortawesome/free-solid-svg-icons';
import { faFacebookF, faTiktok } from '@fortawesome/free-brands-svg-icons';
import Logo from '../Logo/Logo.jsx';
import siteInfo from '../../config/siteInfo.js';
import PolicyLink from '../PolicyLink/PolicyLink.jsx';
import { getTourTypes, getDeparturePoints } from '../../api/categoryApi.js';
import './Footer.css';

const currentYear = new Date().getFullYear();

const socialLinks = [
  { label: 'Facebook', icon: faFacebookF, url: siteInfo.socials.facebook },
  // Font Awesome bản miễn phí không có icon Zalo nên hiện chữ
  { label: 'Zalo', text: 'Zalo', url: siteInfo.socials.zalo },
  { label: 'TikTok', icon: faTiktok, url: siteInfo.socials.tiktok },
];

const bookingSteps = [
  { title: 'Chọn tour và ngày khởi hành', text: 'Mỗi lịch khởi hành ghi rõ số chỗ còn lại.' },
  { title: 'Gửi yêu cầu giữ chỗ', text: 'Nhân viên kiểm tra và xác nhận đơn của bạn.' },
  { title: 'Thanh toán sau khi xác nhận', text: 'Theo dõi trạng thái đơn trong mục “Đơn của tôi”.' },
];

const paymentIcons = { cash: faMoneyBillWave, bank: faBuildingColumns, online: faCreditCard };

const scrollToTop = () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
};

const FooterLinkColumn = ({ title, links }) =>
  links.length > 0 && (
    <div>
      <h3 className="footer__heading">{title}</h3>
      <ul className="footer__list">
        {links.map(({ to, label }) => (
          <li key={to}>
            {/* Đang ở /tour thì chỉ đổi bộ lọc trên URL, phải tự cuộn lên để thấy kết quả */}
            <Link to={to} onClick={() => window.scrollTo({ top: 0 })}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

// Tải danh mục lỗi thì không hiện hai cột này, phần còn lại của footer vẫn hiện
const FooterTourLinks = () => {
  const [categories, setCategories] = useState({ tourTypes: [], departurePoints: [] });

  useEffect(() => {
    Promise.all([getTourTypes(), getDeparturePoints()])
      .then(([tourTypes, departurePoints]) => setCategories({ tourTypes, departurePoints }))
      .catch(() => {});
  }, []);

  return (
    <>
      <FooterLinkColumn
        title="Loại tour"
        links={categories.tourTypes.map((type) => ({
          to: `/tour?tourType=${type.ma_loai_tour}`,
          label: type.ten_loai_tour,
        }))}
      />
      <FooterLinkColumn
        title="Khởi hành từ"
        links={categories.departurePoints.map((point) => ({
          to: `/tour?departurePoint=${point.ma_diem_khoi_hanh}`,
          label: point.ten_diem_khoi_hanh,
        }))}
      />
    </>
  );
};

const Footer = () => (
  <footer className="footer">
    <div className="footer__help">
      <div className="container footer__help-inner">
        <div className="footer__help-text">
          <FontAwesomeIcon icon={faHeadset} className="footer__help-icon" />
          <div>
            <p className="footer__help-title">Cần tư vấn chọn tour?</p>
            <p className="footer__help-sub">Tổng đài trả lời {siteInfo.workingHours}</p>
          </div>
        </div>
        <div className="footer__help-actions">
          <a href={siteInfo.hotlineHref} className="btn btn--primary">
            <FontAwesomeIcon icon={faPhone} />
            {siteInfo.hotline}
          </a>
          <a href={siteInfo.zalo} target="_blank" rel="noreferrer" className="btn btn--outline">
            <FontAwesomeIcon icon={faCommentDots} />
            Zalo
          </a>
        </div>
      </div>
    </div>

    <div className="container footer__grid">
      <div className="footer__brand">
        <Logo variant="light" />
        <p className="footer__desc">{siteInfo.slogan}</p>
        <div className="footer__socials">
          {socialLinks.map(({ label, icon, text, url }) => (
            <a key={label} href={url} target="_blank" rel="noreferrer" className="footer__social" aria-label={label}>
              {icon ? <FontAwesomeIcon icon={icon} /> : <span className="footer__social-text">{text}</span>}
            </a>
          ))}
        </div>
      </div>

      <div>
        <h3 className="footer__heading">Đặt tour tại {siteInfo.name}</h3>
        <ol className="footer__steps">
          {bookingSteps.map(({ title, text }) => (
            <li key={title} className="footer__step">
              <span className="footer__step-title">{title}</span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <div className="footer__note">
          <p>Đơn chưa được xác nhận có thể hủy miễn phí ngay trên website.</p>
          <PolicyLink newTab={false} className="footer__link" />
        </div>
      </div>

      <FooterTourLinks />

      <div>
        <h3 className="footer__heading">Liên hệ</h3>
        <ul className="footer__list footer__contact">
          <li>
            <FontAwesomeIcon icon={faLocationDot} />
            <span>{siteInfo.address}</span>
          </li>
          <li>
            <FontAwesomeIcon icon={faCommentDots} />
            <a href={siteInfo.zalo} target="_blank" rel="noreferrer">
              Zalo {siteInfo.hotline}
            </a>
          </li>
          <li>
            <FontAwesomeIcon icon={faClock} />
            <span>{siteInfo.workingHours}</span>
          </li>
        </ul>

        <h3 className="footer__heading footer__heading--spaced">Thanh toán</h3>
        <ul className="footer__list footer__contact">
          {siteInfo.paymentMethods.map(({ type, label }) => (
            <li key={label}>
              <FontAwesomeIcon icon={paymentIcons[type] ?? faMoneyBillWave} />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>

    <div className="footer__bottom">
      <div className="container footer__bottom-inner">
        <span>
          © {currentYear} {siteInfo.companyName}
        </span>
        <button type="button" className="footer__top" onClick={scrollToTop}>
          Lên đầu trang
          <FontAwesomeIcon icon={faArrowUp} />
        </button>
      </div>
    </div>
  </footer>
);

export default Footer;
