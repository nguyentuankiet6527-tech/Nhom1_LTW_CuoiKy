import { NavLink, Outlet } from 'react-router-dom';
import { ClipboardCheck, MessageSquareWarning, Tags, Users, Award } from 'lucide-react';

const ADMIN_LINKS = [
  { to: '/admin/recipes', label: 'Duyệt công thức', icon: ClipboardCheck },
  { to: '/admin/reviews', label: 'Quản lý bình luận', icon: MessageSquareWarning },
  { to: '/admin/categories', label: 'Loại món ăn', icon: Tags },
  { to: '/admin/users', label: 'Phân quyền người dùng', icon: Users },
  { to: '/admin/top-rated', label: 'Đánh giá cao nhất', icon: Award },
];

const AdminLayout = () => (
  <div className="space-y-6">
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">
        Bảng điều khiển Quản trị
      </h1>
      <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
        Duyệt công thức mới, kiểm duyệt bình luận, quản lý danh mục, phân quyền người dùng và xem thống kê món nổi bật.
      </p>
      <nav aria-label="Menu quản trị" className="mt-4 flex flex-wrap gap-2">
        {ADMIN_LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`
            }
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </section>

    <Outlet />
  </div>
);

export default AdminLayout;