import { Router } from 'express';
import { createVnpayPayment, vnpayReturn, vnpayIpn } from '../controllers/payment.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api, khai báo đường dẫn đầy đủ (giống review.routes.js) vì chức năng nằm dưới hai tài nguyên: đơn và thanh toán
const router = Router();

router.post('/bookings/:id/vnpay', authenticate, authorize(ROLES.CUSTOMER), createVnpayPayment);
// Không cần đăng nhập: VNPay chuyển trình duyệt về (return) hoặc tự gọi (IPN); kết quả chỉ được tin khi đúng chữ ký
router.get('/payments/vnpay-return', vnpayReturn);
router.get('/payments/vnpay-ipn', vnpayIpn);

export default router;
