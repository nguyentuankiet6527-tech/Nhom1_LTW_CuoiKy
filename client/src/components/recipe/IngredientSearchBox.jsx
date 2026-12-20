import { useState, useRef } from 'react';
import { Plus, X, Sparkles } from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

const SUGGESTIONS = ['Trứng', 'Cà chua', 'Thịt heo', 'Tỏi', 'Hành lá', 'Thịt gà'];

const IngredientSearchBox = ({ selected = [], onChange, draftValue, onDraftChange }) => {
  const [internalDraft, setInternalDraft] = useState('');
  const inputRef = useRef(null);
  const draft = draftValue !== undefined ? draftValue : internalDraft;

  const updateDraft = (nextValue) => {
    if (draftValue === undefined) {
      setInternalDraft(nextValue);
    }
    onDraftChange?.(nextValue);
  };

  const addIngredient = (raw) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    const exists = selected.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (!exists) {
      onChange([...selected, cleaned]);
    }
    updateDraft('');
    inputRef.current?.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    // Cho phép nhập nhanh nhiều nguyên liệu cách nhau bởi dấu phẩy
    const parts = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = parts.reduce((acc, part) => {
      const exists = acc.some((i) => i.toLowerCase() === part.toLowerCase());
      return exists ? acc : [...acc, part];
    }, selected);
    onChange(merged);
    updateDraft('');
  };

  const handleClearAll = () => {
    onChange([]);
    updateDraft('');
  };

  const removeIngredient = (target) => {
    onChange(selected.filter((item) => item !== target));
  };

  return (
    <section
      aria-label="Tìm món theo nguyên liệu đang có"
      className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-stone-900 dark:text-white">
            Tìm món theo nguyên liệu đang có
          </h2>
        </div>
        {(selected.length > 0 || draft.trim().length > 0) && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            {selected.length > 0 ? `Xóa tất cả (${selected.length})` : 'Xóa nội dung'}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="ingredient-chip-input" className="sr-only">
          Nhập nguyên liệu bạn đang có
        </label>
        <input
          ref={inputRef}
          id="ingredient-chip-input"
          type="text"
          value={draft}
          onChange={(e) => updateDraft(e.target.value)}
          placeholder="Nhập nguyên liệu (VD: trứng, cà chua, hành lá) — tự tìm hoặc nhấn Thêm..."
          className="flex-1 rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 dark:border-emerald-800 dark:bg-slate-900 dark:text-slate-100"
        />
        <Button type="submit" variant="success" disabled={!draft.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Thêm nguyên liệu
        </Button>
      </form>

      {selected.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {selected.map((item) => (
            <Badge key={item} variant="success" className="py-1 pl-3 pr-1.5 text-xs">
              <span>{item}</span>
              <button
                type="button"
                onClick={() => removeIngredient(item)}
                aria-label={`Bỏ nguyên liệu ${item}`}
                className="rounded-full p-0.5 hover:bg-emerald-200 dark:hover:bg-emerald-800"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-stone-600 dark:text-slate-400">
        <span>Gợi ý nhanh:</span>
        {SUGGESTIONS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => addIngredient(item)}
            className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
          >
            + {item}
          </button>
        ))}
      </div>
    </section>
  );
};

export default IngredientSearchBox;