import * as bookingModel from '../models/booking.model.js';
import * as departureModel from '../models/departure.model.js';
import { cancelBookingAndRestoreSeats } from './booking.service.js';
import { sendPaymentReminder, notifyBookingCancelled } from './bookingNotification.service.js';
import { createPaymentReminderNotification } from './notification.service.js';
import { runInTransaction } from '../utils/transaction.js';
import { getToday, daysBetween, formatDate } from '../utils/date.js';
import { toBookingCode } from '../utils/bookingCode.js';
import { getMinimumDeposit, getPaymentDeadline, getDepositDeadline, getOverdueReason } from '../utils/bookingPolicy.js';
import { isMailConfigured } from '../config/mailer.js';
import bookingPolicy from '../config/bookingPolicy.js';
import { BOOKING_STATUS, DEPARTURE_STATUS, CANCELLED_BY } from '../utils/constants.js';

// Các tác vụ chạy định kỳ (Bước 46). Mỗi việc đều kiểm tra lại trạng thái trước khi làm nên chạy lại nhiều lần
// (hoặc hai tiến trình chạy cùng lúc) cũng không xử lý một đơn hai lần

const log = (message) => console.log(`[Tác vụ] ${message}`);

const codeOf = (booking) => toBookingCode(booking.ma_don, booking.ngay_dat);

// Hết ngày khởi hành mà lịch vẫn "mở"/"hết chỗ" thì chuyển sang "đã khởi hành", giống lúc quản trị chuyển tay
const markDepartedDepartures = async (today) => {
  const departures = await runInTransaction((transaction) => departureModel.markDeparturesDeparted(today, transaction));
  for (const { ma_lich_khoi_hanh: id, ngay_khoi_hanh: date } of departures) {
    log(`Lịch khởi hành #${id} (ngày ${formatDate(date)}) chuyển sang đã khởi hành`);
  }
  return departures.length;
};

// Khóa đơn rồi tính lại: nhân viên có thể vừa ghi phiếu thu hoặc khách vừa trả VNPay sau lúc lọc danh sách
const cancelIfStillOverdue = (bookingId, today) =>
  runInTransaction(async (transaction) => {
    const booking = await bookingModel.findBookingForUpdate(bookingId, transaction);
    if (
      booking?.trang_thai_don !== BOOKING_STATUS.CONFIRMED ||
      booking.trang_thai_lich === DEPARTURE_STATUS.CANCELLED ||
      booking.ngay_khoi_hanh <= today
    ) {
      return null;
    }
    const paid = await bookingModel.sumPaymentsByBooking(booking.ma_don, transaction);
    const reason = getOverdueReason(booking, paid, today);
    if (!reason) return null;
    await cancelBookingAndRestoreSeats(booking, transaction, { nguoiHuy: CANCELLED_BY.SYSTEM, lyDoHuy: reason });
    return reason;
  });

const cancelOverdueBookings = async (today, bookings) => {
  let count = 0;
  for (const booking of bookings) {
    if (!getOverdueReason(booking, booking.tong_da_thu, today)) continue;
    try {
      const reason = await cancelIfStillOverdue(booking.ma_don, today);
      if (!reason) continue;
      count += 1;
      log(`Tự hủy đơn ${codeOf(booking)} (#${booking.ma_don}): ${reason}, đã trả chỗ cho lịch`);
      await notifyBookingCancelled(booking.ma_don, { nguoiHuy: CANCELLED_BY.SYSTEM, lyDoHuy: reason });
    } catch (err) {
      console.error(`[Tác vụ] Lỗi khi tự hủy đơn #${booking.ma_don}: ${err.message}`);
    }
  }
  return count;
};

const isReminderDue = (today, deadline) => {
  const daysLeft = daysBetween(today, deadline);
  return daysLeft >= 0 && daysLeft <= bookingPolicy.reminderEmailDaysBefore;
};

