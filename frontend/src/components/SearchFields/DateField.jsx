import { useCallback, useRef, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { vi } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useDismiss } from '../../hooks/useDismiss.js';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { formatDateOnly, formatDayMonth, formatWeekdayShort, parseDateOnly, toDateInputValue } from '../../utils/format.js';
import './SearchFields.css';

const MONTHS_AHEAD = 12;

const addDaysTo = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

// Mốc chọn nhanh tính từ hôm nay. Chủ nhật vẫn tính là cuối tuần này nên "Cuối tuần này" là chính hôm đó
const getQuickPicks = (today) => {
  const weekday = today.getDay();
  const weekend = weekday === 0 || weekday === 6 ? today : addDaysTo(today, 6 - weekday);
  const nextMonday = addDaysTo(today, ((8 - weekday) % 7) || 7);
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  return [
    { label: 'Hôm nay', date: today },
    { label: 'Cuối tuần này', date: weekend },
    { label: 'Tuần sau', date: nextMonday },
    { label: 'Tháng sau', date: nextMonth },
  ].map(({ label, date }) => ({ label, value: toDateInputValue(date) }));
};

const formatChosenDate = (value) => `${formatWeekdayShort(value)}, ${formatDateOnly(value)}`;

// Ngày trên URL có thể bị sửa tay; sai định dạng thì coi như chưa chọn (nhãn bộ lọc vẫn cho bấm bỏ)
const isDateValue = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

// value dạng YYYY-MM-DD giống input type="date", '' là ngày bất kỳ; tìm tour khởi hành từ ngày này trở đi.
// compact (trang /tour): lịch một tháng, không có dòng giải thích để bảng gọn
const DateField = ({ id, value: rawValue, onChange, isOpen, onOpenChange, compact = false }) => {
  const value = isDateValue(rawValue) ? rawValue : '';
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const isWide = useMediaQuery('(min-width: 768px)');

  const close = useCallback(
    (options) => {
      onOpenChange(false);
      if (options?.restoreFocus) triggerRef.current?.focus();
    },
    [onOpenChange],
  );
  useDismiss(rootRef, isOpen, close);

  // Lấy mốc hôm nay một lần lúc mở trang, không tạo lại mỗi lần vẽ
  const [today] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const selected = value ? parseDateOnly(value) : undefined;

  const choose = (nextValue) => {
    onChange(nextValue);
    close({ restoreFocus: true });
  };

  return (
    <div className="search-field" ref={rootRef}>
      <FontAwesomeIcon icon={faCalendarDays} className="search-field__icon" />
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`input date-field__trigger${value ? '' : ' date-field__trigger--empty'}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => onOpenChange(!isOpen)}
      >
        {value ? formatChosenDate(value) : 'Ngày bất kỳ'}
      </button>
      {value && (
        <button type="button" className="search-field__clear" aria-label="Bỏ chọn ngày" onClick={() => onChange('')}>
          <FontAwesomeIcon icon={faXmark} />
        </button>
      )}

      {isOpen && (
        <div className="search-popover date-field__panel" role="dialog" aria-label="Chọn ngày khởi hành">
          <div className="date-field__quick">
            {getQuickPicks(today).map((pick) => (
              <button
                key={pick.label}
                type="button"
                className={`date-field__chip${pick.value === value ? ' date-field__chip--active' : ''}`}
                onClick={() => choose(pick.value)}
              >
                {pick.label}
                <span>
                  {formatWeekdayShort(pick.value)}, {formatDayMonth(pick.value)}
                </span>
              </button>
            ))}
          </div>

          <DayPicker
            mode="single"
            locale={vi}
            weekStartsOn={1}
            numberOfMonths={isWide && !compact ? 2 : 1}
            selected={selected}
            defaultMonth={selected ?? today}
            startMonth={today}
            endMonth={new Date(today.getFullYear(), today.getMonth() + MONTHS_AHEAD, 1)}
            disabled={{ before: today }}
            onSelect={(date) => date && choose(toDateInputValue(date))}
          />

          {!compact && (
            <p className="date-field__hint">
              {value
                ? `Tìm tour khởi hành từ ${formatChosenDate(value)} trở đi.`
                : 'Chọn ngày sớm nhất bạn có thể đi, kết quả gồm cả các ngày sau đó.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default DateField;
