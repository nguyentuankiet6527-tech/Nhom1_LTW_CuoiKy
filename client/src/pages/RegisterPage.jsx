import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChefHat, AlertCircle } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { validateRegisterForm } from '../utils/validators';

const RegisterPage = () => {
  const { isAuthenticated, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateRegisterForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    const result = await register({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
    });
    setSubmitting(false);

    if (result.success) {
      showToast('Đăng ký tài khoản thành công!', 'success');
      navigate('/');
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
            Tạo tài khoản mới
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            Tham gia cộng đồng chia sẻ công thức nấu ăn BếpNhà.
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
            id="reg-name"
            name="name"
            label="Họ và tên"
            required
            placeholder="Nguyễn Văn A"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
          />
          <Input
            id="reg-email"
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
            id="reg-password"
            name="password"
            type="password"
            label="Mật khẩu"
            required
            placeholder="Ít nhất 6 ký tự"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />
          <Input
            id="reg-confirm"
            name="confirmPassword"
            type="password"
            label="Xác nhận mật khẩu"
            required
            placeholder="Nhập lại mật khẩu"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
          />
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            Đăng ký tài khoản
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-600 dark:text-slate-400">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;