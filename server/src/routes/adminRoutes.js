import express from 'express';
import { body } from 'express-validator';
import {
  getAdminRecipes,
  updateRecipeStatus,
  getOverviewStats,
  getAdminUsers,
  updateUserRole,
} from '../controllers/adminController.js';
import { getTopRatedRecipes } from '../controllers/recipeController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/recipes', getAdminRecipes);
router.patch(
  '/recipes/:id/status',
  [
    body('status')
      .isIn(['approved', 'rejected', 'pending'])
      .withMessage('Trạng thái duyệt không hợp lệ'),
    body('rejectionReason')
      .optional()
      .trim()
      .isLength({ max: 300 })
      .withMessage('Lý do từ chối tối đa 300 ký tự'),
  ],
  validateRequest,
  updateRecipeStatus
);

router.get('/users', getAdminUsers);
router.patch(
  '/users/:id/role',
  [
    body('role')
      .isIn(['admin', 'member'])
      .withMessage('Vai trò người dùng không hợp lệ'),
  ],
  validateRequest,
  updateUserRole
);

router.get('/stats/top-rated', getTopRatedRecipes);
router.get('/stats/overview', getOverviewStats);

export default router;