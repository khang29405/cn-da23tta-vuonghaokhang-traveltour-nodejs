import { Router } from 'express';
import { getRevenueByMonth, getRevenueByTour, getOverview } from '../controllers/statistics.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api/admin/statistics; chỉ quản trị viên, nhân viên không xem doanh thu
const router = Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/revenue-by-month', getRevenueByMonth);
router.get('/revenue-by-tour', getRevenueByTour);
router.get('/overview', getOverview);

export default router;
