import mongoose from 'mongoose';
import MealPlan from '../models/MealPlan.js';
import Recipe from '../models/Recipe.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getMondayISO } from '../utils/normalize.js';

const populateMealPlan = async (planId) =>
  MealPlan.findById(planId)
    .populate({
      path: 'slots.recipe',
      select: 'title imageUrl totalTime servings difficulty category status ingredients',
      populate: { path: 'category', select: 'name slug' },
    })
    .lean();

export const getMealPlan = asyncHandler(async (req, res) => {
  const weekStart = getMondayISO(req.query.weekStart);
  const plan = await MealPlan.findOne({ user: req.user._id, weekStart })
    .populate({
      path: 'slots.recipe',
      select: 'title imageUrl totalTime servings difficulty category status ingredients',
      populate: { path: 'category', select: 'name slug' },
    })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      weekStart,
      slots: (plan?.slots || []).filter((s) => s.recipe),
    },
  });
});

export const setMealSlot = asyncHandler(async (req, res, next) => {
  const weekStart = getMondayISO(req.body.weekStart);
  const dayOfWeek = Number(req.body.dayOfWeek);
  const { mealType, recipeId } = req.body;

  if (recipeId) {
    if (!mongoose.isValidObjectId(recipeId)) {
      return next(new AppError('Mã công thức không hợp lệ', 400));
    }
    const recipe = await Recipe.findById(recipeId);
    if (!recipe || recipe.status !== 'approved') {
      return next(new AppError('Chỉ có thể thêm công thức đã duyệt vào thực đơn', 404));
    }
  }

  let plan = await MealPlan.findOne({ user: req.user._id, weekStart });
  if (!plan) {
    plan = new MealPlan({
      user: req.user._id,
      weekStart,
      slots: [],
    });
  }

  const remainingSlots = plan.slots.filter(
    (slot) => !(slot.dayOfWeek === dayOfWeek && slot.mealType === mealType)
  );

  plan.slots = recipeId
    ? [...remainingSlots, { dayOfWeek, mealType, recipe: recipeId }]
    : remainingSlots;

  await plan.save();
  const populated = await populateMealPlan(plan._id);

  return res.status(200).json({
    success: true,
    message: recipeId ? 'Đã cập nhật bữa ăn' : 'Đã xóa món khỏi bữa ăn',
    data: {
      weekStart: populated.weekStart,
      slots: populated.slots.filter((s) => s.recipe),
    },
  });
});

export const getShoppingList = asyncHandler(async (req, res) => {
  const weekStart = getMondayISO(req.query.weekStart);

  // Aggregation Pipeline gộp nguyên liệu trùng tên & đơn vị trên toàn thực đơn tuần
  const items = await MealPlan.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(req.user._id),
        weekStart,
      },
    },
    { $unwind: '$slots' },
    {
      $lookup: {
        from: 'recipes',
        localField: 'slots.recipe',
        foreignField: '_id',
        as: 'recipeDoc',
      },
    },
    { $unwind: '$recipeDoc' },
    { $match: { 'recipeDoc.status': 'approved' } },
    { $unwind: '$recipeDoc.ingredients' },
    {
      $group: {
        _id: {
          searchKey: '$recipeDoc.ingredients.searchKey',
          normalizedUnit: '$recipeDoc.ingredients.normalizedUnit',
        },
        name: { $first: '$recipeDoc.ingredients.name' },
        unit: {
          $first: {
            $ifNull: [
              '$recipeDoc.ingredients.normalizedUnit',
              '$recipeDoc.ingredients.unit',
            ],
          },
        },
        totalQuantity: { $sum: '$recipeDoc.ingredients.quantity' },
        occurrences: { $sum: 1 },
        recipes: { $addToSet: '$recipeDoc.title' },
      },
    },
    {
      $project: {
        _id: 0,
        key: { $concat: ['$_id.searchKey', '__', '$_id.normalizedUnit'] },
        name: 1,
        unit: 1,
        totalQuantity: { $round: ['$totalQuantity', 2] },
        occurrences: 1,
        recipes: 1,
      },
    },
    { $sort: { name: 1 } },
  ]);

  res.status(200).json({
    success: true,
    data: {
      weekStart,
      totalItems: items.length,
      items,
    },
  });
});

export const clearMealPlan = asyncHandler(async (req, res) => {
  const weekStart = getMondayISO(req.query.weekStart);

  await MealPlan.findOneAndUpdate(
    { user: req.user._id, weekStart },
    { $set: { slots: [] } }
  );

  res.status(200).json({
    success: true,
    message: 'Đã xóa toàn bộ thực đơn tuần này',
    data: {
      weekStart,
      slots: [],
    },
  });
});