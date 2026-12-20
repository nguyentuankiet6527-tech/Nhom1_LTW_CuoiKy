import api from './api';

export const adminService = {
  getRecipes: async (params = {}) => {
    const { data } = await api.get('/admin/recipes', { params });
    return data;
  },
  updateRecipeStatus: async (id, payload) => {
    const { data } = await api.patch(`/admin/recipes/${id}/status`, payload);
    return data;
  },
  getUsers: async (params = {}) => {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },
  updateUserRole: async (id, role) => {
    const { data } = await api.patch(`/admin/users/${id}/role`, { role });
    return data;
  },
  getTopRated: async (limit = 10) => {
    const { data } = await api.get('/admin/stats/top-rated', { params: { limit } });
    return data;
  },
  getOverview: async () => {
    const { data } = await api.get('/admin/stats/overview');
    return data;
  },
};