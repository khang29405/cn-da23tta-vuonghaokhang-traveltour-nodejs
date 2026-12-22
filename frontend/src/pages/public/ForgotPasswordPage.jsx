import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleExclamation,
  faEnvelopeCircleCheck,
  faPaperPlane,
  faRotateRight,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import AuthShell from '../../components/AuthShell/AuthShell.jsx';
import FormField from '../../components/FormField/FormField.jsx';
import * as authApi from '../../api/authApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { EMAIL_PATTERN } from '../../utils/validation.js';
import { onPasswordReset } from '../../utils/passwordResetEvents.js';
import siteInfo from '../../config/siteInfo.js';

const validateEmail = (email) => {
  if (!email) return 'Vui lòng nhập email';
  if (!EMAIL_PATTERN.test(email) || email.length > 100) return 'Email không đúng định dạng';
  return '';
};

// Hai lỗi này có câu "liên hệ/gọi hotline" nên hiện kèm số hotline để bấm gọi được ngay
const HOTLINE_STATUSES = [403, 503];

const ForgotPasswordPage = () => {
  const { state } = useLocation();
  const [email, setEmail] = useState(state?.email ?? '');
  const [emailError, setEmailError] = useState('');
  const [isUnregistered, setIsUnregistered] = useState(false);
  const [notice, setNotice] = useState(null);
  const [sent, setSent] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const navigate = useNavigate();

  const sentEmail = sent?.email;
  useEffect(() => {
    if (!sentEmail) return undefined;
    return onPasswordReset(() =>
      navigate('/dang-nhap', { replace: true, state: { passwordReset: true, email: sentEmail } }),
    );
  }, [sentEmail, navigate]);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const sendRequest = async (targetEmail) => {
    setIsSending(true);
    setNotice(null);
    try {
      const result = await authApi.forgotPassword(targetEmail);
      setSent(result);
      // Đếm từ lúc nhận response, trễ hơn mốc server tính nên hết giờ là server cũng đã cho gửi lại
      setSecondsLeft(result.gui_lai_sau_giay);
    } catch (error) {
      const status = error.response?.status;
      const message = getErrorMessage(error);
      if (status === 404) {
        setSent(null);
        setEmailError(message);
        setIsUnregistered(true);
      } else {
        setNotice({
          type: status === 429 ? 'warning' : 'error',
          text: message,
          showHotline: HOTLINE_STATUSES.includes(status),
        });
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleChange = (event) => {
    setEmail(event.target.value);
    setEmailError('');
    setIsUnregistered(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    const error = validateEmail(trimmedEmail);
    setEmailError(error);
    setIsUnregistered(false);
    setNotice(null);
    if (!error) sendRequest(trimmedEmail);
  };

  const handleUseOtherEmail = () => {
    setSent(null);
    setNotice(null);
    setSecondsLeft(0);
  };

  const renderResendLabel = () => {
    if (isSending) return 'Đang gửi lại...';
    if (secondsLeft > 0) return `Gửi lại email sau ${secondsLeft} giây`;
    return 'Gửi lại email';
  };

  return (
    <AuthShell
      heading="Quên mật khẩu cũng không sao"
      subheading="Nhận link qua email, đặt mật khẩu mới rồi tiếp tục chuyến đi của bạn."
      title="Quên mật khẩu"
    >
      {notice && (
        <div
          className={`alert alert--${notice.type} auth-form__alert`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faTriangleExclamation} />
          <span>
            {notice.text}
            {notice.showHotline && (
              <>
                : <a href={siteInfo.hotlineHref}>{siteInfo.hotline}</a>
              </>
            )}
          </span>
        </div>
      )}

      {sent ? (
        <div className="auth-form__panel">
          <div className="alert alert--success auth-form__alert" role="status">
            <FontAwesomeIcon icon={faEnvelopeCircleCheck} />
            <span>
              Đã gửi link đặt lại mật khẩu tới <strong>{sent.email}</strong>. Link dùng được trong{' '}
              {sent.hieu_luc_phut} phút, nếu không thấy thư hãy xem cả mục Thư rác.
            </span>
          </div>
          <p className="auth-form__intro">
            Mở thư từ {siteInfo.name}, bấm nút "Đặt mật khẩu mới" rồi nhập mật khẩu bạn muốn dùng. Gửi lại
            thì link trong thư trước không dùng được nữa.
          </p>
          <button
            type="button"
            className="btn btn--outline auth-form__submit"
            onClick={() => sendRequest(sent.email)}
            disabled={isSending || secondsLeft > 0}
          >
            <FontAwesomeIcon icon={faRotateRight} />
            {renderResendLabel()}
          </button>
          <button type="button" className="auth-form__text-button" onClick={handleUseOtherEmail}>
            Dùng email khác
          </button>
        </div>
      ) : (
        <>
          <p className="auth-form__intro">
            Nhập email bạn dùng để đăng nhập, chúng tôi sẽ gửi tới email đó một link để đặt mật khẩu mới.
          </p>
          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="forgot-email"
              label="Email"
              error={
                isUnregistered ? (
                  <>
                    {emailError}. <Link to="/dang-ky">Đăng ký ngay</Link>
                  </>
                ) : (
                  emailError
                )
              }
            >
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                className={`input${emailError ? ' input--error' : ''}`}
                value={email}
                onChange={handleChange}
                aria-invalid={Boolean(emailError)}
                aria-describedby="forgot-email-message"
                autoFocus
              />
            </FormField>

            <button type="submit" className="btn btn--primary auth-form__submit" disabled={isSending}>
              <FontAwesomeIcon icon={faPaperPlane} />
              {isSending ? 'Đang gửi...' : 'Gửi link đặt lại mật khẩu'}
            </button>
          </form>
        </>
      )}

      <p className="auth-form__switch">
        Nhớ ra mật khẩu rồi? <Link to="/dang-nhap">Đăng nhập</Link>
      </p>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
