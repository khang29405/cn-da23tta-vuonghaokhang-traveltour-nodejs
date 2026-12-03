import { useState } from 'react';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import { deleteReview } from '../../api/reviewApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';

export const REVIEW_MESSAGES = {
  created: 'Đánh giá của bạn đã được ghi nhận. Cảm ơn bạn đã chia sẻ trải nghiệm.',
  updated: 'Đánh giá của bạn đã được cập nhật.',
  deleted: 'Đánh giá đã được xóa. Bạn có thể gửi đánh giá mới cho chuyến đi này khi muốn.',
};

// Xóa đánh giá vẫn hỏi lại bằng hộp xác nhận (không hoàn tác được); gửi/sửa làm ngay trong trang bằng ReviewForm.
// onDeleted(bookingId, message) để trang tự cập nhật dữ liệu và hiện thông báo
export const useReviewDelete = (onDeleted) => {
  const [target, setTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteReview(target.reviewId);
      onDeleted(target.bookingId, { type: 'success', text: REVIEW_MESSAGES.deleted });
    } catch (error) {
      onDeleted(null, { type: 'error', text: getErrorMessage(error) });
    } finally {
      setIsDeleting(false);
      setTarget(null);
    }
  };

  const confirmDialog = (
    <ConfirmDialog
      open={Boolean(target)}
      title="Xóa đánh giá?"
      message="Đánh giá sẽ được gỡ khỏi trang tour và không còn tính vào điểm trung bình. Thao tác này không thể hoàn tác."
      confirmLabel="Xóa đánh giá"
      cancelLabel="Giữ lại"
      danger
      isProcessing={isDeleting}
      onConfirm={handleDelete}
      onCancel={() => setTarget(null)}
    />
  );

  return { askDelete: (bookingId, reviewId) => setTarget({ bookingId, reviewId }), confirmDialog };
};
