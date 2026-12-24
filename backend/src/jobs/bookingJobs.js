import { runBookingJobs } from '../services/bookingJob.service.js';

const INTERVAL_MS = 60 * 60 * 1000;
let running = false;

// Lần chạy trước chưa xong (CSDL chậm, gửi nhiều thư) thì bỏ qua lượt này chứ không chạy chồng
const runOnce = async () => {
  if (running) return;
  running = true;
  try {
    await runBookingJobs();
  } catch (err) {
    console.error(`[Tác vụ] Lỗi: ${err.message}`);
  } finally {
    running = false;
  }
};

// Chạy ngay lúc khởi động (bù các giờ server tắt) rồi mỗi giờ một lần.
// BOOKING_JOBS_ENABLED=false để tắt khi phát triển, khỏi tự hủy đơn hay gửi thư cho dữ liệu mẫu
export const startBookingJobs = () => {
  if (process.env.BOOKING_JOBS_ENABLED === 'false') {
    console.warn('[Tác vụ] BOOKING_JOBS_ENABLED=false: không tự hủy đơn quá hạn, không gửi thư nhắc hạn (chạy tay: npm run jobs)');
    return;
  }
  console.log('[Tác vụ] Đã bật tác vụ xử lý đơn tự động, chạy mỗi giờ một lần');
  runOnce();
  setInterval(runOnce, INTERVAL_MS);
};
