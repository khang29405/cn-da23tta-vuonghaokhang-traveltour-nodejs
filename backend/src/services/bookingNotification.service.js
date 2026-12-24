import * as bookingModel from '../models/booking.model.js';
import { sendMail, isMailConfigured, getSiteUrl } from '../config/mailer.js';
import { paymentReminderMail, bookingCancelledMail } from '../utils/mailTemplates.js';
import { toBookingCode } from '../utils/bookingCode.js';

// Thư gửi khách về đơn (Bước 46). Đọc lại đơn sau khi transaction đã commit để thư ghi đúng số đã thu, trạng thái mới

const prepare = async (bookingId) => {
  const booking = await bookingModel.findBookingForMail(bookingId);
  if (!booking) throw new Error(`Không tìm thấy đơn #${bookingId}`);
  const siteUrl = getSiteUrl();
  return { booking, code: toBookingCode(booking.ma_don, booking.ngay_dat), link: `${siteUrl}/don-cua-toi/${bookingId}`, siteUrl };
};

// Lỗi được ném ra để tác vụ nhắc hạn bỏ đánh dấu "đã nhắc" và gửi lại ở lần chạy sau
export const sendPaymentReminder = async (bookingId, { kind, amount, deadline }) => {
  const { booking, ...rest } = await prepare(bookingId);
  await sendMail({ to: booking.email, ...paymentReminderMail({ booking, kind, amount, deadline, ...rest }) });
};

// Đơn đã hủy xong, thư lỗi thì chỉ ghi log (sendMail đã ghi) chứ không làm hỏng việc hủy
export const notifyBookingCancelled = async (bookingId, { nguoiHuy, lyDoHuy = null }) => {
  if (!isMailConfigured()) {
    console.warn(`[Email] Chưa cấu hình SMTP, không gửi được thư báo hủy đơn #${bookingId}`);
    return;
  }
  try {
    const { booking, ...rest } = await prepare(bookingId);
    await sendMail({ to: booking.email, ...bookingCancelledMail({ booking, cancelledBy: nguoiHuy, reason: lyDoHuy, ...rest }) });
  } catch (err) {
    console.error(`[Email] Không gửi được thư báo hủy đơn #${bookingId}: ${err.message}`);
  }
};
