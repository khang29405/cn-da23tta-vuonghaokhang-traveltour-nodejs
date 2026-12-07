import { Router } from 'express';
import {
  createBooking,
  getMyBookings,
  getMyNextBooking,
  getMyBookingById,
  cancelMyBooking,
} from '../controllers/booking.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Chỉ khách hàng đặt tour; nhân viên và quản trị xử lý đơn ở /api/manage/bookings
const router = Router();
router.use(authenticate, authorize(ROLES.CUSTOMER));

router.post('/', createBooking);
// /me phải đứng trước /:id
router.get('/me', getMyBookings);
router.get('/me/next', getMyNextBooking);
router.get('/:id', getMyBookingById);
router.put('/:id/cancel', cancelMyBooking);

export default router;
