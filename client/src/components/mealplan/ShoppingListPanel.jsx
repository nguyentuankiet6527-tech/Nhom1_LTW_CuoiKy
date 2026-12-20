import { useMemo } from 'react';
import { ShoppingCart, Copy, Printer, Check, RotateCcw } from 'lucide-react';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';
import useLocalStorage from '../../hooks/useLocalStorage';
import { formatQuantity } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

const ShoppingListPanel = ({ weekStart, items = [], loading = false }) => {
  const { showToast } = useToast();
  const [checkedMap, setCheckedMap] = useLocalStorage(`shopping_checked_${weekStart}`, {});

  const checkedCount = useMemo(
    () => items.filter((item) => Boolean(checkedMap[item.key])).length,
    [items, checkedMap]
  );

  const toggleItem = (key) => {
    setCheckedMap((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleClearChecked = () => {
    setCheckedMap({});
    showToast('Đã đặt lại trạng thái đã mua', 'info');
  };

  const handleCopy = async () => {
    const lines = items.map(
      (item) =>
        `${checkedMap[item.key] ? '[x]' : '[ ]'} ${item.name}: ${formatQuantity(item.totalQuantity)} ${item.unit}`
    );
    try {
      await navigator.clipboard.writeText(
        `Danh sách đi chợ (tuần ${weekStart})\n${lines.join('\n')}`
      );
      showToast('Đã sao chép danh sách đi chợ', 'success');
    } catch {
      showToast('Không thể sao chép tự động, vui lòng bôi đen để copy', 'error');
    }
  };

  return (
    <section
      aria-labelledby="shopping-list-heading"
      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <div>
            <h2
              id="shopping-list-heading"
              className="text-lg font-bold text-stone-900 dark:text-white"
            >
              Danh sách đi chợ đã gộp
            </h2>
            {items.length > 0 && (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Đã mua {checkedCount}/{items.length} nguyên liệu
              </p>
            )}
          </div>
        </div>

        {items.length > 0 && (
          <div className="no-print flex items-center gap-2">
            {checkedCount > 0 && (
              <Button variant="ghost" size="sm" onClick={handleClearChecked}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Bỏ chọn ({checkedCount})
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Sao chép
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              In danh sách
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Đang tổng hợp nguyên liệu..." />
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-sm text-stone-500 dark:text-slate-400">
          Chưa có nguyên liệu nào. Hãy chọn món vào thực đơn tuần rồi nhấn &quot;Sinh danh sách đi chợ&quot;.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const isChecked = Boolean(checkedMap[item.key]);
            return (
              <li key={item.key}>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                    isChecked
                      ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30'
                      : 'border-stone-200 bg-stone-50/60 hover:bg-stone-100/70 dark:border-slate-700 dark:bg-slate-800/40'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleItem(item.key)}
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      isChecked
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-stone-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                    }`}
                  >
                    {isChecked && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold ${
                        isChecked
                          ? 'text-stone-400 line-through'
                          : 'text-stone-900 dark:text-white'
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="text-sm font-bold text-brand-700 dark:text-brand-500">
                      {formatQuantity(item.totalQuantity)} {item.unit}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-stone-500 dark:text-slate-400">
                      Dùng cho: {(item.recipes || []).join(', ')}
                    </p>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ShoppingListPanel;