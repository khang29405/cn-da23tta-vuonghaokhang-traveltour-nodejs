import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import FormField from '../../components/FormField/FormField.jsx';
import { PAYMENT_METHODS } from '../../config/booking.js';
import { formatNumber, formatPrice } from '../../utils/format.js';

// Ô số tiền chỉ giữ chữ số, hiện có dấu chấm ngăn cách hàng nghìn cho dễ đọc số lớn
const toDigits = (value) => value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12);

// quickAmounts: các nút điền nhanh (cọc tối thiểu, số còn lại); backend vẫn kiểm tra không vượt số còn phải thu
const PaymentForm = ({ defaultMethod, remaining, quickAmounts, isSubmitting, onSubmit }) => {
  const [method, setMethod] = useState(defaultMethod);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const value = Number(amount);
    if (!value) {
      setError('Vui lòng nhập số tiền');
      return;
    }
    if (value > remaining) {
      setError(`Số tiền vượt quá số còn phải thu (${formatPrice(remaining)})`);
      return;
    }
    setError('');
    const saved = await onSubmit({ phuong_thuc: method, so_tien: value });
    if (saved) setAmount('');
  };

  return (
    <form className="payment-form" onSubmit={handleSubmit} noValidate>
      <p className="payment-form__title">Ghi nhận khoản tiền vừa thu</p>
      <FormField id="payment-method" label="Phương thức">
        <select id="payment-method" className="input" value={method} onChange={(event) => setMethod(event.target.value)}>
          {PAYMENT_METHODS.map(({ value }) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id="payment-amount" label="Số tiền (đ)" error={error}>
        <input
          id="payment-amount"
          className={`input${error ? ' input--error' : ''}`}
          inputMode="numeric"
          autoComplete="off"
          value={amount ? formatNumber(Number(amount)) : ''}
          onChange={(event) => {
            setAmount(toDigits(event.target.value));
            setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby="payment-amount-message"
        />
      </FormField>
      {quickAmounts.length > 0 && (
        <div className="payment-form__quick">
          {quickAmounts.map(({ label, value }) => (
            <button
              key={label}
              type="button"
              className="payment-form__chip"
              onClick={() => {
                setAmount(String(value));
                setError('');
              }}
            >
              {label}: {formatPrice(value)}
            </button>
          ))}
        </div>
      )}
      <button type="submit" className="btn btn--primary payment-form__submit" disabled={isSubmitting}>
        <FontAwesomeIcon icon={faPlus} />
        {isSubmitting ? 'Đang ghi nhận...' : 'Ghi nhận thanh toán'}
      </button>
    </form>
  );
};

export default PaymentForm;
