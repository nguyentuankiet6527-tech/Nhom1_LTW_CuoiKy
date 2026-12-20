export const formatTime = (minutes = 0) => {
  const total = Number(minutes) || 0;
  if (total < 60) return `${total} phút`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatQuantity = (value) => {
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
};

export const scaleIngredientQuantity = (quantity, baseServings, targetServings) => {
  const qty = Number(quantity);
  const base = Number(baseServings);
  const target = Number(targetServings);
  if (Number.isNaN(qty) || qty <= 0) return quantity;
  if (Number.isNaN(base) || base <= 0 || Number.isNaN(target) || target <= 0) {
    return qty;
  }
  return Math.round(((qty * target) / base) * 100) / 100;
};

export const extractStepTimerSeconds = (instruction = '') => {
  if (!instruction || typeof instruction !== 'string') return 0;
  const text = instruction.toLowerCase();
  const rangeOrSingle =
    /(?:(\d+(?:[.,]\d+)?)\s*(?:-|–|đến|to)\s*)?(\d+(?:[.,]\d+)?)\s*(giờ|tiếng|hours?|hrs?|phút|mins?|minutes?|giây|secs?|seconds?)(?![a-zà-ỹ])/i;
  const match = text.match(rangeOrSingle);
  if (!match) return 0;

  const value = parseFloat(match[2].replace(',', '.'));
  if (Number.isNaN(value) || value <= 0) return 0;

  const unit = match[3].toLowerCase();
  if (unit.startsWith('giờ') || unit.startsWith('tiếng') || unit.startsWith('h')) {
    return Math.round(value * 3600);
  }
  if (unit.startsWith('phút') || unit.startsWith('m')) {
    return Math.round(value * 60);
  }
  return Math.round(value);
};

export const formatTimerSeconds = (totalSeconds = 0) => {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

export const getMondayISO = (inputDate) => {
  const date = inputDate ? new Date(`${inputDate}T00:00:00`) : new Date();
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const shiftWeekISO = (weekStartISO, deltaWeeks) => {
  const date = new Date(`${weekStartISO}T00:00:00`);
  date.setDate(date.getDate() + deltaWeeks * 7);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getWeekRangeLabel = (weekStartISO) => {
  const start = new Date(`${weekStartISO}T00:00:00`);
  const end = new Date(`${weekStartISO}T00:00:00`);
  end.setDate(end.getDate() + 6);
  const fmt = (dt) =>
    `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
  return `${fmt(start)} – ${fmt(end)}/${end.getFullYear()}`;
};

export const getDayDateLabel = (weekStartISO, dayOffset) => {
  const dt = new Date(`${weekStartISO}T00:00:00`);
  dt.setDate(dt.getDate() + dayOffset);
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
};

export const getImageUrl = (url) => {
  if (!url) return '/images/default-recipe.svg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const apiBase = import.meta.env.VITE_API_URL || '';
  if (url.startsWith('/uploads/') && apiBase.startsWith('http')) {
    const origin = apiBase.replace(/\/api\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
};

export const extractErrorMessage = (error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') =>
  error?.response?.data?.message || error?.message || fallback;