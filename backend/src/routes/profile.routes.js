import { Router } from 'express';
import { getProfile, updateProfile, changePassword } from '../controllers/profile.controller.js';
import { authenticate } from '../middlewares/auth.js';

// Gắn tại /api/profile; mọi vai trò đã đăng nhập, mỗi người chỉ xem/sửa hồ sơ của chính mình (lấy mã từ token)
const router = Router();
router.use(authenticate);

router.get('/', getProfile);
router.put('/', updateProfile);
router.put('/password', changePassword);

export default router;
