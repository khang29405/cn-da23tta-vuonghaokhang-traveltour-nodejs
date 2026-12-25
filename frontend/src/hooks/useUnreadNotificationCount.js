import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getNotifications } from '../api/notificationApi.js';

const CHANGED_EVENT = 'traveltour:notifications-changed';
// Thông báo sinh ra từ việc của người khác (khách đặt, nhân viên xác nhận, tác vụ định kỳ) nên phải hỏi lại theo chu kỳ
const REFRESH_MS = 30_000;

// Gọi sau thao tác làm backend tự đánh dấu đã đọc (gửi đánh giá, xác nhận/hủy đơn) để số trên chuông giảm ngay
export const notifyNotificationsChanged = () => window.dispatchEvent(new Event(CHANGED_EVENT));

// Số thông báo chưa đọc: API danh sách trả sẵn chua_doc nên chỉ xin 1 dòng.
// Tải lại khi đổi trang, khi có thay đổi, theo chu kỳ (bỏ qua lúc tab đang ẩn) và khi quay lại tab
export const useUnreadNotificationCount = () => {
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    if (document.hidden) return;
    try {
      const { chua_doc: unread } = await getNotifications({ limit: 1 });
      setCount(unread);
    } catch {
      // Chỉ là số nhắc: lỗi mạng thì giữ số cũ, lần hỏi sau sẽ cập nhật
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, pathname]);

  useEffect(() => {
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener(CHANGED_EVENT, load);
    document.addEventListener('visibilitychange', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(CHANGED_EVENT, load);
      document.removeEventListener('visibilitychange', load);
    };
  }, [load]);

  return [count, setCount];
};
