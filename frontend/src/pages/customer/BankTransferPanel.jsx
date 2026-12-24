import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuildingColumns,
  faCheck,
  faCircleInfo,
  faCopy,
  faCreditCard,
  faDownload,
  faMoneyBillWave,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import siteInfo from '../../config/siteInfo.js';
import bookingPolicy from '../../config/bookingPolicy.js';
import { formatDateOnly, formatPrice } from '../../utils/format.js';
import { canPayDeposit, getMinimumDeposit, getPaymentReminder } from '../../utils/bookingPolicy.js';
import { buildVietQr } from '../../utils/vietQr.js';
import VnpayPayment from './VnpayPayment.jsx';
import './BankTransferPanel.css';

const CopyButton = ({ value, label }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Trình duyệt chặn quyền chép thì khách vẫn tự bôi đen chép được, không cần báo lỗi
    }
  };

  return (
    <button
      type="button"
      className={`bank-transfer__copy${copied ? ' bank-transfer__copy--done' : ''}`}
      onClick={handleCopy}
      aria-label={copied ? `Đã chép ${label}` : `Chép ${label}`}
    >
      <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
      <span className="bank-transfer__copy-text">{copied ? 'Đã chép' : 'Chép'}</span>
    </button>
  );
};

// Khách dùng điện thoại không tự quét được màn hình của mình: lưu ảnh QR kèm số tiền, mã đơn
// rồi mở app ngân hàng chọn "quét ảnh từ thư viện"
const saveQrImage = (qrCanvas, fileName, lines) => {
  const padding = Math.round(qrCanvas.width * 0.08);
  const fontSize = Math.round(qrCanvas.width * 0.05);
  const lineHeight = Math.round(fontSize * 1.6);
  const canvas = document.createElement('canvas');
  canvas.width = qrCanvas.width + padding * 2;
  canvas.height = qrCanvas.height + padding * 2 + lines.length * lineHeight;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(qrCanvas, padding, padding);
  context.textAlign = 'center';
  context.fillStyle = '#1b2a3a';
  lines.forEach((line, index) => {
    context.font = `${index === 0 ? 700 : 500} ${fontSize}px "Be Vietnam Pro", sans-serif`;
    context.fillText(line, canvas.width / 2, qrCanvas.height + padding + lineHeight * (index + 1) - fontSize * 0.4);
  });
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = fileName;
  link.click();
};

// Nhắc riêng hai mốc cần khách chú ý; còn xa hạn thì phần Thanh toán ở cột bên đã ghi hạn
const DeadlineAlert = ({ reminder }) => {
  if (reminder?.type === 'overdue') {
    return (
      <p className="alert alert--warning">
        <FontAwesomeIcon icon={faTriangleExclamation} />
        <span>
          Đơn đã quá hạn thanh toán đủ ({formatDateOnly(reminder.deadline)}) và sẽ bị hệ thống tự hủy. Vui lòng gọi{' '}
          <a href={siteInfo.hotlineHref}>{siteInfo.hotline}</a> trước khi thanh toán để nhân viên kiểm tra đơn còn được
          giữ chỗ.
        </span>
      </p>
    );
  }
  if (reminder?.type === 'due_today') {
    return (
      <p className="alert alert--warning">
        <FontAwesomeIcon icon={faTriangleExclamation} />
        <span>Hôm nay ({formatDateOnly(reminder.deadline)}) là hạn cuối thanh toán đủ cho đơn này.</span>
      </p>
    );
  }
  return null;
};

// VNPay đứng đầu vì đơn được cập nhật ngay; chuyển khoản phải chờ nhân viên đối chiếu sao kê
const PAY_METHODS = [
  {
    key: 'vnpay',
    icon: faCreditCard,
    title: 'Thanh toán qua VNPay',
    desc: 'Thẻ ATM nội địa, thẻ quốc tế, QR ngân hàng',
    tag: 'Cập nhật đơn ngay',
  },
  {
    key: 'transfer',
    icon: faBuildingColumns,
    title: 'Chuyển khoản ngân hàng',
    desc: 'Quét mã QR hoặc chuyển theo số tài khoản',
    tag: 'Nhân viên xác nhận',
  },
];

