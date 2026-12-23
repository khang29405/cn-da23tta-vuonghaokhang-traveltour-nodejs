import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getContactRequests } from '../api/contactRequestApi.js';

const CHANGED_EVENT = 'traveltour:contact-requests-changed';
// Yêu cầu mới do khách gửi lúc nào không biết trước, nên phải hỏi lại server theo chu kỳ
const REFRESH_MS = 30_000;

// Gọi sau khi nhân viên đổi trạng thái để số trên menu giảm ngay, không phải chờ tới lần hỏi lại
export const notifyContactRequestsChanged = () => window.dispatchEvent(new Event(CHANGED_EVENT));

// Số yêu cầu tư vấn trạng thái "Mới". API danh sách đã trả sẵn counts nên chỉ xin 1 dòng.
// Tải lại khi đổi trang, khi có thay đổi, theo chu kỳ (bỏ qua lúc tab đang ẩn) và khi quay lại tab
export const useNewContactRequestCount = (enabled) => {
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    if (!enabled || document.hidden) return;
    try {
      const { counts } = await getContactRequests({ limit: 1 });
      setCount(counts.moi ?? 0);
    } catch {
      // Chỉ là số nhắc việc: lỗi mạng thì giữ số cũ, lần hỏi sau sẽ cập nhật
    }
  }, [enabled]);

  useEffect(() => {
    load();
  }, [load, pathname]);

  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener(CHANGED_EVENT, load);
    document.addEventListener('visibilitychange', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(CHANGED_EVENT, load);
      document.removeEventListener('visibilitychange', load);
    };
  }, [enabled, load]);

  return count;
};
