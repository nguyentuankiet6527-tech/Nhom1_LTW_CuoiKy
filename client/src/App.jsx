import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Layout from './components/layout/Layout';
import AdminLayout from './components/layout/AdminLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import HomePage from './pages/HomePage';
import RecipeDetailPage from './pages/RecipeDetailPage';
import RecipeFormPage from './pages/RecipeFormPage';
import MyRecipesPage from './pages/MyRecipesPage';
import FavoritesPage from './pages/FavoritesPage';
import MealPlanPage from './pages/MealPlanPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';
import AdminRecipesPage from './pages/admin/AdminRecipesPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminTopRatedPage from './pages/admin/AdminTopRatedPage';
import useAuth from './hooks/useAuth';
import { fetchFavorites, clearFavorites } from './store/slices/favoritesSlice';

const App = () => {
  const { isAuthenticated } = useAuth();
  const dispatch = useDispatch();

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchFavorites());
    } else {
      dispatch(clearFavorites());
    }
  }, [isAuthenticated, dispatch]);

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* Route cần đăng nhập đặt trước route động :id */}
        <Route
          path="recipes/new"
          element={
            <ProtectedRoute>
              <RecipeFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="recipes/:id/edit"
          element={
            <ProtectedRoute>
              <RecipeFormPage />
            </ProtectedRoute>
          }
        />
        <Route path="recipes/:id" element={<RecipeDetailPage />} />

        <Route
          path="my-recipes"
          element={
            <ProtectedRoute>
              <MyRecipesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="favorites"
          element={
            <ProtectedRoute>
              <FavoritesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="meal-plan"
          element={
            <ProtectedRoute>
              <MealPlanPage />
            </ProtectedRoute>
          }
        />

        {/* Nested Routes dành riêng cho Admin */}
        <Route
          path="admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/recipes" replace />} />
          <Route path="recipes" element={<AdminRecipesPage />} />
          <Route path="reviews" element={<AdminReviewsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="top-rated" element={<AdminTopRatedPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default App;