// Mỗi mốc chỉ nhắc một lần. Hạn trả đủ đã tới thì chỉ nhắc trả đủ; hạn cọc trùng hạn trả đủ cũng coi là một mốc
const pickReminder = (booking, today) => {
  const paid = booking.tong_da_thu;
  const paymentDeadline = getPaymentDeadline(booking.ngay_khoi_hanh, booking.ngay_dat);
  if (isReminderDue(today, paymentDeadline)) {
    return booking.da_nhac_tra_du ? null : { kind: 'tra_du', amount: booking.tong_tien - paid, deadline: paymentDeadline };
  }
  const depositDeadline = getDepositDeadline(booking);
  if (paid > 0 || !depositDeadline || depositDeadline >= paymentDeadline || booking.da_nhac_coc) return null;
  if (!isReminderDue(today, depositDeadline)) return null;
  return { kind: 'dat_coc', amount: getMinimumDeposit(booking.tong_tien), deadline: depositDeadline };
};

// Thông báo trên web tạo cả khi chưa cấu hình SMTP; thư gửi lỗi thì lần sau gửi lại nhưng không tạo thêm thông báo
const sendPaymentReminders = async (today, bookings) => {
  const mailReady = isMailConfigured();
  if (!mailReady) console.warn('[Tác vụ] Chưa cấu hình SMTP, chỉ tạo thông báo trên web, không gửi thư nhắc hạn');
  const count = { thongBao: 0, thu: 0 };
  for (const booking of bookings) {
    if (getOverdueReason(booking, booking.tong_da_thu, today)) continue;
    const reminder = pickReminder(booking, today);
    if (!reminder) continue;
    const label = `${reminder.kind === 'dat_coc' ? 'đặt cọc' : 'trả đủ'} đơn ${codeOf(booking)}, hạn ${formatDate(reminder.deadline)}`;
    try {
      if (await createPaymentReminderNotification(booking, reminder)) {
        count.thongBao += 1;
        log(`Đã tạo thông báo nhắc ${label}`);
      }
    } catch (err) {
      console.error(`[Tác vụ] Không tạo được thông báo nhắc đơn #${booking.ma_don}: ${err.message}`);
    }
    if (!mailReady || !(await bookingModel.claimPaymentReminder(booking.ma_don, reminder.kind))) continue;
    try {
      await sendPaymentReminder(booking.ma_don, reminder);
      count.thu += 1;
      log(`Đã gửi thư nhắc ${label}`);
    } catch (err) {
      await bookingModel.releasePaymentReminder(booking.ma_don, reminder.kind);
      console.error(`[Tác vụ] Không gửi được thư nhắc đơn #${booking.ma_don}, lần chạy sau sẽ gửi lại: ${err.message}`);
    }
  }
  return count;
};

// Lỗi của một việc chỉ ghi log, các việc còn lại vẫn chạy
const runStep = async (name, work, fallback = 0) => {
  try {
    return await work();
  } catch (err) {
    console.error(`[Tác vụ] Lỗi khi ${name}: ${err.message}`);
    return fallback;
  }
};

export const runBookingJobs = async () => {
  const today = getToday();
  const lichDaKhoiHanh = await runStep('cập nhật lịch đã khởi hành', () => markDepartedDepartures(today));
  const donTuHuy = await runStep('tự hủy đơn quá hạn', async () =>
    cancelOverdueBookings(today, await bookingModel.findUnpaidConfirmedBookings(today)),
  );
  // Lọc lại sau khi hủy để không nhắc đơn vừa bị hủy
  const { thongBao: thongBaoNhac, thu: thuNhac } = await runStep(
    'nhắc hạn thanh toán',
    async () => sendPaymentReminders(today, await bookingModel.findUnpaidConfirmedBookings(today)),
    { thongBao: 0, thu: 0 },
  );
  log(
    `Xong: ${lichDaKhoiHanh} lịch chuyển đã khởi hành, ${donTuHuy} đơn tự hủy, ${thongBaoNhac} thông báo nhắc hạn, ${thuNhac} thư nhắc hạn`,
  );
  return { lichDaKhoiHanh, donTuHuy, thongBaoNhac, thuNhac };
};
