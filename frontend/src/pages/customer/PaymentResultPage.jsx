import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faCircleExclamation,
  faCommentDots,
  faPhone,
  faReceipt,
  faRotateRight,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import { verifyVnpayReturn } from '../../api/paymentApi.js';
import { getMyBooking } from '../../api/bookingApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { useAuth } from '../../context/authContext.js';
import { ROLES } from '../../config/roles.js';
import { MY_BOOKINGS_PATH, PAYMENT_STATUS, myBookingPath } from '../../config/booking.js';
import siteInfo from '../../config/siteInfo.js';
import { formatBookingCode, formatDateTime, formatPrice } from '../../utils/format.js';
import './PaymentResultPage.css';

// Kiểm tra trước rồi mới đọc đơn, để đơn đọc về đã có phiếu thu vừa ghi. Đọc đơn chỉ để hiện thêm tên tour, số còn lại;
// lỗi thì bỏ qua vì kết quả giao dịch đã có. Không bao giờ ném lỗi, luôn trả về trạng thái để hiển thị
const loadResult = async (search, isCustomer) => {
  try {
    const { message, result } = await verifyVnpayReturn(search);
    const booking = isCustomer && result.ma_don ? await getMyBooking(result.ma_don).catch(() => null) : null;
    return { phase: 'done', message, result, booking };
  } catch (err) {
    if (!err.response) return { phase: 'network' };
    return { phase: 'error', status: err.response.status, message: getErrorMessage(err) };
  }
};

// Mã đơn và mã số đơn đọc từ chính query VNPay gửi về, dùng khi chưa đọc được đơn (khách chưa đăng nhập, lỗi)
const readQuery = (search) => {
  const params = new URLSearchParams(search);
  return {
    hasResult: params.has('vnp_TxnRef') && params.has('vnp_SecureHash'),
    bookingCode: params.get('vnp_OrderInfo')?.match(/DH\d{6}-\d{4,}/)?.[0] ?? null,
    bookingId: Number(/^(\d+)T\d+$/.exec(params.get('vnp_TxnRef') ?? '')?.[1]) || null,
  };
};

const ResultIcon = ({ tone }) => {
  const icons = { success: faCheck, failed: faXmark, warning: faTriangleExclamation };
  return (
    <span className={`payment-result__icon payment-result__icon--${tone}`} aria-hidden="true">
      <FontAwesomeIcon icon={icons[tone]} />
    </span>
  );
};

const Row = ({ label, children }) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);

const HelpContacts = () => (
  <div className="payment-result__help">
    <a href={siteInfo.hotlineHref} className="btn btn--outline">
      <FontAwesomeIcon icon={faPhone} />
      {siteInfo.hotline}
    </a>
    <a href={siteInfo.zalo} target="_blank" rel="noreferrer" className="btn btn--outline">
      <FontAwesomeIcon icon={faCommentDots} />
      Zalo
    </a>
  </div>
);

const ResultSkeleton = () => (
  <div className="container payment-result" aria-busy="true" aria-label="Đang kiểm tra kết quả thanh toán">
    <div className="skeleton payment-result__skeleton" />
  </div>
);

