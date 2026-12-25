import { Router } from 'express';
import { getMyNotifications, readAllNotifications, readNotification } from '../controllers/notification.controller.js';
import { authenticate } from '../middlewares/auth.js';

// Gắn tại /api/notifications; mọi vai trò đã đăng nhập, mỗi người chỉ thấy thông báo của chính mình
const router = Router();
router.use(authenticate);

router.get('/', getMyNotifications);
router.put('/read-all', readAllNotifications);
router.put('/:id/read', readNotification);

export default router;
