import { Router } from 'express';
import { getAdminReviews, setReviewVisibility } from '../controllers/review.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api/admin/reviews; chỉ quản trị viên ẩn/hiện đánh giá, không sửa nội dung (giả định 7 ở mục 5 kế hoạch)
const router = Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/', getAdminReviews);
router.put('/:id/visibility', setReviewVisibility);

export default router;
