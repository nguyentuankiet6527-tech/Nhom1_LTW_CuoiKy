import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  Clock,
  Users,
  Heart,
  Star,
  Edit2,
  Trash2,
  CalendarPlus,
  ChefHat,
  AlertCircle,
  Minus,
  Plus,
  RotateCcw,
  Play,
} from 'lucide-react';
import { recipeService } from '../services/recipeService';
import { reviewService } from '../services/reviewService';
import { toggleFavorite } from '../store/slices/favoritesSlice';
import { updateMealSlot } from '../store/slices/mealPlanSlice';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Select from '../components/ui/Select';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ReviewSection from '../components/recipe/ReviewSection';
import CookingModeModal from '../components/recipe/CookingModeModal';
import {
  DIFFICULTY_META,
  STATUS_META,
  DAYS_OF_WEEK,
  MEAL_TYPES,
} from '../utils/constants';
import {
  formatTime,
  formatQuantity,
  scaleIngredientQuantity,
  formatDate,
  getImageUrl,
  extractErrorMessage,
  getMondayISO,
} from '../utils/formatters';

const RecipeDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const favoriteIds = useSelector((state) => state.favorites.ids);

  const [recipe, setRecipe] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [planOpen, setPlanOpen] = useState(false);
  const [planDay, setPlanDay] = useState('0');
  const [planMeal, setPlanMeal] = useState('lunch');
  const [planSaving, setPlanSaving] = useState(false);

  const [servings, setServings] = useState(1);
  const [cookingOpen, setCookingOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [recipeRes, reviewRes] = await Promise.all([
        recipeService.getById(id),
        reviewService.getByRecipe(id, isAdmin),
      ]);
      setRecipe(recipeRes.data);
      setServings(Number(recipeRes.data?.servings) || 1);
      setReviews(reviewRes.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const baseServings = Number(recipe?.servings) || 1;
  const isScaled = servings !== baseServings;
  const scaleFactor = Math.round((servings / baseServings) * 100) / 100;

  const scaledIngredients = useMemo(
    () =>
      (recipe?.ingredients || []).map((ing) => ({
        ...ing,
        scaledQuantity: scaleIngredientQuantity(ing.quantity, baseServings, servings),
      })),
    [recipe?.ingredients, baseServings, servings]
  );

  const refreshReviewsAndRating = async () => {
    const [recipeRes, reviewRes] = await Promise.all([
      recipeService.getById(id),
      reviewService.getByRecipe(id, isAdmin),
    ]);
    setRecipe(recipeRes.data);
    setReviews(reviewRes.data || []);
  };

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      showToast('Vui lòng đăng nhập để lưu món yêu thích', 'info');
      navigate('/login');
      return;
    }
    const action = await dispatch(toggleFavorite(recipe));
    if (toggleFavorite.fulfilled.match(action)) {
      showToast(
        action.payload.action === 'added'
          ? 'Đã lưu vào danh sách yêu thích'
          : 'Đã bỏ khỏi danh sách yêu thích',
        'success'
      );
    } else {
      showToast(action.payload || 'Không cập nhật được yêu thích', 'error');
    }
  };

  const handleDeleteRecipe = async () => {
    setDeleting(true);
    try {
      await recipeService.remove(recipe._id);
      showToast('Đã xóa công thức thành công', 'success');
      navigate('/my-recipes');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  const handleCreateReview = async (payload) => {
    setReviewSubmitting(true);
    try {
      await reviewService.create(recipe._id, payload);
      await refreshReviewsAndRating();
      showToast('Đã gửi đánh giá thành công', 'success');
      return true;
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
      return false;
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleUpdateReview = async (reviewId, payload) => {
    setReviewSubmitting(true);
    try {
      await reviewService.update(reviewId, payload);
      await refreshReviewsAndRating();
      showToast('Đã cập nhật đánh giá', 'success');
      return true;
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
      return false;
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await reviewService.remove(reviewId);
      await refreshReviewsAndRating();
      showToast('Đã xóa đánh giá', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddToMealPlan = async (e) => {
    e.preventDefault();
    setPlanSaving(true);
    const action = await dispatch(
      updateMealSlot({
        weekStart: getMondayISO(),
        dayOfWeek: Number(planDay),
        mealType: planMeal,
        recipeId: recipe._id,
      })
    );
    setPlanSaving(false);
    if (updateMealSlot.fulfilled.match(action)) {
      showToast('Đã thêm món vào thực đơn tuần hiện tại', 'success');
      setPlanOpen(false);
    } else {
      showToast(action.payload || 'Không thêm được vào thực đơn', 'error');
    }
  };

  if (loading) {
    return <LoadingSpinner label="Đang tải chi tiết công thức..." fullHeight />;
  }

  if (error || !recipe) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <h1 className="mt-3 text-xl font-bold text-stone-900 dark:text-white">
          Không thể mở công thức
        </h1>
        <p className="mt-2 text-sm text-stone-600 dark:text-slate-400">
          {error || 'Công thức không tồn tại.'}
        </p>
        <Link to="/" className="mt-5 inline-block">
          <Button>Quay về trang chủ</Button>
        </Link>
      </div>
    );
  }

  const isFavorite = favoriteIds.includes(recipe._id);
  const isOwner = user && recipe.author?._id === user._id;
  const canEdit = isOwner || isAdmin;
  const diffMeta = DIFFICULTY_META[recipe.difficulty] || DIFFICULTY_META.easy;
  const statusMeta = STATUS_META[recipe.status] || STATUS_META.approved;

  return (
    <article className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-brand-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại danh sách
        </Link>

        {canEdit && (
          <div className="flex items-center gap-2">
            <Link to={`/recipes/${recipe._id}/edit`}>
              <Button variant="outline" size="sm">
                <Edit2 className="h-4 w-4" aria-hidden="true" />
                Chỉnh sửa
              </Button>
            </Link>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xóa
            </Button>
          </div>
        )}
      </div>

      {recipe.status !== 'approved' && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            recipe.status === 'rejected'
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
              : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
          }`}
        >
          <strong>Trạng thái: {statusMeta.label}.</strong>{' '}
          {recipe.status === 'pending'
            ? 'Công thức đang chờ quản trị viên duyệt trước khi hiển thị công khai.'
            : `Lý do từ chối: ${recipe.rejectionReason || 'Chưa đạt yêu cầu nội dung'}. Bạn có thể chỉnh sửa và lưu lại để gửi duyệt.`}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="aspect-[16/10] bg-stone-100 lg:col-span-6 lg:aspect-auto dark:bg-slate-800">
            <img
              src={getImageUrl(recipe.imageUrl)}
              alt={recipe.title}
              onError={(e) => {
                e.currentTarget.src = '/images/default-recipe.svg';
              }}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-6 lg:col-span-6 lg:p-8">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {recipe.category?.name && (
                  <Badge variant="brand">{recipe.category.name}</Badge>
                )}
                <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                {recipe.status !== 'approved' && (
                  <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                )}
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-white">
                {recipe.title}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-slate-300">
                {recipe.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-stone-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <ChefHat className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {recipe.author?.name || 'Thành viên'}
                </span>
                <span className="text-stone-300 dark:text-slate-700">•</span>
                <span>{formatDate(recipe.createdAt)}</span>
                <span className="text-stone-300 dark:text-slate-700">•</span>
                <span className="inline-flex items-center gap-1 font-semibold text-stone-900 dark:text-white">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {recipe.averageRating > 0 ? recipe.averageRating.toFixed(1) : 'Chưa có'}
                  <span className="font-normal text-stone-400">
                    ({recipe.reviewCount} đánh giá)
                  </span>
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="grid grid-cols-3 gap-3 rounded-2xl bg-stone-50 p-3.5 text-center dark:bg-slate-800/70">
                <div>
                  <p className="text-xs text-stone-500 dark:text-slate-400">Chuẩn bị</p>
                  <p className="mt-0.5 text-sm font-bold text-stone-900 dark:text-white">
                    {formatTime(recipe.prepTime)}
                  </p>
                </div>
                <div className="border-x border-stone-200 dark:border-slate-700">
                  <p className="text-xs text-stone-500 dark:text-slate-400">Nấu</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-stone-900 dark:text-white">
                    <Clock className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    {formatTime(recipe.cookTime)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-stone-500 dark:text-slate-400">Khẩu phần</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-stone-900 dark:text-white">
                    <Users className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    {servings} người
                  </p>
                </div>
              </div>

              {recipe.status === 'approved' && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant={isFavorite ? 'danger' : 'outline'}
                    onClick={handleToggleFavorite}
                    className="flex-1"
                  >
                    <Heart className={`h-4 w-4 ${isFavorite ? 'fill-white' : ''}`} />
                    {isFavorite ? 'Đã yêu thích' : 'Lưu yêu thích'}
                  </Button>
                  <Button
                    onClick={() => {
                      if (!isAuthenticated) {
                        showToast('Vui lòng đăng nhập để lập thực đơn tuần', 'info');
                        navigate('/login');
                        return;
                      }
                      setPlanOpen(true);
                    }}
                    className="flex-1"
                  >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    Thêm vào thực đơn
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-4 lg:p-6 dark:border-slate-800 dark:bg-slate-900 h-fit">
          <h2 className="mb-3 text-xl font-bold text-stone-900 dark:text-white">
            Nguyên liệu ({scaledIngredients.length})
          </h2>

          <div className="mb-4 rounded-xl border border-stone-200 bg-stone-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="recipe-servings-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-slate-200"
              >
                <Users className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                Khẩu phần
              </label>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  disabled={servings <= 1}
                  aria-label="Giảm khẩu phần"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  id="recipe-servings-input"
                  type="number"
                  min="1"
                  max="50"
                  value={servings}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) {
                      setServings(Math.min(50, Math.max(1, val)));
                    }
                  }}
                  className="h-7 w-12 rounded-lg border border-stone-300 bg-white text-center text-sm font-bold text-stone-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.min(50, s + 1))}
                  disabled={servings >= 50}
                  aria-label="Tăng khẩu phần"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500 dark:text-slate-400">
              <span>
                Gốc: {baseServings} người
                {isScaled && (
                  <strong className="ml-1 text-brand-700 dark:text-brand-400">
                    (×{formatQuantity(scaleFactor)})
                  </strong>
                )}
              </span>
              {isScaled && (
                <button
                  type="button"
                  onClick={() => setServings(baseServings)}
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Đặt lại
                </button>
              )}
            </div>
          </div>

          <ul className="divide-y divide-stone-100 dark:divide-slate-800">
            {scaledIngredients.map((ing, idx) => (
              <li
                key={`${ing.name}-${idx}`}
                className="flex items-start justify-between gap-3 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-stone-900 dark:text-white">{ing.name}</p>
                  {ing.note && (
                    <p className="text-xs text-stone-500 dark:text-slate-400">{ing.note}</p>
                  )}
                </div>
                <span
                  className={`shrink-0 font-semibold ${
                    isScaled
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-brand-700 dark:text-brand-500'
                  }`}
                >
                  {formatQuantity(ing.scaledQuantity)} {ing.unit}
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-8 lg:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-stone-900 dark:text-white">
              Cách thực hiện ({recipe.steps?.length || 0} bước)
            </h2>
            {(recipe.steps?.length || 0) > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => setCookingOpen(true)}
                className="no-print"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Chế độ nấu (có hẹn giờ)
              </Button>
            )}
          </div>
          <ol className="space-y-6">
            {(recipe.steps || []).map((step) => (
              <li key={step.order} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {step.order}
                </span>
                <div className="flex-1 space-y-3">
                  <p className="pt-1 text-sm leading-relaxed text-stone-700 sm:text-base dark:text-slate-200">
                    {step.instruction}
                  </p>
                  {step.imageUrl && (
                    <img
                      src={getImageUrl(step.imageUrl)}
                      alt={`Minh họa bước ${step.order}`}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="max-h-64 w-full max-w-md rounded-xl border border-stone-200 object-cover dark:border-slate-700"
                    />
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {recipe.status === 'approved' && (
        <ReviewSection
          reviews={reviews}
          canReview={recipe.status === 'approved'}
          onCreate={handleCreateReview}
          onUpdate={handleUpdateReview}
          onDelete={handleDeleteReview}
          submitting={reviewSubmitting}
        />
      )}

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteRecipe}
        title="Xóa công thức"
        message={`Bạn có chắc muốn xóa công thức "${recipe.title}"? Các đánh giá và lịch ăn liên quan cũng sẽ bị gỡ bỏ.`}
        confirmLabel="Xóa vĩnh viễn"
        loading={deleting}
      />

      <CookingModeModal
        isOpen={cookingOpen}
        onClose={() => setCookingOpen(false)}
        title={recipe.title}
        steps={recipe.steps || []}
        ingredients={scaledIngredients}
        servings={servings}
      />

      <Modal
        isOpen={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Thêm vào thực đơn tuần này"
        size="sm"
      >
        <form onSubmit={handleAddToMealPlan} className="space-y-4">
          <Select
            id="quick-plan-day"
            name="dayOfWeek"
            label="Chọn ngày"
            value={planDay}
            onChange={(e) => setPlanDay(e.target.value)}
            options={DAYS_OF_WEEK.map((d) => ({ value: String(d.index), label: d.label }))}
          />
          <Select
            id="quick-plan-meal"
            name="mealType"
            label="Chọn bữa ăn"
            value={planMeal}
            onChange={(e) => setPlanMeal(e.target.value)}
            options={MEAL_TYPES}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setPlanOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={planSaving}>
              Thêm vào thực đơn
            </Button>
          </div>
        </form>
      </Modal>
    </article>
  );
};

export default RecipeDetailPage;