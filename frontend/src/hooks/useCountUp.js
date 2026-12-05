import { useEffect, useRef, useState } from 'react';

const DEFAULT_DURATION = 700;
// Nhanh lúc đầu, chậm dần khi gần tới số thật (cùng nhịp ease-out với biểu đồ)
const easeOut = (progress) => 1 - (1 - progress) ** 3;

// Số chạy từ giá trị đang hiện tới target; người dùng chọn giảm chuyển động thì hiện ngay số thật
const useCountUp = (target, duration = DEFAULT_DURATION) => {
  const [value, setValue] = useState(0);
  const valueRef = useRef(0);

  useEffect(() => {
    const from = valueRef.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame;

    const step = (startTime) => (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const next = progress === 1 ? target : Math.round(from + (target - from) * easeOut(progress));
      valueRef.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(step(startTime));
    };

    if (reduceMotion || from === target) {
      frame = requestAnimationFrame(() => {
        valueRef.current = target;
        setValue(target);
      });
    } else {
      frame = requestAnimationFrame((now) => step(now)(now));
    }
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
};

export default useCountUp;
