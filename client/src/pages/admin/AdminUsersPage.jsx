import { useState } from 'react';
import { Search, Users, User, Shield, ShieldOff } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/adminService';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

const ROLE_TABS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'admin', label: 'Quản trị viên' },
  { value: 'member', label: 'Thành viên' },
];

const AdminUsersPage = () => {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [targetUser, setTargetUser] = useState(null);
  const [updating, setUpdating] = useState(false);

  const debouncedSearch = useDebounce(search, 350);

  const { data: res, loading, refetch } = useFetch('/admin/users', {
    params: {
      role: roleFilter,
      q: debouncedSearch.trim() || undefined,
      page,
      limit: 15,
    },
  });

  const users = res?.data || [];
  const pagination = res?.pagination || { page: 1, totalPages: 1, total: 0 };
  const nextRole = targetUser?.role === 'admin' ? 'member' : 'admin';

  const handleConfirmRoleChange = async () => {
    if (!targetUser) return;
    setUpdating(true);
    try {
      const response = await adminService.updateUserRole(targetUser._id, nextRole);
      showToast(response.message || 'Đã cập nhật quyền người dùng', 'success');
      setTargetUser(null);
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setRoleFilter(tab.value);
                setPage(1);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                roleFilter === tab.value
                  ? 'bg-stone-900 text-white dark:bg-brand-600'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên hoặc email..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <span className="shrink-0 text-sm text-stone-500 dark:text-slate-400">
            Tổng: {pagination.total}
          </span>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách người dùng..." />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Chưa có tài khoản người dùng phù hợp"
          description="Khi người dùng đăng ký hoặc đăng nhập lần đầu, tài khoản sẽ xuất hiện tại đây để bạn phân quyền."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[680px] divide-y divide-stone-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Người dùng</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Ngày tham gia</th>
                <th className="px-4 py-3 font-semibold">Vai trò</th>
                <th className="px-4 py-3 text-right font-semibold">Phân quyền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {users.map((item) => {
                const isSelf = item._id === currentUser?._id;
                const locked = item.isPrimaryAdmin || isSelf;
                return (
                  <tr
                    key={item._id}
                    className="hover:bg-stone-50/60 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {item.avatar ? (
                          <img
                            src={item.avatar}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-stone-500 dark:bg-slate-800 dark:text-slate-400">
                            <User className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-stone-900 dark:text-white">
                            {item.name}
                          </p>
                          {isSelf && (
                            <span className="text-xs text-stone-400">Tài khoản hiện tại</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-600 dark:text-slate-300">
                      {item.email}
                    </td>
                    <td className="px-4 py-3 text-stone-500 dark:text-slate-400">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={item.role === 'admin' ? 'brand' : 'default'}>
                          {item.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
                        </Badge>
                        {item.isPrimaryAdmin && <Badge variant="success">Quản trị gốc</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {locked ? (
                        <span className="text-xs text-stone-400">Không thể thay đổi</span>
                      ) : item.role === 'admin' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setTargetUser(item)}
                        >
                          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Chuyển Thành viên
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => setTargetUser(item)}>
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          Cấp quyền Admin
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(targetUser)}
        title={
          nextRole === 'admin'
            ? 'Xác nhận cấp quyền Quản trị viên'
            : 'Xác nhận chuyển về Thành viên'
        }
        message={
          targetUser
            ? nextRole === 'admin'
              ? `Cấp quyền Quản trị viên (Admin) cho "${targetUser.name}" (${targetUser.email})? Người này sẽ có thể duyệt công thức, quản lý bình luận, danh mục và phân quyền.`
              : `Hạ quyền "${targetUser.name}" (${targetUser.email}) về Thành viên thường?`
            : ''
        }
        confirmLabel={nextRole === 'admin' ? 'Cấp quyền Admin' : 'Chuyển Thành viên'}
        variant={nextRole === 'admin' ? 'primary' : 'danger'}
        loading={updating}
        onConfirm={handleConfirmRoleChange}
        onClose={() => setTargetUser(null)}
      />
    </section>
  );
};

export default AdminUsersPage;