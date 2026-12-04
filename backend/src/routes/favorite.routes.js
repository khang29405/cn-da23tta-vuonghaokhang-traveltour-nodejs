import { Router } from 'express';
import { getMyFavorites, addFavorite, removeFavorite } from '../controllers/favorite.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { ROLES } from '../utils/constants.js';

// Gắn tại /api/favorites, chỉ khách hàng
const router = Router();
router.use(authenticate, authorize(ROLES.CUSTOMER));

router.get('/', getMyFavorites);
router.post('/:tourId', addFavorite);
router.delete('/:tourId', removeFavorite);

export default router;
