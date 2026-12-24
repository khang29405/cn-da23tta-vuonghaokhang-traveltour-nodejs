// Chạy tay các tác vụ xử lý đơn một lần rồi thoát (Bước 46): npm run jobs
// Dùng khi kiểm thử, hoặc khi đặt BOOKING_JOBS_ENABLED=false mà vẫn muốn xử lý đơn quá hạn
import 'dotenv/config';
import { runBookingJobs } from '../src/services/bookingJob.service.js';

try {
  await runBookingJobs();
  process.exit(0);
} catch (err) {
  console.error(`[Tác vụ] Lỗi: ${err.message}`);
  process.exit(1);
}