const PaymentResultPage = () => {
  const { search } = useLocation();
  const { user } = useAuth();
  const isCustomer = user?.vai_tro === ROLES.CUSTOMER;
  const query = readQuery(search);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ phase: 'loading' });
  const requestRef = useRef(null);

  useEffect(() => {
    if (!query.hasResult) return undefined;
    let ignore = false;
    // StrictMode chạy effect hai lần: dùng lại request đang chạy để kết quả không bị gửi lên server hai lần
    const key = `${search}|${attempt}|${isCustomer}`;
    if (requestRef.current?.key !== key) requestRef.current = { key, promise: loadResult(search, isCustomer) };
    requestRef.current.promise.then((next) => {
      if (!ignore) setState(next);
    });
    return () => {
      ignore = true;
    };
  }, [search, attempt, isCustomer, query.hasResult]);

  const handleRetry = () => {
    setState({ phase: 'loading' });
    setAttempt((value) => value + 1);
  };

  if (!query.hasResult) {
    return (
      <div className="container payment-result">
        <article className="payment-result__card">
          <ResultIcon tone="warning" />
          <h1 className="payment-result__title">Không có kết quả thanh toán</h1>
          <p className="payment-result__lead">
            Trang này hiện kết quả sau khi bạn thanh toán qua VNPay. Trạng thái thanh toán của từng đơn xem trong mục Đơn
            của tôi.
          </p>
          <div className="payment-result__actions">
            <Link to={MY_BOOKINGS_PATH} className="btn btn--primary">
              Đơn của tôi
            </Link>
          </div>
        </article>
      </div>
    );
  }

  if (state.phase === 'loading') return <ResultSkeleton />;

  if (state.phase === 'network') {
    return (
      <div className="container payment-result">
        <div className="alert alert--error alert--retry" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          <span>Không kết nối được máy chủ để kiểm tra kết quả thanh toán. Vui lòng thử lại sau ít phút.</span>
          <button type="button" className="btn btn--outline btn--sm" onClick={handleRetry}>
            <FontAwesomeIcon icon={faRotateRight} />
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (state.phase === 'error') {
    // 409: VNPay đã trừ tiền nhưng đơn bị hủy hoặc đã trả đủ trong lúc khách thanh toán, cần nhân viên hoàn tiền
    const isCharged = state.status === 409;
    return (
      <div className="container payment-result">
        <article className="payment-result__card">
          <ResultIcon tone="warning" />
          <h1 className="payment-result__title">
            {isCharged ? 'Đơn chưa được cập nhật khoản thanh toán' : 'Không xác nhận được kết quả thanh toán'}
          </h1>
          <p className="payment-result__lead">{state.message}.</p>
          {query.bookingCode && <p className="payment-result__code">Đơn {query.bookingCode}</p>}
          <HelpContacts />
          <div className="payment-result__actions">
            <Link to={MY_BOOKINGS_PATH} className="btn btn--outline">
              Đơn của tôi
            </Link>
            {query.bookingId && state.status !== 404 && (
              <Link to={myBookingPath(query.bookingId)} className="btn btn--primary">
                Xem chi tiết đơn
              </Link>
            )}
          </div>
        </article>
      </div>
    );
  }

  const { result, booking, message } = state;
  const bookingCode = booking ? formatBookingCode(booking.ma_don, booking.ngay_dat) : query.bookingCode;
  const detailLink = (
    <Link to={myBookingPath(result.ma_don)} className="btn btn--primary">
      <FontAwesomeIcon icon={faReceipt} />
      {result.thanh_cong ? 'Xem chi tiết đơn' : 'Quay lại đơn để thanh toán lại'}
    </Link>
  );

  if (!result.thanh_cong) {
    // Backend ghi "Thanh toán không thành công: <lý do>", tiêu đề đã nói ý đầu nên chỉ hiện lý do
    const detail = message.split(': ').slice(1).join(': ') || message;
    const reason = detail.charAt(0).toUpperCase() + detail.slice(1);
    return (
      <div className="container payment-result">
        <article className="payment-result__card">
          <ResultIcon tone="failed" />
          <h1 className="payment-result__title">Thanh toán không thành công</h1>
          <p className="payment-result__lead">{reason}. Đơn chưa được ghi nhận khoản tiền này.</p>
          <dl className="payment-result__rows">
            {bookingCode && <Row label="Mã đơn">{bookingCode}</Row>}
            <Row label="Số tiền">{formatPrice(result.so_tien)}</Row>
          </dl>
          <div className="payment-result__actions">
            <Link to={MY_BOOKINGS_PATH} className="btn btn--outline">
              Đơn của tôi
            </Link>
            {detailLink}
          </div>
        </article>
      </div>
    );
  }

  // Tải lại trang thì backend báo giao dịch đã ghi trước đó, vẫn là thanh toán thành công nên hiện như lần đầu
  const paymentStatus = booking?.trang_thai_thanh_toan ?? result.trang_thai_thanh_toan;
  const remaining = booking ? booking.tong_tien - booking.thanh_toan.reduce((sum, item) => sum + item.so_tien, 0) : null;

  return (
    <div className="container payment-result">
      <article className="payment-result__card">
        <ResultIcon tone="success" />
        <h1 className="payment-result__title">Thanh toán thành công</h1>
        <p className="payment-result__lead">
          Đã ghi nhận <strong>{formatPrice(result.so_tien)}</strong>
          {bookingCode && (
            <>
              {' '}
              vào đơn <strong>{bookingCode}</strong>
            </>
          )}
          .
        </p>
        <dl className="payment-result__rows">
          {booking && <Row label="Tour">{booking.ten_tour}</Row>}
          <Row label="Mã giao dịch VNPay">{result.ma_giao_dich}</Row>
          {result.ma_ngan_hang && <Row label="Ngân hàng">{result.ma_ngan_hang}</Row>}
          {result.thoi_gian_thanh_toan && <Row label="Thời gian">{formatDateTime(result.thoi_gian_thanh_toan)}</Row>}
          <Row label="Thanh toán của đơn">
            <StatusBadge statusMap={PAYMENT_STATUS} value={paymentStatus} />
          </Row>
          {remaining > 0 && (
            <Row label="Còn phải trả">
              <span className="payment-result__remaining">{formatPrice(remaining)}</span>
            </Row>
          )}
        </dl>
        <div className="payment-result__actions">
          <Link to={MY_BOOKINGS_PATH} className="btn btn--outline">
            Đơn của tôi
          </Link>
          {detailLink}
        </div>
      </article>
    </div>
  );
};

export default PaymentResultPage;
