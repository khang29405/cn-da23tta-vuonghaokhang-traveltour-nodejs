import { Router } from 'express';
import { createContactRequest } from '../controllers/contactRequest.controller.js';
import { optionalAuth } from '../middlewares/auth.js';

// Gắn tại /api/contact-requests; không bắt buộc đăng nhập, có token khách hàng thì gắn yêu cầu với tài khoản
const router = Router();

router.post('/', optionalAuth, createContactRequest);

export default router;
