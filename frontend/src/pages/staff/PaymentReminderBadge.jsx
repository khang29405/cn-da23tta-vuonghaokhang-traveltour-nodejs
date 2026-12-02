import { formatDayMonth } from '../../utils/format.js';

const LABELS = {
  due_soon: { badge: 'warning', text: (deadline) => `Sắp tới hạn ${formatDayMonth(deadline)}` },
  due_today: { badge: 'danger', text: () => 'Đến hạn hôm nay' },
  overdue: { badge: 'danger', text: (deadline) => `Quá hạn ${formatDayMonth(deadline)}` },
};

// Nhãn nhắc nhân viên gọi khách thanh toán đủ, theo hạn trong chính sách (utils/bookingPolicy.js)
const PaymentReminderBadge = ({ reminder }) => {
  const label = reminder && LABELS[reminder.type];
  if (!label) return null;
  return (
    <span
      className={`status-badge status-badge--${label.badge}`}
      title={`Hạn thanh toán đủ: chậm nhất ngày ${formatDayMonth(reminder.deadline)}`}
    >
      {label.text(reminder.deadline)}
    </span>
  );
};

export default PaymentReminderBadge;
