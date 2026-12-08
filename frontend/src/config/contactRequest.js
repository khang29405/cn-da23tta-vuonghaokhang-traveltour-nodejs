export const CONTACT_PATH = '/lien-he';

// Gửi từ trang chi tiết tour thì kèm mã tour để nhân viên biết khách hỏi tour nào
export const contactPath = (tourId) => (tourId ? `${CONTACT_PATH}?tour=${tourId}` : CONTACT_PATH);

// Giá trị khớp với backend (utils/constants.js); badge là lớp màu status-badge--... trong global.css
export const CONTACT_REQUEST_STATUS = {
  moi: { label: 'Mới', badge: 'warning' },
  dang_xu_ly: { label: 'Đang xử lý', badge: 'info' },
  da_xu_ly: { label: 'Đã xử lý', badge: 'visible' },
};

export const MAX_CONTACT_MESSAGE = 1000;
export const MAX_CONTACT_NOTE = 500;