// Chỉ hiện khi đơn đã xác nhận mà chưa trả đủ: trước đó backend chưa cho ghi nhận thanh toán.
// Lựa chọn số tiền khớp nút điền nhanh ở trang nhân viên (cọc còn thiếu, số còn lại), dùng chung cho VNPay và chuyển khoản;
// key trùng loai của API tạo link VNPay
const BankTransferPanel = ({ booking, paid, bookingCode, today, onPaymentRejected }) => {
  const { bankAccount } = siteInfo;
  const qrCanvasRef = useRef(null);
  const remaining = booking.tong_tien - paid;
  const minimumDeposit = getMinimumDeposit(booking.tong_tien);
  const canDeposit = canPayDeposit(booking, paid, today);
  const fullOption = { key: 'tra_du', label: paid > 0 ? 'Số tiền còn lại' : 'Thanh toán đủ', amount: remaining };
  const amountOptions = canDeposit
    ? [
        {
          key: 'dat_coc',
          label: paid > 0 ? 'Phần cọc còn thiếu' : `Đặt cọc ${bookingPolicy.depositPercent}%`,
          amount: minimumDeposit - paid,
        },
        fullOption,
      ]
    : [fullOption];

  const [selectedKey, setSelectedKey] = useState(amountOptions[0].key);
  // Vừa ghi nhận đủ cọc thì lựa chọn "Đặt cọc" không còn, quay về lựa chọn đầu tiên
  const selected = amountOptions.find((option) => option.key === selectedKey) ?? amountOptions[0];
  const [method, setMethod] = useState(PAY_METHODS[0].key);

  const qrValue = buildVietQr({
    bankBin: bankAccount.bankBin,
    accountNumber: bankAccount.accountNumber,
    amount: selected.amount,
    content: bookingCode,
  });

  const handleSaveImage = () => {
    if (!qrCanvasRef.current) return;
    saveQrImage(qrCanvasRef.current, `QR-${bookingCode}.png`, [
      `${formatPrice(selected.amount)} · ${bookingCode}`,
      `${bankAccount.bankShortName} · ${bankAccount.accountNumber}`,
      bankAccount.accountName,
    ]);
  };

  return (
    <section className="order-panel bank-transfer" aria-labelledby="bank-transfer-title">
      <h2 id="bank-transfer-title" className="order-panel__title">
        Thanh toán
      </h2>

      <DeadlineAlert reminder={getPaymentReminder(booking, today)} />

      {booking.phuong_thuc_thanh_toan === 'Tiền mặt' && (
        <p className="bank-transfer__cash">
          <FontAwesomeIcon icon={faMoneyBillWave} />
          <span>
            Bạn đã chọn trả tiền mặt tại văn phòng: {siteInfo.address} ({siteInfo.workingHours}). Nếu tiện thanh toán
            trực tuyến hơn, bạn chọn một cách bên dưới.
          </span>
        </p>
      )}

      {amountOptions.length > 1 && (
        <div className="bank-transfer__amounts" role="radiogroup" aria-labelledby="pay-amount-label">
          <p id="pay-amount-label" className="bank-transfer__label">
            Số tiền
          </p>
          {amountOptions.map((option) => {
            const isSelected = option.key === selected.key;
            return (
              <label key={option.key} className={`bank-amount${isSelected ? ' bank-amount--selected' : ''}`}>
                <input
                  type="radio"
                  name="bank-transfer-amount"
                  className="bank-amount__radio"
                  checked={isSelected}
                  onChange={() => setSelectedKey(option.key)}
                />
                <span className="bank-amount__label">{option.label}</span>
                <span className="bank-amount__value">{formatPrice(option.amount)}</span>
              </label>
            );
          })}
        </div>
      )}

      <div className="pay-methods" role="radiogroup" aria-labelledby="pay-method-label">
        <p id="pay-method-label" className="bank-transfer__label">
          Cách thanh toán
        </p>
        {PAY_METHODS.map((item) => {
          const isSelected = item.key === method;
          return (
            <label key={item.key} className={`pay-method${isSelected ? ' pay-method--selected' : ''}`}>
              <input
                type="radio"
                name="pay-method"
                className="pay-method__radio"
                checked={isSelected}
                onChange={() => setMethod(item.key)}
              />
              <span className="pay-method__dot" aria-hidden="true" />
              <span className="pay-method__icon" aria-hidden="true">
                <FontAwesomeIcon icon={item.icon} />
              </span>
              <span className="pay-method__text">
                <span className="pay-method__title">{item.title}</span>
                <span className="pay-method__desc">{item.desc}</span>
              </span>
              <span className={`pay-method__tag pay-method__tag--${item.key}`}>{item.tag}</span>
            </label>
          );
        })}
      </div>

      <div className="pay-detail">
        {method === 'vnpay' ? (
          <VnpayPayment bookingId={booking.ma_don} option={selected} onPaymentRejected={onPaymentRejected} />
        ) : (
          <>
            <div className="bank-transfer__body">
              <figure className="bank-transfer__qr">
                <QRCodeSVG
                  value={qrValue}
                  size={176}
                  marginSize={2}
                  title={`Mã QR chuyển ${formatPrice(selected.amount)} cho đơn ${bookingCode}`}
                />
                <figcaption>Quét bằng ứng dụng ngân hàng, số tiền và nội dung đã điền sẵn</figcaption>
                <button type="button" className="btn btn--outline btn--sm" onClick={handleSaveImage}>
                  <FontAwesomeIcon icon={faDownload} />
                  Lưu ảnh QR
                </button>
                {/* Bản canvas lớn chỉ để xuất ảnh sắc nét, không hiển thị */}
                <QRCodeCanvas ref={qrCanvasRef} value={qrValue} size={480} marginSize={2} className="bank-transfer__qr-source" />
              </figure>

              <dl className="bank-transfer__rows">
                <div>
                  <dt>Ngân hàng</dt>
                  <dd>{bankAccount.bankName}</dd>
                </div>
                <div>
                  <dt>Số tài khoản</dt>
                  <dd className="bank-transfer__value">
                    <span className="bank-transfer__code">{bankAccount.accountNumber}</span>
                    <CopyButton value={bankAccount.accountNumber} label="số tài khoản" />
                  </dd>
                </div>
                <div>
                  <dt>Chủ tài khoản</dt>
                  <dd>{bankAccount.accountName}</dd>
                </div>
                <div>
                  <dt>Số tiền</dt>
                  <dd className="bank-transfer__value">
                    <span className="bank-transfer__amount">{formatPrice(selected.amount)}</span>
                    <CopyButton value={String(selected.amount)} label="số tiền" />
                  </dd>
                </div>
                <div>
                  <dt>Nội dung</dt>
                  <dd className="bank-transfer__value">
                    <span className="bank-transfer__code">{bookingCode}</span>
                    <CopyButton value={bookingCode} label="nội dung chuyển khoản" />
                  </dd>
                </div>
              </dl>
            </div>

            <p className="bank-transfer__note">
              <FontAwesomeIcon icon={faCircleInfo} />
              <span>
                Ghi đúng nội dung <strong>{bookingCode}</strong> để nhân viên đối chiếu đúng đơn. Trạng thái thanh toán cập
                nhật sau khi nhân viên kiểm tra đã nhận tiền, trong giờ làm việc ({siteInfo.workingHours}).
              </span>
            </p>
          </>
        )}
      </div>
    </section>
  );
};

export default BankTransferPanel;
