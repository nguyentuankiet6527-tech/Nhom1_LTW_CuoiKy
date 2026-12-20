import { Link } from 'react-router-dom';
import { Plus, X, Clock } from 'lucide-react';
import { formatTime, getImageUrl } from '../../utils/formatters';

const MealSlotCard = ({ mealLabel, recipe = null, onPick, onRemove }) => {
  if (!recipe) {
    return (
      <div className="h-full">
        <button
          type="button"
          onClick={onPick}
          className="no-print flex h-full min-h-[92px] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-2 text-xs text-stone-500 transition-colors hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400 dark:hover:border-brand-600 dark:hover:text-brand-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Chọn {mealLabel.toLowerCase()}</span>
        </button>
        <div className="print-only flex h-full min-h-[70px] items-center justify-center rounded-xl border border-dashed border-stone-300 p-2 text-xs text-stone-400">
          —
        </div>
      </div>
    );
  }

  return (
    <div className="print-avoid-break group relative flex h-full min-h-[92px] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Xóa ${recipe.title} khỏi ${mealLabel}`}
        className="no-print absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-stone-500 shadow hover:bg-red-50 hover:text-red-600 dark:bg-slate-900/90 dark:text-slate-300"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <Link to={`/recipes/${recipe._id}`} className="flex flex-1 flex-col">
        <div className="h-14 overflow-hidden bg-stone-100 dark:bg-slate-800">
          <img
            src={getImageUrl(recipe.imageUrl)}
            alt={recipe.title}
            onError={(e) => {
              e.currentTarget.src = '/images/default-recipe.svg';
            }}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col justify-between p-2">
          <p className="line-clamp-2 text-xs font-semibold text-stone-800 group-hover:text-brand-600 dark:text-slate-100">
            {recipe.title}
          </p>
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-slate-400">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {formatTime(recipe.totalTime)}
          </span>
        </div>
      </Link>
    </div>
  );
};

export default MealSlotCard;