import { getToken } from './authStorage.js';

// Đồng bộ trạng thái yêu thích giữa các phần trên trang (nút trái tim, số đếm trên navbar, thông báo, trang yêu thích)
const CHANGED_EVENT = 'traveltour:favorite-changed';

// Lựa chọn gần nhất của khách trong phiên đăng nhập: thẻ hiện ra sau (đổi tab loại tour trên trang chủ...)
// dựng từ dữ liệu đã tải trước đó vẫn đúng trạng thái. Khóa theo token nên đổi tài khoản là không dùng lại
const latestChoices = new Map();
const choiceKey = (tourId) => `${getToken()}:${tourId}`;

export const readFavoriteChoice = (tourId) => latestChoices.get(choiceKey(tourId));

// tour: { ma_tour, ten_tour, anh_dai_dien } để thông báo hiện tên và ảnh tour
export const notifyFavoriteChanged = (tour, isFavorite) => {
  latestChoices.set(choiceKey(tour.ma_tour), isFavorite);
  window.dispatchEvent(new CustomEvent(CHANGED_EVENT, { detail: { tour, tourId: tour.ma_tour, isFavorite } }));
};

export const onFavoriteChanged = (handler) => {
  const listener = (event) => handler(event.detail);
  window.addEventListener(CHANGED_EVENT, listener);
  return () => window.removeEventListener(CHANGED_EVENT, listener);
};
