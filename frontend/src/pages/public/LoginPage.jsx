import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleExclamation, faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import AuthShell from '../../components/AuthShell/AuthShell.jsx';
import FormField from '../../components/FormField/FormField.jsx';
import ShowPasswordCheckbox from '../../components/ShowPasswordCheckbox/ShowPasswordCheckbox.jsx';
import { useAuth } from '../../context/authContext.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { EMAIL_PATTERN } from '../../utils/validation.js';

const validate = ({ email, mat_khau: matKhau }) => {
  const errors = {};
  if (!email.trim()) errors.email = 'Vui lòng nhập email';
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Email không đúng định dạng';
  if (!matKhau) errors.mat_khau = 'Vui lòng nhập mật khẩu';
  return errors;
};

// Đăng nhập xong, GuestRoute tự chuyển sang trang phù hợp với vai trò
const LoginPage = () => {
  const { login } = useAuth();
  const { state } = useLocation();
  const registeredEmail = state?.registeredEmail;
  const from = state?.from;
  const isBooking = from?.pathname.endsWith('/dat-tour');
  const isFavorite = state?.intent === 'favorite';
  const isPasswordReset = Boolean(state?.passwordReset);

  // Email có sẵn khi vừa đăng ký, hoặc khi tab "Quên mật khẩu" tự chuyển sang đây sau khi đặt lại xong
  const prefilledEmail = registeredEmail ?? state?.email;

  const [form, setForm] = useState({ email: prefilledEmail ?? '', mat_khau: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await login({ email: form.email.trim(), mat_khau: form.mat_khau });
    } catch (error) {
      setServerError(getErrorMessage(error));
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      heading="Chuyến đi tiếp theo đang chờ bạn"
      subheading="Chào mừng bạn trở lại, hành lý đã sẵn sàng chưa?"
      title="Đăng nhập"
    >
      {registeredEmail && !serverError && (
        <p className="alert alert--success auth-form__alert" role="status">
          <FontAwesomeIcon icon={faCircleCheck} />
          Đăng ký thành công. Mời bạn nhập mật khẩu để đăng nhập.
        </p>
      )}
      {isPasswordReset && !serverError && (
        <p className="alert alert--success auth-form__alert" role="status">
          <FontAwesomeIcon icon={faCircleCheck} />
          Đặt lại mật khẩu thành công. Mời bạn đăng nhập bằng mật khẩu mới.
        </p>
      )}
      {isBooking && !registeredEmail && !serverError && (
        <p className="alert alert--info auth-form__alert" role="status">
          <FontAwesomeIcon icon={faCircleInfo} />
          Đăng nhập để tiếp tục đặt tour. Chưa có tài khoản thì đăng ký nhanh ở cuối trang.
        </p>
      )}
      {isFavorite && !registeredEmail && !serverError && (
        <p className="alert alert--info auth-form__alert" role="status">
          <FontAwesomeIcon icon={faCircleInfo} />
          Đăng nhập để lưu tour vào danh sách yêu thích. Đăng nhập xong, tour bạn vừa chọn sẽ được lưu ngay.
        </p>
      )}
      {serverError && (
        <p className="alert alert--error auth-form__alert" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {serverError}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField id="login-email" label="Email" error={errors.email}>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            className={`input${errors.email ? ' input--error' : ''}`}
            value={form.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email)}
            aria-describedby="login-email-message"
          />
        </FormField>

        <FormField id="login-password" label="Mật khẩu" error={errors.mat_khau}>
          <input
            id="login-password"
            name="mat_khau"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            className={`input${errors.mat_khau ? ' input--error' : ''}`}
            value={form.mat_khau}
            onChange={handleChange}
            aria-invalid={Boolean(errors.mat_khau)}
            aria-describedby="login-password-message"
            autoFocus={Boolean(prefilledEmail)}
          />
        </FormField>
        <div className="auth-form__options">
          <ShowPasswordCheckbox checked={showPassword} onChange={setShowPassword} controls="login-password" />
          {/* Mang theo email đã gõ để trang quên mật khẩu khỏi bắt nhập lại */}
          <Link to="/quen-mat-khau" state={{ email: form.email.trim() }} className="auth-form__forgot">
            Quên mật khẩu?
          </Link>
        </div>

        <button type="submit" className="btn btn--primary auth-form__submit" disabled={isSubmitting}>
          {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>

      <p className="auth-form__switch">
        Chưa có tài khoản?{' '}
        <Link to="/dang-ky" state={from ? { from } : undefined}>
          Đăng ký ngay
        </Link>
      </p>
    </AuthShell>
  );
};

export default LoginPage;
