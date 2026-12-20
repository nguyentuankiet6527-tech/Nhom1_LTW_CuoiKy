import { useState, useRef } from 'react';
import { Upload, AlertCircle } from 'lucide-react';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import Button from '../ui/Button';
import DynamicIngredientsInput, {
  createEmptyIngredient,
} from './DynamicIngredientsInput';
import DynamicStepsInput, { createEmptyStep } from './DynamicStepsInput';
import { DIFFICULTY_OPTIONS } from '../../utils/constants';
import { validateRecipeForm } from '../../utils/validators';
import { uploadService } from '../../services/uploadService';
import { extractErrorMessage, getImageUrl } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

const buildInitialState = (initialData) => {
  if (!initialData) {
    return {
      title: '',
      description: '',
      imageUrl: '',
      category: '',
      prepTime: '15',
      cookTime: '20',
      servings: '2',
      difficulty: 'easy',
      ingredients: [createEmptyIngredient()],
      steps: [createEmptyStep()],
    };
  }

  return {
    title: initialData.title || '',
    description: initialData.description || '',
    imageUrl: initialData.imageUrl || '',
    category: initialData.category?._id || initialData.category || '',
    prepTime: String(initialData.prepTime ?? 10),
    cookTime: String(initialData.cookTime ?? 20),
    servings: String(initialData.servings ?? 2),
    difficulty: initialData.difficulty || 'easy',
    ingredients: (initialData.ingredients || []).map((item, idx) => ({
      _uid: `init-ing-${idx}-${Date.now()}`,
      name: item.name || '',
      quantity: String(item.quantity ?? ''),
      unit: item.unit || 'g',
      note: item.note || '',
    })),
    steps: (initialData.steps || []).map((step, idx) => ({
      _uid: `init-step-${idx}-${Date.now()}`,
      instruction: step.instruction || '',
      imageUrl: step.imageUrl || '',
    })),
  };
};

const RecipeForm = ({
  initialData = null,
  categories = [],
  onSubmit,
  submitting = false,
  submitLabel = 'Lưu công thức',
  onCancel,
}) => {
  const { showToast } = useToast();
  const [form, setForm] = useState(() => buildInitialState(initialData));
  const [errors, setErrors] = useState({});
  const [uploadingCover, setUploadingCover] = useState(false);
  const errorBannerRef = useRef(null);

  const categoryOptions = categories.map((cat) => ({
    value: cat._id,
    label: cat.name,
  }));

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const res = await uploadService.uploadImage(file);
      handleFieldChange('imageUrl', res.data.url);
      showToast('Đã tải ảnh đại diện món ăn', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateRecipeForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim() || '/images/default-recipe.svg',
      category: form.category,
      prepTime: Number(form.prepTime),
      cookTime: Number(form.cookTime),
      servings: Number(form.servings),
      difficulty: form.difficulty,
      ingredients: form.ingredients.map(({ name, quantity, unit, note }) => ({
        name: name.trim(),
        quantity: Number(quantity),
        unit: unit.trim(),
        note: note?.trim() || '',
      })),
      steps: form.steps.map(({ instruction, imageUrl }, index) => ({
        order: index + 1,
        instruction: instruction.trim(),
        imageUrl: imageUrl?.trim() || '',
      })),
    };

    await onSubmit(payload);
  };

  const hasErrors = Object.values(errors).some((val) =>
  Array.isArray(val) ? val.some((item) => item && Object.keys(item).length > 0) : Boolean(val)
);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {hasErrors && (
        <div
          ref={errorBannerRef}
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>Vui lòng kiểm tra lại các trường thông tin còn thiếu hoặc chưa hợp lệ.</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Input
            id="recipe-title"
            name="title"
            label="Tên món ăn"
            required
            placeholder="VD: Cá hồi áp chảo sốt bơ tỏi"
            value={form.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            error={errors.title}
          />
        </div>

        <div className="md:col-span-2">
          <Textarea
            id="recipe-description"
            name="description"
            label="Mô tả ngắn"
            required
            rows={3}
            placeholder="Giới thiệu hương vị, điểm đặc biệt của món ăn..."
            value={form.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            error={errors.description}
          />
        </div>

        <Select
          id="recipe-category"
          name="category"
          label="Loại món"
          required
          placeholder="Chọn loại món"
          options={categoryOptions}
          value={form.category}
          onChange={(e) => handleFieldChange('category', e.target.value)}
          error={errors.category}
        />

        <Select
          id="recipe-difficulty"
          name="difficulty"
          label="Độ khó"
          required
          options={DIFFICULTY_OPTIONS}
          value={form.difficulty}
          onChange={(e) => handleFieldChange('difficulty', e.target.value)}
        />

        <div className="grid grid-cols-3 gap-3 md:col-span-2">
          <Input
            id="recipe-prepTime"
            name="prepTime"
            type="number"
            min="0"
            label="Chuẩn bị (phút)"
            required
            value={form.prepTime}
            onChange={(e) => handleFieldChange('prepTime', e.target.value)}
            error={errors.prepTime}
          />
          <Input
            id="recipe-cookTime"
            name="cookTime"
            type="number"
            min="1"
            label="Nấu (phút)"
            required
            value={form.cookTime}
            onChange={(e) => handleFieldChange('cookTime', e.target.value)}
            error={errors.cookTime}
          />
          <Input
            id="recipe-servings"
            name="servings"
            type="number"
            min="1"
            max="50"
            label="Khẩu phần"
            required
            value={form.servings}
            onChange={(e) => handleFieldChange('servings', e.target.value)}
            error={errors.servings}
          />
        </div>

        <div className="md:col-span-2 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                id="recipe-imageUrl"
                name="imageUrl"
                label="Ảnh đại diện món ăn (URL hoặc tải ảnh)"
                placeholder="/images/pho-bo.svg hoặc https://..."
                value={form.imageUrl}
                onChange={(e) => handleFieldChange('imageUrl', e.target.value)}
              />
            </div>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {uploadingCover ? 'Đang tải...' : 'Tải ảnh từ máy'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={uploadingCover}
                onChange={(e) => handleCoverUpload(e.target.files?.[0])}
              />
            </label>
          </div>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Hỗ trợ JPG, PNG, WEBP hoặc GIF, dung lượng tối đa 5MB.
          </p>
          {form.imageUrl && (
            <img
              src={getImageUrl(form.imageUrl)}
              alt="Xem trước ảnh món ăn"
              onError={(e) => {
                e.currentTarget.src = '/images/default-recipe.svg';
              }}
              className="h-44 w-full max-w-sm rounded-xl border border-stone-200 object-cover dark:border-slate-700"
            />
          )}
        </div>
      </div>

      <div className="border-t border-stone-200 pt-6 dark:border-slate-800">
        <DynamicIngredientsInput
          items={form.ingredients}
          onChange={(next) => {
            setForm((prev) => ({ ...prev, ingredients: next }));
            setErrors((prev) => ({ ...prev, ingredients: '', ingredientItems: [] }));
          }}
          errors={errors.ingredientItems || []}
          listError={errors.ingredients}
        />
      </div>

      <div className="border-t border-stone-200 pt-6 dark:border-slate-800">
        <DynamicStepsInput
          items={form.steps}
          onChange={(next) => {
            setForm((prev) => ({ ...prev, steps: next }));
            setErrors((prev) => ({ ...prev, steps: '', stepItems: [] }));
          }}
          errors={errors.stepItems || []}
          listError={errors.steps}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-200 pt-6 dark:border-slate-800">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            Hủy
          </Button>
        )}
        <Button type="submit" size="lg" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};

export default RecipeForm;