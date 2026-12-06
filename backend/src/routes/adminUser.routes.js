import { Router } from 'express';
import { getCustomers, getStaff, createStaff, lockUser, unlockUser } from '../controllers/adminUser.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api/admin; mọi API quản lý khách hàng, nhân viên nằm chung file này.
// Khóa/mở khóa đi theo mã người dùng (/users/:id) vì dùng chung cho cả khách hàng và nhân viên
const router = Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/customers', getCustomers);
router.get('/staff', getStaff);
router.post('/staff', createStaff);
router.put('/users/:id/lock', lockUser);
router.put('/users/:id/unlock', unlockUser);

export default router;
