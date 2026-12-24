import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBan,
  faChevronRight,
  faCommentDots,
  faHandHoldingDollar,
  faPhone,
  faPlaneDeparture,
  faReceipt,
  faRotateLeft,
  faUserCheck,
  faWallet,
} from '@fortawesome/free-solid-svg-icons';
import bookingPolicy from '../../config/bookingPolicy.js';
import siteInfo from '../../config/siteInfo.js';
import { MY_BOOKINGS_PATH } from '../../config/booking.js';
import { formatPrice } from '../../utils/format.js';
import BackToTopButton from '../../components/BackToTopButton/BackToTopButton.jsx';
import './PolicyPage.css';

const {
  depositPercent,
  depositDays,
  fullPaymentDaysBefore,
  lateBookingPaymentDays,
  reminderEmailDaysBefore,
  refundWorkingDays,
  cancellationFees,
} = bookingPolicy;

const SECTIONS = [
  { id: 'dat-tour', title: 'Đặt tour và thanh toán', icon: faWallet },
  { id: 'huy-tour', title: 'Hủy tour', icon: faBan },
  { id: 'hoan-tien', title: 'Hoàn tiền', icon: faRotateLeft },
];

const SUMMARY = [
  { label: 'Giữ chỗ', value: 'Ngay khi đặt, chưa cần trả tiền' },
  { label: 'Đặt cọc', value: `Ít nhất ${depositPercent}%, trong ${depositDays} ngày sau khi xác nhận` },
  { label: 'Thanh toán đủ', value: `Chậm nhất ${fullPaymentDaysBefore} ngày trước khởi hành` },
  { label: 'Hủy khi chưa xác nhận', value: 'Tự hủy trên website, miễn phí' },
];

const MILESTONES = [
  {
    icon: faReceipt,
    when: 'Lúc đặt',
    title: 'Đặt tour, giữ chỗ',
    text: 'Chỗ được giữ ngay, chưa cần thanh toán. Đơn ở trạng thái “Chờ xác nhận”.',
  },
  {
    icon: faUserCheck,
    when: 'Sau khi đặt',
    title: 'Nhân viên gọi xác nhận',
    text: 'Kiểm tra ngày đi, số khách và hướng dẫn thanh toán. Đơn chuyển sang “Đã xác nhận”.',
  },
  {
    icon: faWallet,
    when: `Trong ${depositDays} ngày`,
    title: `Đặt cọc ít nhất ${depositPercent}%`,
    text: 'Quá hạn mà chưa cọc, hệ thống tự hủy đơn để nhường chỗ cho khách khác.',
  },
  {
    icon: faHandHoldingDollar,
    when: `Trước khởi hành ${fullPaymentDaysBefore} ngày`,
    title: 'Thanh toán đủ',
    text: `Quá hạn mà chưa trả đủ, hệ thống tự hủy đơn. Đặt sát ngày hơn thì không cần cọc, thanh toán đủ trong ${lateBookingPaymentDays} ngày kể từ ngày đặt (chậm nhất trước ngày khởi hành 1 ngày).`,
  },
  {
    icon: faPlaneDeparture,
    when: 'Ngày khởi hành',
    title: 'Lên đường',
    text: 'Có mặt tại điểm hẹn. Trả nốt tại điểm hẹn chỉ khi nhân viên đã đồng ý trước.',
  },
];

// Ví dụ tính bằng chính các con số trong bookingPolicy để luôn khớp bảng phí khi đổi chính sách
const EXAMPLE_TOTAL = 10_000_000;
const EXAMPLE_DAYS = 10;
const exampleLevel = cancellationFees.find((item) => EXAMPLE_DAYS >= item.minDays);
const exampleFee = (EXAMPLE_TOTAL * exampleLevel.percent) / 100;
const exampleDeposit = (EXAMPLE_TOTAL * depositPercent) / 100;

// Mốc ngày ghi dưới từng đoạn của thanh phí hủy, theo minDays trong bookingPolicy
const describeRange = (level, index) => {
  if (index === 0) return `Từ ${level.minDays} ngày trở lên`;
  const upper = cancellationFees[index - 1].minDays - 1;
  return Number.isFinite(level.minDays) ? `${level.minDays}–${upper} ngày` : `Dưới ${upper + 1} ngày hoặc không đến`;
};

