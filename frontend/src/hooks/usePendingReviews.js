import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getBookingsToReview } from '../api/bookingApi.js';

const CHANGED_EVENT = 'traveltour:reviews-changed';

// Gọi sau khi gửi/sửa/xóa đánh giá để số đếm ở menu tài khoản cập nhật ngay, không cần tải lại trang
export const notifyReviewsChanged = () => window.dispatchEvent(new Event(CHANGED_EVENT));

// Danh sách chuyến hoàn tất chưa đánh giá của khách đang đăng nhập; tải lại khi đổi trang hoặc khi đánh giá thay đổi.
// Lỗi tải thì coi như không có (chỉ là lời nhắc, không chặn việc gì)
export const usePendingReviews = (enabled) => {
  const { pathname } = useLocation();
  const [bookings, setBookings] = useState([]);

  const load = useCallback(async () => {
    if (!enabled) {
      setBookings([]);
      return;
    }
    try {
      setBookings(await getBookingsToReview());
    } catch {
      setBookings([]);
    }
  }, [enabled]);

  useEffect(() => {
    load();
  }, [load, pathname]);

  useEffect(() => {
    window.addEventListener(CHANGED_EVENT, load);
    return () => window.removeEventListener(CHANGED_EVENT, load);
  }, [load]);

  return { bookings, reload: load };
};
