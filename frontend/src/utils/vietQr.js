// Chuỗi VietQR theo chuẩn EMVCo (NAPAS): mỗi trường là mã 2 số + độ dài 2 số + giá trị, trường con lồng bên trong
const field = (id, value) => `${id}${String(value.length).padStart(2, '0')}${value}`;

// CRC16-CCITT (0x1021, khởi tạo 0xFFFF) tính trên cả chuỗi kèm "6304"; sai mã này là app ngân hàng báo QR không hợp lệ
const crc16 = (text) => {
  let crc = 0xffff;
  for (const char of text) {
    crc ^= char.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

const NAPAS_GUID = 'A000000727';
const TRANSFER_TO_ACCOUNT = 'QRIBFTTA';
const CURRENCY_VND = '704';

// content chỉ nên gồm chữ không dấu, số và dấu gạch: nhiều ngân hàng bỏ ký tự có dấu
export const buildVietQr = ({ bankBin, accountNumber, amount, content }) => {
  const beneficiary = field('00', bankBin) + field('01', accountNumber);
  const merchant = field('00', NAPAS_GUID) + field('01', beneficiary) + field('02', TRANSFER_TO_ACCOUNT);
  const payload = [
    field('00', '01'),
    // 12 = QR động, có sẵn số tiền nên khách không phải tự gõ
    field('01', '12'),
    field('38', merchant),
    field('53', CURRENCY_VND),
    field('54', String(amount)),
    field('58', 'VN'),
    field('62', field('08', content)),
    '6304',
  ].join('');
  return payload + crc16(payload);
};