const Section = ({ index, children }) => {
  const { id, title, icon } = SECTIONS[index];
  return (
    <section id={id} className="policy-section">
      <h2 className="policy-section__title">
        <span className="policy-section__icon" aria-hidden="true">
          <FontAwesomeIcon icon={icon} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
};

const PolicyPage = () => (
  <div className="policy-page">
    <header className="policy-hero">
      <div className="container policy-hero__inner">
        <nav className="breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <FontAwesomeIcon icon={faChevronRight} />
          <span aria-current="page">Chính sách đặt tour và hủy tour</span>
        </nav>
        <h1 className="policy-hero__title">Chính sách đặt tour và hủy tour</h1>
        <p className="policy-hero__lead">Áp dụng cho mọi đơn đặt tour tại {siteInfo.companyName}.</p>
        <dl className="policy-summary">
          {SUMMARY.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>

    <div className="container policy-page__layout">
      <nav className="policy-toc" aria-label="Mục lục">
        <p className="policy-toc__title">Nội dung</p>
        <ul>
          {SECTIONS.map(({ id, title, icon }) => (
            <li key={id}>
              <a href={`#${id}`}>
                <FontAwesomeIcon icon={icon} />
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="policy-page__content">
        <Section index={0}>
          <ol className="policy-steps">
            {MILESTONES.map(({ icon, when, title, text }) => (
              <li key={title} className="policy-step">
                <span className="policy-step__icon" aria-hidden="true">
                  <FontAwesomeIcon icon={icon} />
                </span>
                <div>
                  <p className="policy-step__when">{when}</p>
                  <p className="policy-step__title">{title}</p>
                  <p className="policy-step__text">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="policy-note">
            Thanh toán bằng tiền mặt tại văn phòng, chuyển khoản ngân hàng hoặc trực tuyến qua VNPay (mã QR chuyển khoản và
            nút thanh toán VNPay hiện trong chi tiết đơn khi đơn được xác nhận). Mỗi khoản tiền công ty nhận được đều ghi vào đơn, bạn xem lại trong mục{' '}
            <Link to={MY_BOOKINGS_PATH}>Đơn của tôi</Link>.
          </p>
          <p className="policy-note">
            Trước hạn cọc và hạn thanh toán đủ {reminderEmailDaysBefore} ngày, hệ thống gửi email nhắc tới địa chỉ email tài
            khoản đặt tour. Đơn bị hủy (hệ thống tự hủy vì quá hạn, hoặc nhân viên hủy theo yêu cầu của bạn) cũng được báo qua email; khoản
            đã trả (nếu có) được hoàn theo chính sách hủy bên dưới.
          </p>
        </Section>

        <Section index={1}>
          <div className="policy-cases">
            <div className="policy-case">
              <p className="policy-case__label">Đơn chờ xác nhận</p>
              <p className="policy-case__value">Miễn phí</p>
              <p className="policy-case__text">Bạn tự hủy trong mục Đơn của tôi, chỗ được trả lại ngay.</p>
            </div>
            <div className="policy-case">
              <p className="policy-case__label">Đơn đã xác nhận</p>
              <p className="policy-case__value">Tính phí theo ngày</p>
              <p className="policy-case__text">Gọi tổng đài hoặc nhắn Zalo kèm mã đơn, nhân viên hủy giúp bạn.</p>
            </div>
          </div>

          <p className="policy-subtitle">Phí hủy đơn đã xác nhận, tính theo số ngày còn lại trước ngày khởi hành</p>
          <ol className="fee-scale">
            {cancellationFees.map((level, index) => (
              <li key={level.label} className={`fee-scale__item fee-scale__item--${index + 1}`}>
                <span className="fee-scale__percent">{level.percent}%</span>
                <span className="fee-scale__range">{describeRange(level, index)}</span>
              </li>
            ))}
          </ol>
          <p className="policy-note">
            Phí tính trên tổng tiền của đơn, không phụ thuộc bạn đã cọc hay đã trả đủ. Phí lớn hơn số tiền đã trả thì bạn chỉ
            mất phần đã trả, công ty không thu thêm.
          </p>
        </Section>

        <Section index={2}>
          <p className="policy-formula">
            Tiền hoàn <span>=</span> Tiền đã thanh toán <span>−</span> Phí hủy
          </p>
          <div className="policy-example">
            <p className="policy-example__title">
              Ví dụ: đơn {formatPrice(EXAMPLE_TOTAL)}, hủy trước ngày khởi hành {EXAMPLE_DAYS} ngày, phí {exampleLevel.percent}%
              = {formatPrice(exampleFee)}
            </p>
            <dl className="policy-example__rows">
              <div>
                <dt>Đã cọc {formatPrice(exampleDeposit)}</dt>
                <dd>Hoàn {formatPrice(Math.max(0, exampleDeposit - exampleFee))}</dd>
              </div>
              <div>
                <dt>Đã thanh toán đủ</dt>
                <dd>Hoàn {formatPrice(EXAMPLE_TOTAL - exampleFee)}</dd>
              </div>
            </dl>
          </div>
          <ul className="policy-list">
            <li>
              Tiền hoàn được chuyển khoản trong <strong>{refundWorkingDays} ngày làm việc</strong> kể từ khi đơn được hủy.
            </li>
            <li>Nhân viên gọi xác nhận số tài khoản nhận tiền trước khi chuyển.</li>
          </ul>
        </Section>

        <section className="policy-contact">
          <div>
            <p className="policy-contact__title">Cần hỏi thêm về chính sách?</p>
            <p className="policy-contact__text">Tổng đài trả lời {siteInfo.workingHours}</p>
          </div>
          <div className="policy-contact__actions">
            <a href={siteInfo.hotlineHref} className="btn btn--primary">
              <FontAwesomeIcon icon={faPhone} />
              {siteInfo.hotline}
            </a>
            <a href={siteInfo.zalo} target="_blank" rel="noreferrer" className="btn btn--outline">
              <FontAwesomeIcon icon={faCommentDots} />
              Zalo
            </a>
          </div>
        </section>
      </div>
    </div>
    <BackToTopButton />
  </div>
);

export default PolicyPage;
