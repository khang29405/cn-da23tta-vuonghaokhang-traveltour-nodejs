import { Router } from 'express';
import { getHomeTours, getTourDestinations, getTours, getTourById } from '../controllers/publicTour.controller.js';
import { optionalAuth } from '../middlewares/auth.js';

// Gắn tại /api/tours, ai cũng xem được (chỉ tour đang hiện); khách hàng gửi kèm token thì có thêm da_yeu_thich
const router = Router();
router.use(optionalAuth);

// /home, /destinations phải khai báo trước /:id, nếu không sẽ bị hiểu là mã tour
router.get('/home', getHomeTours);
router.get('/destinations', getTourDestinations);
router.get('/', getTours);
router.get('/:id', getTourById);

export default router;
