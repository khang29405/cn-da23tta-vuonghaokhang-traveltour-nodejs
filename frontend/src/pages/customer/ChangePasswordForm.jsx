import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleExclamation, faKey, faLock } from '@fortawesome/free-solid-svg-icons';
import FormField from '../../components/FormField/FormField.jsx';
import ShowPasswordCheckbox from '../../components/ShowPasswordCheckbox/ShowPasswordCheckbox.jsx';
import { changePassword } from '../../api/profileApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { PASSWORD_HINT, getPasswordError } from '../../utils/validation.js';

const initialForm = { mat_khau_cu: '', mat_khau_moi: '', xac_nhan_mat_khau: '' };
const PASSWORD_IDS = 'password-current password-new password-confirm';

const validate = (form) => {
  const errors = {};
  if (!form.mat_khau_cu) errors.mat_khau_cu = 'Vui lòng nhập mật khẩu hiện tại';
  const newError = getPasswordError(form.mat_khau_moi, 'Mật khẩu mới');
  if (newError) errors.mat_khau_moi = newError;
  else if (form.mat_khau_moi === form.mat_khau_cu) errors.mat_khau_moi = 'Mật khẩu mới phải khác mật khẩu hiện tại';
  if (!form.xac_nhan_mat_khau) errors.xac_nhan_mat_khau = 'Vui lòng nhập lại mật khẩu mới';
  else if (form.xac_nhan_mat_khau !== form.mat_khau_moi) errors.xac_nhan_mat_khau = 'Mật khẩu nhập lại không khớp';
  return errors;
};

const ChangePasswordForm = () => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setNotice(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setNotice(null);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    try {
      await changePassword({ mat_khau_cu: form.mat_khau_cu, mat_khau_moi: form.mat_khau_moi });
      setForm(initialForm);
      setShowPassword(false);
      setNotice({ type: 'success', text: 'Đã đổi mật khẩu. Lần đăng nhập sau hãy dùng mật khẩu mới.' });
    } catch (error) {
      // Sai mật khẩu hiện tại thì báo ngay dưới ô đó; lỗi khác hiện ở đầu khung
      const message = getErrorMessage(error);
      if (message === 'Mật khẩu hiện tại không đúng') setErrors({ mat_khau_cu: message });
      else setNotice({ type: 'error', text: message });
    } finally {
      setIsSaving(false);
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
    <section className="card profile-section" aria-labelledby="profile-password-title">
      <h2 id="profile-password-title" className="profile-section__title">
        <FontAwesomeIcon icon={faLock} className="profile-title-icon" />
        Đổi mật khẩu
      </h2>
      {notice && (
        <p className={`alert alert--${notice.type} profile-section__alert`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faCircleCheck} />
          {notice.text}
        </p>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <FormField id="password-current" label="Mật khẩu hiện tại" error={errors.mat_khau_cu}>
          <input {...fieldProps('mat_khau_cu', 'password-current')} autoComplete="current-password" />
        </FormField>
        <div className="profile-section__row">
          <FormField id="password-new" label="Mật khẩu mới" error={errors.mat_khau_moi}>
            <input
              {...fieldProps('mat_khau_moi', 'password-new')}
              autoComplete="new-password"
              aria-describedby="password-new-message password-new-hint"
            />
          </FormField>
          <FormField id="password-confirm" label="Nhập lại mật khẩu mới" error={errors.xac_nhan_mat_khau}>
            <input {...fieldProps('xac_nhan_mat_khau', 'password-confirm')} autoComplete="new-password" />
          </FormField>
        </div>
        {/* Gợi ý dưới cả hàng như trang đăng ký, để hai ô mật khẩu luôn thẳng hàng */}
        {!errors.mat_khau_moi && (
          <p id="password-new-hint" className="form-field__hint">
            Mật khẩu mới: {PASSWORD_HINT.toLowerCase()}
          </p>
        )}
        <ShowPasswordCheckbox checked={showPassword} onChange={setShowPassword} controls={PASSWORD_IDS} />
        <div className="profile-section__actions">
          <button type="submit" className="btn btn--primary" disabled={isSaving}>
            <FontAwesomeIcon icon={faKey} />
            {isSaving ? 'Đang đổi...' : 'Đổi mật khẩu'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default ChangePasswordForm;
