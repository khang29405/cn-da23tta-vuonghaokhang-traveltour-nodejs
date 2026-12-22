import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleExclamation, faKey, faLinkSlash } from '@fortawesome/free-solid-svg-icons';
import AuthShell from '../../components/AuthShell/AuthShell.jsx';
import FormField from '../../components/FormField/FormField.jsx';
import ShowPasswordCheckbox from '../../components/ShowPasswordCheckbox/ShowPasswordCheckbox.jsx';
import * as authApi from '../../api/authApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { PASSWORD_HINT, getPasswordError } from '../../utils/validation.js';
import { notifyPasswordReset } from '../../utils/passwordResetEvents.js';
import siteInfo from '../../config/siteInfo.js';

const initialForm = { mat_khau: '', xac_nhan_mat_khau: '' };
// Mã server sinh luôn là 64 ký tự hex; link bị cắt mất một đoạn khi sao chép thì báo ngay, khỏi gọi API
const TOKEN_PATTERN = /^[0-9a-f]{64}$/;
const BROKEN_LINK_MESSAGE = 'Link đặt lại mật khẩu không đầy đủ hoặc không đúng, vui lòng mở lại link trong email';

const validate = (form) => {
  const errors = {};
  const passwordError = getPasswordError(form.mat_khau, 'Mật khẩu mới');
  if (passwordError) errors.mat_khau = passwordError;
  if (!form.xac_nhan_mat_khau) errors.xac_nhan_mat_khau = 'Vui lòng nhập lại mật khẩu mới';
  else if (form.xac_nhan_mat_khau !== form.mat_khau) errors.xac_nhan_mat_khau = 'Mật khẩu nhập lại không khớp';
  return errors;
};

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [linkError, setLinkError] = useState('');
  const [serverError, setServerError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const linkMessage = TOKEN_PATTERN.test(token) ? linkError : BROKEN_LINK_MESSAGE;

  const handleChange = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setServerError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await authApi.resetPassword({ token, mat_khau: form.mat_khau });
      // Chỉ báo ngay tại đây; tab "Quên mật khẩu" (nếu còn mở) tự chuyển sang trang đăng nhập
      notifyPasswordReset();
      setIsDone(true);
    } catch (error) {
      const status = error.response?.status;
      // Mật khẩu đã kiểm tra giống backend ở trên, nên 400 ở đây là do link: sai, đã dùng hoặc hết hạn
      if (status === 400) setLinkError(getErrorMessage(error));
      else setServerError({ text: getErrorMessage(error), showHotline: status === 403 });
      setIsSubmitting(false);
    }
  };

  const fieldProps = (name, id) => ({
    id,
    name,
    type: showPassword ? 'text' : 'password',
    value: form[name],
    onChange: handleChange,
    className: `input${errors[name] ? ' input--error' : ''}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `${id}-message`,
  });

  return (
    <AuthShell
      heading="Sắp xong rồi, chỉ còn mật khẩu mới"
      subheading="Đặt mật khẩu mới xong là đăng nhập và đặt tour tiếp được ngay."
      title="Đặt mật khẩu mới"
    >
      {isDone ? (
        <div className="alert alert--success auth-form__panel" role="status">
          <FontAwesomeIcon icon={faCircleCheck} />
          <span>Đã đặt mật khẩu mới. Lần sau bạn đăng nhập bằng mật khẩu này.</span>
        </div>
      ) : linkMessage ? (
        <div className="auth-form__panel">
          <div className="alert alert--error auth-form__alert" role="alert">
            <FontAwesomeIcon icon={faLinkSlash} />
            <span>{linkMessage}</span>
          </div>
          <p className="auth-form__intro">
            Mỗi link chỉ dùng được một lần, và chỉ link trong thư gửi gần nhất còn hiệu lực. Gửi yêu cầu mới để
            nhận link khác.
          </p>
          <Link to="/quen-mat-khau" className="btn btn--primary auth-form__submit">
            Gửi yêu cầu mới
          </Link>
        </div>
      ) : (
        <>
          {serverError && (
            <div className="alert alert--error auth-form__alert" role="alert">
              <FontAwesomeIcon icon={faCircleExclamation} />
              <span>
                {serverError.text}
                {serverError.showHotline && (
                  <>
                    : <a href={siteInfo.hotlineHref}>{siteInfo.hotline}</a>
                  </>
                )}
              </span>
            </div>
          )}
          <p className="auth-form__intro">Lần đăng nhập sau, bạn dùng mật khẩu mới này thay cho mật khẩu cũ.</p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="auth-form__row">
              <FormField id="reset-password" label="Mật khẩu mới" error={errors.mat_khau}>
                <input
                  {...fieldProps('mat_khau', 'reset-password')}
                  autoComplete="new-password"
                  aria-describedby="reset-password-message reset-password-hint"
                  autoFocus
                />
              </FormField>
              <FormField id="reset-password-confirm" label="Nhập lại mật khẩu mới" error={errors.xac_nhan_mat_khau}>
                <input {...fieldProps('xac_nhan_mat_khau', 'reset-password-confirm')} autoComplete="new-password" />
              </FormField>
            </div>
            {/* Gợi ý dưới cả hàng như trang đăng ký, để hai ô mật khẩu luôn thẳng hàng */}
            {!errors.mat_khau && (
              <p id="reset-password-hint" className="form-field__hint">
                Mật khẩu mới: {PASSWORD_HINT.toLowerCase()}
              </p>
            )}
            <ShowPasswordCheckbox
              checked={showPassword}
              onChange={setShowPassword}
              controls="reset-password reset-password-confirm"
            />

            <button type="submit" className="btn btn--primary auth-form__submit" disabled={isSubmitting}>
              <FontAwesomeIcon icon={faKey} />
              {isSubmitting ? 'Đang lưu...' : 'Đặt mật khẩu mới'}
            </button>
          </form>
        </>
      )}

      {!isDone && (
        <p className="auth-form__switch">
          Nhớ ra mật khẩu rồi? <Link to="/dang-nhap">Đăng nhập</Link>
        </p>
      )}
    </AuthShell>
  );
};

export default ResetPasswordPage;
