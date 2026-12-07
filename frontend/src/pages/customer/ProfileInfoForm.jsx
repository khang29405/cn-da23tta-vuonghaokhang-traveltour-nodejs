import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleExclamation, faFloppyDisk, faUserPen } from '@fortawesome/free-solid-svg-icons';
import FormField from '../../components/FormField/FormField.jsx';
import { updateProfile } from '../../api/profileApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { useAuth } from '../../context/authContext.js';
import { PHONE_PATTERN } from '../../utils/validation.js';
import { ROLES } from '../../config/roles.js';

const toForm = (profile) => ({
  ho_ten: profile.ho_ten ?? '',
  so_dien_thoai: profile.so_dien_thoai ?? '',
  dia_chi: profile.dia_chi ?? '',
});

const validate = (form) => {
  const errors = {};
  const hoTen = form.ho_ten.trim();
  const soDienThoai = form.so_dien_thoai.trim();
  if (!hoTen) errors.ho_ten = 'Vui lòng nhập họ tên';
  else if (hoTen.length > 100) errors.ho_ten = 'Họ tên tối đa 100 ký tự';
  if (soDienThoai && !PHONE_PATTERN.test(soDienThoai)) {
    errors.so_dien_thoai = 'Số điện thoại gồm 10 chữ số và bắt đầu bằng 0';
  }
  if (form.dia_chi.trim().length > 255) errors.dia_chi = 'Địa chỉ tối đa 255 ký tự';
  return errors;
};

const ProfileInfoForm = ({ profile, onSaved }) => {
  const { updateUser } = useAuth();
  const [form, setForm] = useState(() => toForm(profile));
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const saved = toForm(profile);
  const isChanged = Object.keys(saved).some((key) => form[key].trim() !== saved[key]);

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
      const updated = await updateProfile({
        ho_ten: form.ho_ten.trim(),
        so_dien_thoai: form.so_dien_thoai.trim(),
        dia_chi: form.dia_chi.trim(),
      });
      updateUser(updated);
      onSaved(updated);
      setForm(toForm(updated));
      setNotice({
        type: 'success',
        text:
          updated.vai_tro === ROLES.CUSTOMER
            ? 'Đã lưu thông tin. Lần đặt tour sau sẽ điền sẵn họ tên và số điện thoại mới.'
            : 'Đã lưu thông tin.',
      });
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setIsSaving(false);
    }
  };

  const fieldProps = (name) => ({
    id: `profile-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    className: `input${errors[name] ? ' input--error' : ''}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `profile-${name}-message`,
  });

  return (
    <section className="card profile-section" aria-labelledby="profile-info-title">
      <h2 id="profile-info-title" className="profile-section__title">
        <FontAwesomeIcon icon={faUserPen} className="profile-title-icon" />
        Thông tin cá nhân
      </h2>
      {notice && (
        <p className={`alert alert--${notice.type} profile-section__alert`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faCircleCheck} />
          {notice.text}
        </p>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <FormField id="profile-email" label="Email đăng nhập" hint="Email dùng để đăng nhập nên không đổi được.">
          <input
            id="profile-email"
            className="input"
            value={profile.email}
            readOnly
            aria-describedby="profile-email-message"
          />
        </FormField>
        <FormField id="profile-ho_ten" label="Họ và tên" error={errors.ho_ten}>
          <input {...fieldProps('ho_ten')} autoComplete="name" />
        </FormField>
        <div className="profile-section__row">
          <FormField id="profile-so_dien_thoai" label="Số điện thoại (không bắt buộc)" error={errors.so_dien_thoai}>
            <input {...fieldProps('so_dien_thoai')} type="tel" inputMode="numeric" autoComplete="tel" />
          </FormField>
          <FormField id="profile-dia_chi" label="Địa chỉ (không bắt buộc)" error={errors.dia_chi}>
            <input {...fieldProps('dia_chi')} autoComplete="street-address" />
          </FormField>
        </div>
        <div className="profile-section__actions">
          <button type="submit" className="btn btn--primary" disabled={isSaving || !isChanged}>
            <FontAwesomeIcon icon={faFloppyDisk} />
            {isSaving ? 'Đang lưu...' : 'Lưu thông tin'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default ProfileInfoForm;
