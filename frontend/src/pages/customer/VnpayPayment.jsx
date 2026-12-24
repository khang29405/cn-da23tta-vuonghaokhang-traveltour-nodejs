import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faCreditCard, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { createVnpayPayment } from '../../api/paymentApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { formatPrice } from '../../utils/format.js';
import './VnpayPayment.css';

// option là lựa chọn số tiền đang chọn ở khung thanh toán, option.key chính là loai gửi lên API (dat_coc, tra_du)
const VnpayPayment = ({ bookingId, option, onPaymentRejected }) => {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [error, setError] = useState('');

  // Khách bấm Quay lại từ trang VNPay thì trình duyệt có thể hiện lại trang cũ từ bộ nhớ đệm, nút vẫn đang khóa
  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) setIsRedirecting(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const handlePay = async () => {
    setError('');
    setIsRedirecting(true);
    try {
      const { url_thanh_toan: url } = await createVnpayPayment(bookingId, option.key);
      window.location.assign(url);
    } catch (err) {
      setIsRedirecting(false);
      // 400 thường là đơn vừa đổi (nhân viên hủy, vừa trả đủ bằng cách khác): trang tải lại đơn và báo ở đầu trang,
      // vì khung này có thể không còn hiện nữa
      if (err.response?.status === 400) onPaymentRejected(getErrorMessage(err));
      else setError(getErrorMessage(err));
    }
  };

  return (
    <div className="vnpay-pay">
      <p className="vnpay-pay__amount">
        <span>Số tiền thanh toán</span>
        <strong>{formatPrice(option.amount)}</strong>
      </p>
      <button type="button" className="btn btn--accent vnpay-pay__btn" onClick={handlePay} disabled={isRedirecting}>
        <FontAwesomeIcon icon={isRedirecting ? faSpinner : faCreditCard} spin={isRedirecting} />
        {isRedirecting ? 'Đang chuyển tới VNPay...' : `Thanh toán ${formatPrice(option.amount)} qua VNPay`}
      </button>
      <p className="vnpay-pay__note">
        Bạn sẽ được chuyển sang trang VNPay để nhập thông tin thẻ, link thanh toán có hiệu lực 15 phút.
      </p>
      {error && (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

export default VnpayPayment;
