import { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Timer,
  Check,
  Bell,
  ListChecks,
} from 'lucide-react';
import Button from '../ui/Button';
import {
  extractStepTimerSeconds,
  formatTimerSeconds,
  formatQuantity,
  getImageUrl,
} from '../../utils/formatters';

const playTimerChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18);
      gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.18);
      osc.stop(ctx.currentTime + idx * 0.18 + 0.46);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1400);
  } catch {
    // Trình duyệt chặn autoplay hoặc không hỗ trợ Web Audio API
  }
};

const CookingModeModal = ({
  isOpen,
  onClose,
  title,
  steps = [],
  ingredients = [],
  servings = 1,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [completedMap, setCompletedMap] = useState({});
  const [showIngredients, setShowIngredients] = useState(false);

  const [durationSeconds, setDurationSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('5');

  const intervalRef = useRef(null);
  const totalSteps = steps.length;
  const currentStep = steps[stepIndex] || null;
  const detectedSeconds = currentStep
    ? extractStepTimerSeconds(currentStep.instruction)
    : 0;

  const stopTimerInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const applyTimerDuration = useCallback(
    (seconds) => {
      stopTimerInterval();
      const safe = Math.max(0, Math.floor(seconds));
      setDurationSeconds(safe);
      setRemainingSeconds(safe);
      setIsRunning(false);
      setTimerDone(false);
    },
    [stopTimerInterval]
  );

  // Reset khi mở modal
  useEffect(() => {
    if (!isOpen) {
      stopTimerInterval();
      return undefined;
    }

    setStepIndex(0);
    setCompletedMap({});
    setShowIngredients(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      stopTimerInterval();
    };
  }, [isOpen, stopTimerInterval]);

  // Tự gợi ý thời gian hẹn giờ theo nội dung bước hiện tại
  useEffect(() => {
    if (!isOpen || !currentStep) return;
    const autoSec = extractStepTimerSeconds(currentStep.instruction);
    applyTimerDuration(autoSec);
    if (autoSec > 0) {
      setCustomMinutes(String(Math.max(1, Math.round((autoSec / 60) * 10) / 10)));
    }
  }, [isOpen, stepIndex, currentStep, applyTimerDuration]);

  // Đếm ngược
  useEffect(() => {
    if (!isRunning) {
      stopTimerInterval();
      return undefined;
    }

    intervalRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          stopTimerInterval();
          setIsRunning(false);
          setTimerDone(true);
          playTimerChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => stopTimerInterval();
  }, [isRunning, stopTimerInterval]);

  // Phím tắt Esc, mũi tên trái/phải
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && stepIndex < totalSteps - 1) {
        setStepIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setStepIndex((i) => i - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, stepIndex, totalSteps, onClose]);

  if (!isOpen || totalSteps === 0) return null;

  const isCompleted = Boolean(completedMap[stepIndex]);
  const completedCount = Object.values(completedMap).filter(Boolean).length;
  const stepProgress = Math.round(((stepIndex + 1) / totalSteps) * 100);
  const timerProgress =
    durationSeconds > 0
      ? Math.round(((durationSeconds - remainingSeconds) / durationSeconds) * 100)
      : 0;

  const toggleComplete = () => {
    setCompletedMap((prev) => ({
      ...prev,
      [stepIndex]: !prev[stepIndex],
    }));
  };

  const handleTogglePlay = () => {
    if (remainingSeconds <= 0) {
      if (durationSeconds > 0) {
        setRemainingSeconds(durationSeconds);
        setTimerDone(false);
        setIsRunning(true);
      }
      return;
    }
    setTimerDone(false);
    setIsRunning((prev) => !prev);
  };

  const handleAddPreset = (extraMinutes) => {
    const added = extraMinutes * 60;
    setTimerDone(false);
    setDurationSeconds((prev) => Math.max(prev, remainingSeconds) + added);
    setRemainingSeconds((prev) => prev + added);
  };

  const handleSetCustomTimer = (e) => {
    e.preventDefault();
    const mins = parseFloat(String(customMinutes).replace(',', '.'));
    if (Number.isNaN(mins) || mins <= 0) return;
    applyTimerDuration(Math.min(mins, 180) * 60);
  };

  const handleFinish = () => {
    setCompletedMap((prev) => ({ ...prev, [stepIndex]: true }));
    stopTimerInterval();
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex flex-col bg-stone-50 text-stone-900 dark:bg-slate-950 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cooking-mode-title"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Chế độ nấu từng bước
          </p>
          <h2
            id="cooking-mode-title"
            className="truncate text-base font-bold sm:text-lg dark:text-white"
          >
            {title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant={showIngredients ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setShowIngredients((prev) => !prev)}
          >
            <ListChecks className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Nguyên liệu ({servings} người)</span>
          </Button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Thoát chế độ nấu"
            className="rounded-xl p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Progress bar */}
      <div className="h-1.5 w-full bg-stone-200 dark:bg-slate-800">
        <div
          className="h-full bg-brand-600 transition-all duration-300"
          style={{ width: `${stepProgress}%` }}
        />
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-lg font-extrabold text-white">
                  {currentStep.order || stepIndex + 1}
                </span>
                <div>
                  <p className="text-sm font-bold text-stone-900 dark:text-white">
                    Bước {stepIndex + 1} / {totalSteps}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    Đã hoàn thành {completedCount}/{totalSteps} bước
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleComplete}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isCompleted
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {isCompleted ? 'Đã xong bước này' : 'Đánh dấu hoàn thành'}
              </button>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xl font-medium leading-relaxed text-stone-800 sm:text-2xl dark:text-slate-100">
                {currentStep.instruction}
              </p>

              {currentStep.imageUrl && (
                <img
                  src={getImageUrl(currentStep.imageUrl)}
                  alt={`Minh họa bước ${stepIndex + 1}`}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="mt-6 max-h-72 w-full rounded-2xl border border-stone-200 object-cover dark:border-slate-700"
                />
              )}
            </div>

            {/* Timer panel */}
            <section
              aria-label="Bộ hẹn giờ cho bước nấu"
              className={`rounded-3xl border p-5 shadow-sm transition-colors sm:p-6 ${
                timerDone
                  ? 'animate-pulse border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950/40'
                  : 'border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-stone-800 dark:text-white">
                  <Timer className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  Hẹn giờ bước {stepIndex + 1}
                </h3>
                {detectedSeconds > 0 && (
                  <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                    Tự nhận diện: {formatTimerSeconds(detectedSeconds)}
                  </span>
                )}
              </div>

              {timerDone && (
                <div
                  role="alert"
                  className="mt-3 flex items-center gap-2 rounded-xl bg-amber-100 px-4 py-2.5 text-sm font-bold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200"
                >
                  <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Hết giờ rồi! Kiểm tra món ăn trước khi sang bước tiếp theo.
                </div>
              )}

              <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
                <div className="text-center sm:text-left">
                  <p className="font-mono text-5xl font-extrabold tracking-tight text-stone-900 sm:text-6xl dark:text-white">
                    {formatTimerSeconds(remainingSeconds)}
                  </p>
                  {durationSeconds > 0 && (
                    <div className="mt-2 h-2 w-48 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                      <div
                        className="h-full bg-brand-600 transition-all duration-500"
                        style={{ width: `${timerProgress}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    onClick={handleTogglePlay}
                    disabled={remainingSeconds <= 0 && durationSeconds <= 0}
                  >
                    {isRunning ? (
                      <>
                        <Pause className="h-4 w-4" aria-hidden="true" />
                        Tạm dừng
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        {remainingSeconds > 0 && remainingSeconds < durationSeconds
                          ? 'Tiếp tục'
                          : 'Bắt đầu'}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => applyTimerDuration(durationSeconds)}
                    disabled={durationSeconds <= 0}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Đặt lại
                  </Button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-stone-500 dark:text-slate-400">Cộng nhanh:</span>
                  {[1, 5, 10].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => handleAddPreset(min)}
                      className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      +{min}p
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSetCustomTimer} className="flex items-center gap-2">
                  <label htmlFor="cooking-custom-minutes" className="text-xs text-stone-500 dark:text-slate-400">
                    Đặt (phút):
                  </label>
                  <input
                    id="cooking-custom-minutes"
                    type="number"
                    min="0.5"
                    max="180"
                    step="0.5"
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <Button type="submit" variant="outline" size="sm">
                    Đặt giờ
                  </Button>
                </form>
              </div>
            </section>
          </div>
        </main>

        {/* Ingredients drawer */}
        {showIngredients && (
          <aside className="w-72 shrink-0 overflow-y-auto border-l border-stone-200 bg-white p-4 sm:w-80 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                Nguyên liệu ({servings} người)
              </h3>
              <button
                type="button"
                onClick={() => setShowIngredients(false)}
                aria-label="Đóng danh sách nguyên liệu"
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="divide-y divide-stone-100 dark:divide-slate-800">
              {ingredients.map((ing, idx) => (
                <li
                  key={`${ing.name}-${idx}`}
                  className="flex items-start justify-between gap-2 py-2 text-xs sm:text-sm"
                >
                  <span className="font-medium text-stone-800 dark:text-slate-200">
                    {ing.name}
                  </span>
                  <span className="shrink-0 font-bold text-brand-700 dark:text-brand-400">
                    {formatQuantity(ing.scaledQuantity ?? ing.quantity)} {ing.unit}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {/* Footer navigation */}
      <footer className="flex items-center justify-between gap-3 border-t border-stone-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <Button
          type="button"
          variant="outline"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Bước trước
        </Button>

        <div className="hidden items-center gap-1.5 sm:flex">
          {steps.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Chuyển đến bước ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-7 bg-brand-600'
                  : completedMap[idx]
                    ? 'w-2.5 bg-emerald-500'
                    : 'w-2.5 bg-stone-300 hover:bg-stone-400 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {stepIndex < totalSteps - 1 ? (
          <Button
            type="button"
            onClick={() => {
              setCompletedMap((prev) => ({ ...prev, [stepIndex]: true }));
              setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
            }}
          >
            Bước tiếp
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button type="button" variant="success" onClick={handleFinish}>
            <Check className="h-4 w-4" aria-hidden="true" />
            Hoàn tất nấu
          </Button>
        )}
      </footer>
    </div>
  );
};

export default CookingModeModal;