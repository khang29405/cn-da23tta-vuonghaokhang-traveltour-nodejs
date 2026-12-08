import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faChevronRight,
  faCircleExclamation,
  faClock,
  faCommentDots,
  faEnvelope,
  faHeadset,
  faLocationDot,
  faPaperPlane,
  faPhone,
  faSuitcaseRolling,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import FormField from '../../components/FormField/FormField.jsx';
import { createContactRequest } from '../../api/contactRequestApi.js';
import { getTour } from '../../api/publicTourApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { useAuth } from '../../context/authContext.js';
import { ROLES } from '../../config/roles.js';
import { MAX_CONTACT_MESSAGE } from '../../config/contactRequest.js';
import siteInfo from '../../config/siteInfo.js';
import { formatDateTime } from '../../utils/format.js';
import { EMAIL_PATTERN, PHONE_PATTERN } from '../../utils/validation.js';
import './ContactPage.css';

const parseTourId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Cùng quy tắc với backend (contactRequest.service.js); backend vẫn kiểm tra lại
const validate = (form) => {
  const errors = {};
  const hoTen = form.ho_ten.trim();
  const soDienThoai = form.so_dien_thoai.trim();
  const email = form.email.trim();
  const noiDung = form.noi_dung.trim();
  if (!hoTen) errors.ho_ten = 'Vui lòng nhập họ tên';
  else if (hoTen.length > 100) errors.ho_ten = 'Họ tên tối đa 100 ký tự';
  if (!soDienThoai) errors.so_dien_thoai = 'Vui lòng nhập số điện thoại';
  else if (!PHONE_PATTERN.test(soDienThoai)) errors.so_dien_thoai = 'Số điện thoại gồm 10 chữ số và bắt đầu bằng 0';
  if (email && (email.length > 100 || !EMAIL_PATTERN.test(email))) errors.email = 'Email không hợp lệ';
  if (!noiDung) errors.noi_dung = 'Vui lòng nhập nội dung cần tư vấn';
  else if (noiDung.length > MAX_CONTACT_MESSAGE) errors.noi_dung = `Nội dung tối đa ${MAX_CONTACT_MESSAGE} ký tự`;
  return errors;
};

// Khách đang đăng nhập thì điền sẵn thông tin tài khoản; tài khoản nhân viên, quản trị thì để trống
const toInitialForm = (user) => {
  const customer = user?.vai_tro === ROLES.CUSTOMER ? user : null;
  return {
    ho_ten: customer?.ho_ten ?? '',
    so_dien_thoai: customer?.so_dien_thoai ?? '',
    email: customer?.email ?? '',
    noi_dung: '',
  };
};

const ContactAside = () => (
  <aside className="contact-aside" aria-labelledby="contact-aside-title">
    <h2 id="contact-aside-title" className="contact-aside__title">
      Liên hệ trực tiếp
    </h2>
    <a href={siteInfo.hotlineHref} className="contact-aside__hotline">
      <FontAwesomeIcon icon={faPhone} />
      <span>
        <span className="contact-aside__label">Hotline đặt tour</span>
        <strong>{siteInfo.hotline}</strong>
      </span>
    </a>
    <a href={siteInfo.zalo} target="_blank" rel="noreferrer" className="btn btn--outline contact-aside__zalo">
      <FontAwesomeIcon icon={faCommentDots} />
      Nhắn Zalo
    </a>
    <ul className="contact-aside__list">
      <li>
        <FontAwesomeIcon icon={faClock} />
        <span>
          <span className="contact-aside__label">Giờ làm việc</span>
          {siteInfo.workingHours}
        </span>
      </li>
      <li>
        <FontAwesomeIcon icon={faEnvelope} />
        <span>
          <span className="contact-aside__label">Email</span>
          <a href={`mailto:${siteInfo.email}`}>{siteInfo.email}</a>
        </span>
      </li>
      <li>
        <FontAwesomeIcon icon={faLocationDot} />
        <span>
          <span className="contact-aside__label">Văn phòng</span>
          {siteInfo.address}
        </span>
      </li>
    </ul>
  </aside>
);

const ContactPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tourId = parseTourId(searchParams.get('tour'));
  const [tourInfo, setTourInfo] = useState(null);
  const [form, setForm] = useState(() => toInitialForm(user));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(null);

  // Chỉ để hiện tên tour; tour ẩn hoặc không có thì bỏ qua, khách vẫn gửi câu hỏi chung được
  useEffect(() => {
    if (!tourId) return undefined;
    let ignore = false;
    getTour(tourId)
      .then((tour) => !ignore && setTourInfo({ id: tour.ma_tour, name: tour.ten_tour }))
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [tourId]);

  const tour = tourInfo && tourInfo.id === tourId ? tourInfo : null;

  const removeTour = () =>
    setSearchParams(
      (current) => {
        current.delete('tour');
        return current;
      },
      { replace: true },
    );

  const handleChange = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) {
      event.currentTarget.querySelector(`[name="${Object.keys(nextErrors)[0]}"]`)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createContactRequest({
        ho_ten: form.ho_ten.trim(),
        so_dien_thoai: form.so_dien_thoai.trim(),
        email: form.email.trim(),
        noi_dung: form.noi_dung.trim(),
        ma_tour: tour?.id ?? null,
      });
      setSent(result);
      window.scrollTo({ top: 0 });
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Gửi tiếp câu khác thì giữ họ tên, số điện thoại, email vừa nhập
  const sendAnother = () => {
    setForm((current) => ({ ...current, noi_dung: '' }));
    setSent(null);
  };

  const fieldProps = (name) => ({
    id: `contact-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    className: `input${errors[name] ? ' input--error' : ''}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `contact-${name}-message`,
  });

  const renderForm = () => (
    <form className="card contact-form" onSubmit={handleSubmit} noValidate aria-labelledby="contact-form-title">
      <h2 id="contact-form-title" className="contact-form__title">
        Gửi yêu cầu tư vấn
      </h2>
      <p className="contact-form__intro">
        Để lại số điện thoại, nhân viên sẽ gọi lại trong giờ làm việc để tư vấn lịch trình, giá và chỗ còn trống.
      </p>

      {tour && (
        <div className="contact-form__tour">
          <FontAwesomeIcon icon={faSuitcaseRolling} className="contact-form__tour-icon" />
          <span className="contact-form__tour-text">
            <span className="contact-form__tour-label">Tour quan tâm</span>
            <Link to={`/tour/${tour.id}`} className="contact-form__tour-name">
              {tour.name}
            </Link>
          </span>
          <button type="button" className="contact-form__tour-remove" onClick={removeTour} aria-label="Bỏ tour quan tâm">
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>
      )}

      {serverError && (
        <p className="alert alert--error contact-form__alert" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {serverError}
        </p>
      )}

      <div className="contact-form__row">
        <FormField id="contact-ho_ten" label="Họ và tên" error={errors.ho_ten}>
          <input {...fieldProps('ho_ten')} autoComplete="name" maxLength={100} />
        </FormField>
        <FormField id="contact-so_dien_thoai" label="Số điện thoại" error={errors.so_dien_thoai}>
          <input {...fieldProps('so_dien_thoai')} type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} />
        </FormField>
      </div>
      <FormField id="contact-email" label="Email (không bắt buộc)" error={errors.email}>
        <input {...fieldProps('email')} type="email" autoComplete="email" maxLength={100} />
      </FormField>
      <FormField
        id="contact-noi_dung"
        label="Nội dung cần tư vấn"
        error={errors.noi_dung}
        hint={`${form.noi_dung.length}/${MAX_CONTACT_MESSAGE} ký tự`}
      >
        <textarea {...fieldProps('noi_dung')} rows={5} className={`${fieldProps('noi_dung').className} contact-form__message`} />
      </FormField>

      <button type="submit" className="btn btn--primary contact-form__submit" disabled={isSubmitting}>
        <FontAwesomeIcon icon={faPaperPlane} />
        {isSubmitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
      </button>
    </form>
  );

  const renderSent = () => (
    <section className="card contact-sent" aria-labelledby="contact-sent-title">
      <header className="contact-sent__head">
        <span className="contact-sent__icon" aria-hidden="true">
          <FontAwesomeIcon icon={faCheck} />
        </span>
        <div>
          <h2 id="contact-sent-title" className="contact-sent__title">
            Gửi yêu cầu tư vấn thành công
          </h2>
          <p className="contact-sent__lead">
            Cảm ơn {sent.ho_ten}. {siteInfo.name} đã tiếp nhận yêu cầu và sẽ liên hệ với bạn trong thời gian sớm nhất.
          </p>
        </div>
      </header>

      <dl className="contact-sent__facts">
        <div className="contact-sent__fact">
          <dt>Số điện thoại liên hệ</dt>
          <dd>{sent.so_dien_thoai}</dd>
        </div>
        <div className="contact-sent__fact">
          <dt>Thời gian gửi</dt>
          <dd>{formatDateTime(sent.ngay_gui)}</dd>
        </div>
        {sent.email && (
          <div className="contact-sent__fact">
            <dt>Email</dt>
            <dd>{sent.email}</dd>
          </div>
        )}
        {sent.ten_tour && (
          <div className="contact-sent__fact contact-sent__fact--wide">
            <dt>Tour quan tâm</dt>
            <dd>
              <Link to={`/tour/${sent.ma_tour}`}>{sent.ten_tour}</Link>
            </dd>
          </div>
        )}
        <div className="contact-sent__fact contact-sent__fact--wide">
          <dt>Nội dung</dt>
          <dd className="contact-sent__message">{sent.noi_dung}</dd>
        </div>
      </dl>

      <div className="contact-sent__next">
        <h3 className="contact-sent__next-title">Bước tiếp theo</h3>
        <ul className="contact-sent__steps">
          <li>
            <FontAwesomeIcon icon={faHeadset} />
            <span>
              Nhân viên tư vấn sẽ gọi lại số <strong>{sent.so_dien_thoai}</strong> trong giờ làm việc (
              {siteInfo.workingHours}) để trao đổi lịch trình, giá và chỗ còn trống.
            </span>
          </li>
          <li>
            <FontAwesomeIcon icon={faPhone} />
            <span>
              Cần hỗ trợ gấp, vui lòng gọi hotline{' '}
              <a href={siteInfo.hotlineHref} className="contact-sent__hotline">
                {siteInfo.hotline}
              </a>
              .
            </span>
          </li>
        </ul>
      </div>

      <footer className="contact-sent__actions">
        <button type="button" className="btn btn--outline" onClick={sendAnother}>
          Gửi yêu cầu khác
        </button>
        <Link to="/tour" className="btn btn--primary">
          Xem các tour
        </Link>
      </footer>
    </section>
  );

  return (
    <div className="container contact-page">
      <nav className="breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <FontAwesomeIcon icon={faChevronRight} />
        <span aria-current="page">Liên hệ</span>
      </nav>

      <h1 className="contact-page__title">Liên hệ tư vấn</h1>

      <div className="contact-page__layout">
        <div className="contact-page__main" aria-live="polite">
          {sent ? renderSent() : renderForm()}
        </div>
        <ContactAside />
      </div>
    </div>
  );
};

export default ContactPage;
