import mongoose from 'mongoose';
import Recipe from '../models/Recipe.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import Category from '../models/Category.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/normalize.js';

export const getAdminRecipes = asyncHandler(async (req, res) => {
  const { status = 'all', q = '', page = '1', limit = '15' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (['pending', 'approved', 'rejected'].includes(status)) {
    filter.status = status;
  }
  if (q && q.trim()) {
    filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
  }

  const [items, total] = await Promise.all([
    Recipe.find(filter)
      .populate('category', 'name slug')
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Recipe.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const updateRecipeStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status, rejectionReason = '' } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const recipe = await Recipe.findById(id);
  if (!recipe) {
    return next(new AppError('Không tìm thấy công thức', 404));
  }

  recipe.status = status;
  recipe.rejectionReason = status === 'rejected' ? String(rejectionReason).trim() : '';
  await recipe.save();

  const updated = await Recipe.findById(recipe._id)
    .populate('category', 'name slug')
    .populate('author', 'name email');

  const labelMap = {
    approved: 'Đã duyệt công thức',
    rejected: 'Đã từ chối công thức',
    pending: 'Đã chuyển công thức về chờ duyệt',
  };

  return res.status(200).json({
    success: true,
    message: labelMap[status] || 'Đã cập nhật trạng thái',
    data: updated,
  });
});

export const getOverviewStats = asyncHandler(async (_req, res) => {
  const [statusAgg, categoryAgg, userCount, reviewCount, hiddenReviewCount, categoryCount] =
    await Promise.all([
      Recipe.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Recipe.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: '$category' },
        {
          $project: {
            _id: 0,
            categoryId: '$category._id',
            name: '$category.name',
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      User.countDocuments(),
      Review.countDocuments(),
      Review.countDocuments({ isHidden: true }),
      Category.countDocuments(),
    ]);

  const recipeByStatus = statusAgg.reduce(
    (acc, cur) => ({ ...acc, [cur._id]: cur.count }),
    { pending: 0, approved: 0, rejected: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      recipeByStatus,
      totalRecipes:
        recipeByStatus.pending + recipeByStatus.approved + recipeByStatus.rejected,
      recipesByCategory: categoryAgg,
      totalUsers: userCount,
      totalReviews: reviewCount,
      hiddenReviews: hiddenReviewCount,
      totalCategories: categoryCount,
    },
  });
});

const getPrimaryAdminEmail = () =>
  (process.env.PRIMARY_ADMIN_EMAIL || 'admin@recipebook.vn').trim().toLowerCase();

const isPrimaryAdminUser = (user) =>
  String(user?.email || '').trim().toLowerCase() === getPrimaryAdminEmail();

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { role = 'all', q = '', page = '1', limit = '15' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (['admin', 'member'].includes(role)) {
    filter.role = role;
  }
  if (q && q.trim()) {
    const regex = { $regex: escapeRegex(q.trim()), $options: 'i' };
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  const data = users.map((u) => ({
    ...u,
    isPrimaryAdmin: isPrimaryAdminUser(u),
  }));

  res.status(200).json({
    success: true,
    data,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const updateUserRole = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã người dùng không hợp lệ', 400));
  }

  const user = await User.findById(id).select('-password');
  if (!user) {
    return next(new AppError('Không tìm thấy tài khoản người dùng', 404));
  }

  if (String(user._id) === String(req.user._id)) {
    return next(new AppError('Không thể tự thay đổi quyền của tài khoản đang đăng nhập', 400));
  }

  if (isPrimaryAdminUser(user)) {
    return next(new AppError('Không thể thay đổi quyền của tài khoản Quản trị gốc', 403));
  }

  user.role = role;
  await user.save();

  return res.status(200).json({
    success: true,
    message:
      role === 'admin'
        ? `Đã cấp quyền Quản trị viên cho ${user.name}`
        : `Đã chuyển ${user.name} về Thành viên`,
    data: {
      ...user.toJSON(),
      isPrimaryAdmin: false,
    },
  });
});
