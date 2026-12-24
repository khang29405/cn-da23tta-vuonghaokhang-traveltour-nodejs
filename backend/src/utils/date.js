// Ngày được so sánh dưới dạng chuỗi YYYY-MM-DD theo giờ của máy chủ (giờ Việt Nam),
// cùng dạng với cột DATE trả về từ CSDL nên so sánh chuỗi là đủ.

const pad = (number) => String(number).padStart(2, '0');

export const toDateString = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const getToday = () => toDateString(new Date());

// Cộng ngày cho chuỗi YYYY-MM-DD, ví dụ ngày về = ngày khởi hành + số ngày − 1; Date tự xử lý sang tháng, sang năm
export const addDaysToDate = (dateString, days) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return toDateString(new Date(year, month - 1, day + days));
};

// Số ngày từ from tới to (to trước from thì âm), ví dụ còn bao nhiêu ngày tới hạn thanh toán
export const daysBetween = (from, to) => {
  const toUtc = (dateString) => {
    const [year, month, day] = dateString.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
};

// 2027-01-10 → 10/01/2027 (dùng trong thông báo lỗi)
export const formatDate = (dateString) => dateString.split('-').reverse().join('/');
