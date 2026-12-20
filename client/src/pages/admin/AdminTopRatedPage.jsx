import { Link } from 'react-router-dom';
import { Award, Star, BookOpen, Users, MessageSquare, Tags } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Badge from '../../components/ui/Badge';
import { DIFFICULTY_META } from '../../utils/constants';
import { formatTime, getImageUrl } from '../../utils/formatters';

const AdminTopRatedPage = () => {
  const { data: overviewRes, loading: ovLoading } = useFetch('/admin/stats/overview');
  const { data: topRes, loading: topLoading } = useFetch('/admin/stats/top-rated', {
    params: { limit: 10 },
  });

  if (ovLoading || topLoading) {
    return <LoadingSpinner label="Đang tải thống kê món ăn..." />;
  }

  const overview = overviewRes?.data || {};
  const topRecipes = topRes?.data || [];

  const cards = [
    {
      label: 'Công thức đã duyệt',
      value: overview.recipeByStatus?.approved ?? 0,
      icon: BookOpen,
      color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Đang chờ duyệt',
      value: overview.recipeByStatus?.pending ?? 0,
      icon: Award,
      color: 'text-amber-600 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      label: 'Thành viên',
      value: overview.totalUsers ?? 0,
      icon: Users,
      color: 'text-sky-600 bg-sky-100 dark:bg-sky-950/60 dark:text-sky-400',
    },
    {
      label: 'Bình luận (ẩn)',
      value: `${overview.totalReviews ?? 0} (${overview.hiddenReviews ?? 0})`,
      icon: MessageSquare,
      color: 'text-brand-600 bg-brand-100 dark:bg-brand-950/60 dark:text-brand-400',
    },
    {
      label: 'Loại món ăn',
      value: overview.totalCategories ?? 0,
      icon: Tags,
      color: 'text-purple-600 bg-purple-100 dark:bg-purple-950/60 dark:text-purple-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-2xl font-extrabold text-stone-900 dark:text-white">{value}</p>
            <p className="text-xs text-stone-500 dark:text-slate-400">{label}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" aria-hidden="true" />
          <h2 className="text-xl font-bold text-stone-900 dark:text-white">
            Top món ăn được đánh giá cao nhất
          </h2>
        </div>

        <ol className="space-y-3">
          {topRecipes.map((recipe, index) => {
            const diffMeta = DIFFICULTY_META[recipe.difficulty] || DIFFICULTY_META.easy;
            const barWidth = Math.max(0, Math.min(100, (recipe.averageRating / 5) * 100));
            return (
              <li
                key={recipe._id}
                className="flex flex-col gap-3 rounded-xl border border-stone-200 p-3 sm:flex-row sm:items-center dark:border-slate-800"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                    index === 0
                      ? 'bg-amber-400 text-stone-900'
                      : index === 1
                        ? 'bg-stone-300 text-stone-900'
                        : index === 2
                          ? 'bg-orange-300 text-stone-900'
                          : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {index + 1}
                </span>

                <img
                  src={getImageUrl(recipe.imageUrl)}
                  alt={recipe.title}
                  className="h-14 w-20 rounded-lg object-cover shrink-0"
                />

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/recipes/${recipe._id}`}
                      className="truncate font-bold text-stone-900 hover:text-brand-600 dark:text-white"
                    >
                      {recipe.title}
                    </Link>
                    {recipe.category?.name && (
                      <Badge variant="brand">{recipe.category.name}</Badge>
                    )}
                    <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                  </div>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    Tác giả: {recipe.author?.name || '—'} • {formatTime(recipe.totalTime)}
                  </p>
                  <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="inline-flex items-center gap-1 text-lg font-extrabold text-stone-900 dark:text-white">
                    <Star className="h-5 w-5 fill-amber-400 text-amber-400" aria-hidden="true" />
                    {recipe.averageRating.toFixed(2)}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    {recipe.reviewCount} lượt đánh giá
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
};

export default AdminTopRatedPage;