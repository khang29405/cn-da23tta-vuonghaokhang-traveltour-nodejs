import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faStar } from '@fortawesome/free-solid-svg-icons';
import { createReview, updateReview } from '../../api/reviewApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import './ReviewForm.css';

const MAX_LENGTH = 1000;
export const STAR_LABELS = { 1: 'Rất tệ', 2: 'Chưa hài lòng', 3: 'Bình thường', 4: 'Hài lòng', 5: 'Tuyệt vời' };

// Nhóm nút chọn sao: rê chuột xem trước, bấm để chọn; dùng được bằng bàn phím (Tab tới từng sao, Enter/Space chọn)
export const StarInput = ({ value, onChange, disabled, size = 'md', emptyLabel = 'Chọn số sao' }) => {
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;
  return (
    <div className={`star-input star-input--${size}`}>
      <div className="star-input__stars" role="radiogroup" aria-label="Số sao" onMouseLeave={() => setHovered(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} sao: ${STAR_LABELS[star]}`}
            className={`star-input__star${star <= shown ? ' star-input__star--on' : ''}`}
            onMouseEnter={() => setHovered(star)}
            onClick={() => onChange(star)}
            disabled={disabled}
          >
            <FontAwesomeIcon icon={faStar} />
          </button>
        ))}
      </div>
      <span className="star-input__label">{shown ? STAR_LABELS[shown] : emptyLabel}</span>
    </div>
  );
};

// Form đánh giá đặt ngay trong trang (không mở hộp thoại). review = null: gửi mới; có review: sửa.
// initialStars: số sao khách vừa bấm ở dải đánh giá trước khi form mở ra. onCancel không truyền thì không có nút Hủy
const ReviewForm = ({ bookingId, review, initialStars = 0, onCancel, onSaved }) => {
  const [stars, setStars] = useState(review?.so_sao ?? initialStars);
  const [content, setContent] = useState(review?.noi_dung ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const isEditing = Boolean(review);
  const fieldId = `review-content-${bookingId}`;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!stars) {
      setError('Vui lòng chọn số sao để đánh giá chuyến đi.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      const payload = { so_sao: stars, noi_dung: content };
      const saved = isEditing ? await updateReview(review.ma_danh_gia, payload) : await createReview(bookingId, payload);
      onSaved(saved, isEditing ? 'updated' : 'created');
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <form className="review-form" onSubmit={handleSubmit} noValidate>
      <StarInput
        value={stars}
        onChange={(value) => {
          setStars(value);
          setError('');
        }}
        disabled={isSaving}
      />
      <div>
        <label htmlFor={fieldId} className="form-label">
          Nhận xét (không bắt buộc)
        </label>
        <textarea
          id={fieldId}
          className="input review-form__textarea"
          rows={3}
          maxLength={MAX_LENGTH}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          disabled={isSaving}
          aria-describedby={`${fieldId}-hint`}
        />
        <p id={`${fieldId}-hint`} className="review-form__hint">
          <span>Nhận xét được hiển thị công khai trên trang tour, họ tên của bạn sẽ được viết tắt.</span>
          <span>
            {content.length}/{MAX_LENGTH}
          </span>
        </p>
      </div>
      {error && (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {error}
        </p>
      )}
      <div className="review-form__actions">
        {onCancel && (
          <button type="button" className="btn btn--outline btn--sm" onClick={onCancel} disabled={isSaving}>
            Hủy
          </button>
        )}
        <button type="submit" className="btn btn--primary btn--sm" disabled={isSaving}>
          {isSaving ? 'Đang gửi...' : isEditing ? 'Lưu thay đổi' : 'Gửi đánh giá'}
        </button>
      </div>
    </form>
  );
};

export default ReviewForm;
