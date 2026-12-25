import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import categoryRoutes from './category.routes.js';
import tourRoutes from './tour.routes.js';
import adminCategoryRoutes from './adminCategory.routes.js';
import adminTourRoutes from './adminTour.routes.js';
import adminDepartureRoutes from './adminDeparture.routes.js';
import bookingRoutes from './booking.routes.js';
import manageBookingRoutes from './manageBooking.routes.js';
import reviewRoutes from './review.routes.js';
import paymentRoutes from './payment.routes.js';
import adminReviewRoutes from './adminReview.routes.js';
import favoriteRoutes from './favorite.routes.js';
import adminStatisticsRoutes from './adminStatistics.routes.js';
import adminUserRoutes from './adminUser.routes.js';
import profileRoutes from './profile.routes.js';
import contactRequestRoutes from './contactRequest.routes.js';
import manageContactRequestRoutes from './manageContactRequest.routes.js';
import notificationRoutes from './notification.routes.js';

// Gom tất cả route, gắn vào /api trong app.js
const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
// Đứng trước /tours, /bookings: route đánh giá, thanh toán có đường dẫn đầy đủ (/tours/:id/reviews, /bookings/:id/vnpay...)
router.use(reviewRoutes);
router.use(paymentRoutes);
router.use('/categories', categoryRoutes);
router.use('/tours', tourRoutes);
router.use('/bookings', bookingRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/profile', profileRoutes);
router.use('/contact-requests', contactRequestRoutes);
router.use('/notifications', notificationRoutes);
router.use('/manage/bookings', manageBookingRoutes);
router.use('/manage/contact-requests', manageContactRequestRoutes);
router.use('/admin', adminCategoryRoutes);
router.use('/admin', adminDepartureRoutes);
router.use('/admin/tours', adminTourRoutes);
router.use('/admin/reviews', adminReviewRoutes);
router.use('/admin/statistics', adminStatisticsRoutes);
// Đặt cuối vì router gắn ở /admin kiểm tra đăng nhập cho mọi request /admin đi qua nó, để sau thì đỡ đọc CSDL thêm một lần
router.use('/admin', adminUserRoutes);

export default router;
