import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import Modal from '../../../components/Modal/Modal.jsx';
import FormField from '../../../components/FormField/FormField.jsx';
import ShowPasswordCheckbox from '../../../components/ShowPasswordCheckbox/ShowPasswordCheckbox.jsx';
import { createStaff } from '../../../api/adminUserApi.js';
import { getErrorMessage } from '../../../api/axiosClient.js';
import { EMAIL_PATTERN, PHONE_PATTERN, PASSWORD_HINT, getPasswordError } from '../../../utils/validation.js';

const FORM_ID = 'staff-form';
const initialForm = { ho_ten: '', email: '', so_dien_thoai: '', mat_khau: '' };

// Cùng quy tắc với backend (giống form đăng ký) để báo lỗi ngay, không phải chờ server
const validate = (form) => {
  const errors = {};
  const hoTen = form.ho_ten.trim();
  const email = form.email.trim();
  const soDienThoai = form.so_dien_thoai.trim();
  if (!hoTen) errors.ho_ten = 'Vui lòng nhập họ tên';
  else if (hoTen.length > 100) errors.ho_ten = 'Họ tên tối đa 100 ký tự';
  if (!email) errors.email = 'Vui lòng nhập email';
  else if (!EMAIL_PATTERN.test(email) || email.length > 100) errors.email = 'Email không đúng định dạng';
  if (soDienThoai && !PHONE_PATTERN.test(soDienThoai)) {
    errors.so_dien_thoai = 'Số điện thoại gồm 10 chữ số và bắt đầu bằng 0';
  }
  const passwordError = getPasswordError(form.mat_khau, 'Mật khẩu ban đầu');
  if (passwordError) errors.mat_khau = passwordError;
  return errors;
};

// Component chỉ gắn khi hộp thoại mở (xem UserManager) nên mỗi lần mở form đều trống
const StaffFormModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    try {
      const staff = await createStaff({
        ho_ten: form.ho_ten.trim(),
        email: form.email.trim(),
        so_dien_thoai: form.so_dien_thoai.trim() || undefined,
        mat_khau: form.mat_khau,
      });
      onCreated(staff);
    } catch (error) {
      if (error.response?.status === 409) setErrors({ email: getErrorMessage(error) });
      else setFormError(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  const fieldProps = (name) => ({
    id: `staff-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    className: `input${errors[name] ? ' input--error' : ''}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `staff-${name}-message`,
  });

  return (
    <Modal
      open
      title="Thêm nhân viên"
      onClose={onClose}
      closeDisabled={isSaving}
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose} disabled={isSaving}>
            Hủy
          </button>
          <button type="submit" form={FORM_ID} className="btn btn--primary" disabled={isSaving}>
            {isSaving ? 'Đang thêm...' : 'Thêm nhân viên'}
          </button>
        </>
      }
    >
      {formError && (
        <p className="alert alert--error staff-form__alert" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {formError}
        </p>
      )}
      <form id={FORM_ID} className="staff-form" onSubmit={handleSubmit} noValidate>
        <FormField id="staff-ho_ten" label="Họ và tên" error={errors.ho_ten}>
          <input {...fieldProps('ho_ten')} autoComplete="off" data-autofocus />
        </FormField>
        <FormField id="staff-email" label="Email đăng nhập" error={errors.email}>
          <input {...fieldProps('email')} type="email" autoComplete="off" />
        </FormField>
        <FormField id="staff-so_dien_thoai" label="Số điện thoại (không bắt buộc)" error={errors.so_dien_thoai}>
          <input {...fieldProps('so_dien_thoai')} type="tel" inputMode="numeric" autoComplete="off" />
        </FormField>
        <FormField id="staff-mat_khau" label="Mật khẩu ban đầu" error={errors.mat_khau} hint={PASSWORD_HINT}>
          <input {...fieldProps('mat_khau')} type={showPassword ? 'text' : 'password'} autoComplete="new-password" />
        </FormField>
        <ShowPasswordCheckbox checked={showPassword} onChange={setShowPassword} controls="staff-mat_khau" />
        <p className="staff-form__note">
          Nhân viên đăng nhập bằng email và mật khẩu này để vào trang xử lý đơn. Tài khoản chỉ có quyền nhân viên.
        </p>
      </form>
    </Modal>
  );
};

export default StaffFormModal;
