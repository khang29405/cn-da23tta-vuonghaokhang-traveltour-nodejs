import { Router } from 'express';
import { getTourReviews, createReview, updateReview, deleteReview } from '../controllers/review.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api, khai báo đường dẫn đầy đủ vì chức năng đánh giá nằm dưới ba tài nguyên (tour, đơn, đánh giá).
// Không dùng router.use(authenticate) ở đây: router gắn ở gốc nên sẽ chặn cả các route công khai phía sau
const router = Router();
const customerOnly = [authenticate, authorize(ROLES.CUSTOMER)];

router.get('/tours/:id/reviews', getTourReviews);
router.post('/bookings/:id/review', customerOnly, createReview);
router.put('/reviews/:id', customerOnly, updateReview);
router.delete('/reviews/:id', customerOnly, deleteReview);

export default router;
