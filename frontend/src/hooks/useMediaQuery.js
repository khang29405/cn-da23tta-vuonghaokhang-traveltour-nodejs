import { useSyncExternalStore } from 'react';

// true khi màn hình khớp media query (ví dụ '(min-width: 768px)'), tự cập nhật khi xoay hoặc đổi cỡ cửa sổ
export const useMediaQuery = (query) =>
  useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
