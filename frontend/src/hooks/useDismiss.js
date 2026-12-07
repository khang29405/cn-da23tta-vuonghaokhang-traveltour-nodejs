import { useEffect } from 'react';

// Đóng bảng nổi (gợi ý, lịch) khi bấm ra ngoài vùng ref hoặc nhấn Esc
export const useDismiss = (ref, isOpen, onClose) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!ref.current?.contains(event.target)) onClose();
    };
    // Bắt Esc ở pha capture rồi chặn lại: Esc chỉ đóng bảng nổi, không đóng luôn khung chứa nó
    // (khung bộ lọc trên điện thoại ở trang /tour cũng nghe Esc)
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose({ restoreFocus: true });
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [ref, isOpen, onClose]);
};
