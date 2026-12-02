import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar } from '@fortawesome/free-solid-svg-icons';
import './StarRating.css';

const STARS = [1, 2, 3, 4, 5];

// Hai hàng 5 sao chồng lên nhau: hàng xám bên dưới, hàng vàng bên trên cắt theo phần trăm điểm,
// nên hiện được điểm lẻ như 4.7 mà không cần icon nửa sao
const StarRating = ({ value, size = 'md', label }) => (
  <span
    className={`star-rating star-rating--${size}`}
    role="img"
    aria-label={label ?? `${value} trên 5 sao`}
  >
    <span className="star-rating__base" aria-hidden="true">
      {STARS.map((star) => (
        <FontAwesomeIcon key={star} icon={faStar} />
      ))}
    </span>
    <span className="star-rating__fill" style={{ width: `${(value / 5) * 100}%` }} aria-hidden="true">
      {STARS.map((star) => (
        <FontAwesomeIcon key={star} icon={faStar} />
      ))}
    </span>
  </span>
);

export default StarRating;
