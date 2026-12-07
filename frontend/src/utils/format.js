const numberFormatter = new Intl.NumberFormat('vi-VN');

export const formatNumber = (value) => numberFormatter.format(value);

export const formatPrice = (value) => `${numberFormatter.format(value)} đ`;

// Điểm đánh giá luôn 1 chữ số thập phân theo kiểu Việt Nam: 4,7; 5,0
const ratingFormatter = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatRating = (value) => ratingFormatter.format(value);

const dateFormatter = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const formatDate = (value) => dateFormatter.format(new Date(value));

// Ngày không kèm giờ (YYYY-MM-DD) phải tách từng phần: new Date('2027-01-15') hiểu là 0 giờ UTC,
// ở múi giờ âm sẽ lùi sang ngày hôm trước
export const parseDateOnly = (dateString) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const weekdayFormatter = new Intl.DateTimeFormat('vi-VN', { weekday: 'long' });

export const formatDateOnly = (dateString) => dateFormatter.format(parseDateOnly(dateString));

export const formatWeekday = (dateString) => weekdayFormatter.format(parseDateOnly(dateString));

// Cộng số ngày vào ngày dạng YYYY-MM-DD (ví dụ tính ngày về của tour)
export const addDays = (dateString, days) => {
  const date = parseDateOnly(dateString);
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
};

// Số ngày từ from tới to (YYYY-MM-DD); tính theo ngày UTC để không lệch một ngày khi đổi giờ mùa hè/mùa đông
const toUtcDay = (dateString) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

export const daysBetween = (from, to) => Math.round((toUtcDay(to) - toUtcDay(from)) / 86_400_000);

// Thứ viết tắt kiểu lịch Việt Nam: CN, T2 ... T7
export const formatWeekdayShort = (dateString) => {
  const day = parseDateOnly(dateString).getDay();
  return day === 0 ? 'CN' : `T${day + 1}`;
};

// 2026-11-26 → 26/11 (thẻ tour chỉ cần ngày và tháng)
export const formatDayMonth = (dateString) => {
  const [, month, day] = dateString.split('-');
  return `${day}/${month}`;
};

const pad = (number) => String(number).padStart(2, '0');

// Ngày theo giờ máy người dùng, dạng YYYY-MM-DD giống giá trị của input type="date"
export const toDateInputValue = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// API trả ngày giờ dạng 2026-11-26T19:54:51 theo giờ máy chủ (không có múi giờ) → 26/11/2026 19:54
export const formatDateTime = (value) => {
  const [date, time = ''] = value.split('T');
  return `${formatDateOnly(date)} ${time.slice(0, 5)}`.trim();
};

export const formatDuration = (soNgay, soDem) => (soDem > 0 ? `${soNgay} ngày ${soDem} đêm` : `${soNgay} ngày`);

// Mã hiển thị suy ra từ khóa số trong CSDL, không lưu riêng; đường dẫn và API vẫn dùng số
export const formatTourCode = (id) => `T${String(id).padStart(4, '0')}`;

// DH + ngày đặt (yyMMdd) + số đơn, ví dụ đơn 12 đặt 28/11/2026 → DH261128-0012
export const formatBookingCode = (id, bookedAt) => {
  const [year, month, day] = bookedAt.slice(0, 10).split('-');
  return `DH${year.slice(2)}${month}${day}-${String(id).padStart(4, '0')}`;
};
