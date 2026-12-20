const UNIT_ALIAS_MAP = {
  gam: 'g',
  gr: 'g',
  gram: 'g',
  g: 'g',
  kg: 'kg',
  kilogram: 'kg',
  ky: 'kg',
  ml: 'ml',
  l: 'l',
  lit: 'l',
  'lít': 'l',
  'muỗng canh': 'thìa canh',
  'muong canh': 'thìa canh',
  tbsp: 'thìa canh',
  'muỗng cà phê': 'thìa cà phê',
  'muong ca phe': 'thìa cà phê',
  tsp: 'thìa cà phê',
  'trái': 'quả',
  trai: 'quả',
  qua: 'quả',
  cu: 'củ',
  tep: 'tép',
  nhanh: 'nhánh',
  bo: 'bó',
  lat: 'lát',
};

const normalizeIngredientText = (value = '') =>
  String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const normalizeIngredientUnit = (unit = '') => {
  const cleaned = String(unit).toLowerCase().replace(/\s+/g, ' ').trim();
  const folded = normalizeIngredientText(cleaned);
  return UNIT_ALIAS_MAP[cleaned] || UNIT_ALIAS_MAP[folded] || cleaned;
};

/**
 * Cộng dồn nguyên liệu trùng (cùng tên đã chuẩn hóa và cùng đơn vị) bằng Array.prototype.reduce().
 */
export const aggregateShoppingList = (slots = []) => {
  const groupedMap = slots.reduce((acc, slot) => {
    const recipe = slot?.recipe;
    if (!recipe || recipe.status !== 'approved' || !Array.isArray(recipe.ingredients)) {
      return acc;
    }

    return recipe.ingredients.reduce((innerAcc, ing) => {
      const name = String(ing?.name || '').trim();
      const quantity = Number(ing?.quantity) || 0;
      if (!name || quantity <= 0) return innerAcc;

      const searchKey = ing.searchKey || normalizeIngredientText(name);
      const normalizedUnit = ing.normalizedUnit || normalizeIngredientUnit(ing?.unit || '');
      const key = `${searchKey}__${normalizedUnit}`;
      const existing = innerAcc[key];

      if (existing) {
        const nextRecipes = existing.recipes.includes(recipe.title)
          ? existing.recipes
          : [...existing.recipes, recipe.title];
        innerAcc[key] = {
          ...existing,
          totalQuantity: Math.round((existing.totalQuantity + quantity) * 100) / 100,
          occurrences: existing.occurrences + 1,
          recipes: nextRecipes,
        };
      } else {
        innerAcc[key] = {
          key,
          name,
          unit: normalizedUnit || String(ing?.unit || '').trim(),
          totalQuantity: Math.round(quantity * 100) / 100,
          occurrences: 1,
          recipes: recipe.title ? [recipe.title] : [],
        };
      }

      return innerAcc;
    }, acc);
  }, {});

  return Object.values(groupedMap).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
};