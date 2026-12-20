import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ChefHat, AlertCircle } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { validateLoginForm } from '../utils/validators';

const LoginPage = () => {
  const { isAuthenticated, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateLoginForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    const result = await login({
      email: form.email.trim(),
      password: form.password,
    });
    setSubmitting(false);

    if (result.success) {
      showToast(`Chào mừng ${result.user.name}!`, 'success');
      navigate(from, { replace: true });
    } else {
      setApiError(result.message);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow">
            <ChefHat className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-stone-900 dark:text-white">
            Đăng nhập BếpNhà
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            Lưu món yêu thích, chia sẻ công thức và lập thực đơn cả tuần.
          </p>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="login-email"
            name="email"
            type="email"
            label="Email"
            required
            placeholder="ban@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
          />
          <Input
            id="login-password"
            name="password"
            type="password"
            label="Mật khẩu"
            required
            placeholder="Nhập mật khẩu"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            Đăng nhập
          </Button>
        </form>

        <div className="mt-5 rounded-xl bg-stone-50 p-3 text-xs text-stone-600 dark:bg-slate-800/60 dark:text-slate-300">
          <p className="font-semibold">Tài khoản thử nghiệm (sau khi seed):</p>
          <p className="mt-1">Member: member@recipebook.vn / Password@123</p>
          <p>Admin: admin@recipebook.vn / Password@123</p>
        </div>

        <p className="mt-6 text-center text-sm text-stone-600 dark:text-slate-400">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;