import { Router } from 'express';
import { getContactRequests, updateContactRequest } from '../controllers/contactRequest.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api/manage/contact-requests; nhân viên và quản trị cùng xử lý như đơn đặt tour
const router = Router();
router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN));

router.get('/', getContactRequests);
router.put('/:id', updateContactRequest);

export default router;
