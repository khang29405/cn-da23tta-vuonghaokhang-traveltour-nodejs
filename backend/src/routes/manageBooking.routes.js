import { Router } from 'express';
import {
  getBookings,
  getBookingById,
  confirmBooking,
  cancelBooking,
  completeBooking,
  addPayment,
} from '../controllers/manageBooking.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api/manage/bookings; quản trị viên làm được mọi việc của nhân viên (giả định 4 ở mục 5 kế hoạch)
const router = Router();
router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN));

router.get('/', getBookings);
router.get('/:id', getBookingById);
router.put('/:id/confirm', confirmBooking);
router.put('/:id/cancel', cancelBooking);
router.put('/:id/complete', completeBooking);
router.post('/:id/payments', addPayment);

export default router;
