import { useState, useEffect, useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ChefHat, SearchX } from 'lucide-react';
import RecipeFilters from '../components/recipe/RecipeFilters';
import IngredientSearchBox from '../components/recipe/IngredientSearchBox';
import RecipeGrid from '../components/recipe/RecipeGrid';
import Pagination from '../components/ui/Pagination';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import useDebounce from '../hooks/useDebounce';
import useFetch from '../hooks/useFetch';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { toggleFavorite } from '../store/slices/favoritesSlice';

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const favoriteIds = useSelector((state) => state.favorites.ids);

  const [searchText, setSearchText] = useState('');
  const [category, setCategory] = useState('');
  const [maxTime, setMaxTime] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [sort, setSort] = useState('newest');
  const [ingredients, setIngredients] = useState([]);
  const [ingredientDraft, setIngredientDraft] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(searchText, 400);
  const debouncedIngredientDraft = useDebounce(ingredientDraft, 400);

  const effectiveIngredients = useMemo(() => {
    const draftParts = debouncedIngredientDraft
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length >= 2);

    return [...ingredients, ...draftParts].reduce((acc, item) => {
      const exists = acc.some((i) => i.toLowerCase() === item.toLowerCase());
      return exists ? acc : [...acc, item];
    }, []);
  }, [ingredients, debouncedIngredientDraft]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, maxTime, difficulty, sort, effectiveIngredients]);

  const { data: categoryRes } = useFetch('/categories');
  const categories = categoryRes?.data || [];

  const queryParams = useMemo(() => {
    const params = { page, limit: 9, sort };
    if (debouncedSearch.trim()) params.q = debouncedSearch.trim();
    if (category) params.category = category;
    if (maxTime) params.maxTime = maxTime;
    if (difficulty) params.difficulty = difficulty;
    if (effectiveIngredients.length > 0) {
      params.ingredients = effectiveIngredients.join(',');
    }
    return params;
  }, [debouncedSearch, category, maxTime, difficulty, sort, effectiveIngredients, page]);

  const { data: recipeRes, loading, error } = useFetch('/recipes', {
    params: queryParams,
    });

  const recipes = recipeRes?.data || [];
  const pagination = recipeRes?.pagination || { page: 1, totalPages: 1, total: 0 };

  const hasActiveFilters = Boolean(
    searchText ||
      category ||
      maxTime ||
      difficulty ||
      ingredients.length > 0 ||
      ingredientDraft.trim() ||
      sort !== 'newest'
  );

  const handleReset = useCallback(() => {
    setSearchText('');
    setCategory('');
    setMaxTime('');
    setDifficulty('');
    setSort('newest');
    setIngredients([]);
    setIngredientDraft('');
    setPage(1);
  }, []);

  const handleToggleFavorite = useCallback(
    async (recipe) => {
      if (!isAuthenticated) {
        showToast('Vui lòng đăng nhập để lưu món yêu thích', 'info');
        navigate('/login');
        return;
      }
      const action = await dispatch(toggleFavorite(recipe));
      if (toggleFavorite.fulfilled.match(action)) {
        showToast(
          action.payload.action === 'added'
            ? `Đã lưu "${recipe.title}" vào yêu thích`
            : `Đã bỏ "${recipe.title}" khỏi yêu thích`,
          'success'
        );
      } else {
        showToast(action.payload || 'Không cập nhật được yêu thích', 'error');
      }
    },
    [dispatch, isAuthenticated, navigate, showToast]
  );

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-amber-500 px-6 py-8 text-white shadow-md sm:px-10 sm:py-10">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
            Cộng đồng chia sẻ công thức nấu ăn
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Hôm nay nấu món gì ngon?
          </h1>
          <p className="mt-2 text-sm text-orange-50 sm:text-base">
            Khám phá hàng loạt công thức chuẩn vị, nhập nguyên liệu đang có trong tủ lạnh để gợi ý món khớp nhất và lập thực đơn đi chợ cả tuần.
          </p>
        </div>
      </section>

      <IngredientSearchBox
        selected={ingredients}
        onChange={setIngredients}
        draftValue={ingredientDraft}
        onDraftChange={setIngredientDraft}
      />

      <RecipeFilters
        searchText={searchText}
        onSearchChange={setSearchText}
        category={category}
        onCategoryChange={setCategory}
        maxTime={maxTime}
        onMaxTimeChange={setMaxTime}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        sort={sort}
        onSortChange={setSort}
        categories={categories}
        onReset={handleReset}
        hasActiveFilters={hasActiveFilters}
      />
      <section aria-label="Danh sách công thức">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-stone-900 dark:text-white">
            {effectiveIngredients.length > 0
              ? `Món phù hợp nhất với nguyên liệu đã chọn (${pagination.total})`
              : `Tất cả công thức (${pagination.total})`}
          </h2>
          {effectiveIngredients.length > 0 && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Sắp xếp ưu tiên món khớp nhiều nguyên liệu nhất
            </span>
          )}
        </div>

        {loading ? (
          <LoadingSpinner label="Đang tải danh sách công thức..." />
        ) : error ? (
          <EmptyState
            icon={SearchX}
            title="Không tải được công thức"
            description={error}
            action={<Button onClick={() => window.location.reload()}>Tải lại trang</Button>}
          />
        ) : recipes.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Không tìm thấy công thức phù hợp"
            description={
              effectiveIngredients.length > 0
                ? `Chưa có công thức khớp với: ${effectiveIngredients.join(', ')}. Hãy thử bớt nguyên liệu hoặc đổi từ khóa.`
                : 'Hãy thử bớt bộ lọc hoặc thay đổi từ khóa nguyên liệu.'
            }
            action={
              hasActiveFilters && (
                <Button variant="outline" onClick={handleReset}>
                  Đặt lại bộ lọc
                </Button>
              )
            }
          />
        ) : (
          <>
            <RecipeGrid
              recipes={recipes}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
            />
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </section>
    </div>
  );
};

export default HomePage;