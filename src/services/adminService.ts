import apiClient from '../api/client';

export const adminService = {
  getDashboard: async (days = 180) => {
    const res = await apiClient.get('/admin-panel/dashboard/', { params: { days } });
    return res.data;
  },

  listShelters: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/shelters/', { params });
    return res.data;
  },

  getShelter: async (id: string) => {
    const res = await apiClient.get(`/admin-panel/shelters/${id}/`);
    return res.data;
  },

  createShelter: async (data: Record<string, any>) => {
    const res = await apiClient.post('/admin-panel/shelters/', data);
    return res.data;
  },

  updateShelter: async (id: string, data: Record<string, any>) => {
    const res = await apiClient.patch(`/admin-panel/shelters/${id}/`, data);
    return res.data;
  },

  shelterAction: async (id: string, action: string, reason = '') => {
    const res = await apiClient.post(`/admin-panel/shelters/${id}/action/`, { action, reason });
    return res.data;
  },

  listShelterAdmins: async (shelterId: string) => {
    const res = await apiClient.get(`/admin-panel/shelters/${shelterId}/administrators/`);
    return res.data;
  },

  assignOrCreateShelterAdmin: async (shelterId: string, payload: Record<string, any>) => {
    const res = await apiClient.post(`/admin-panel/shelters/${shelterId}/administrators/`, payload);
    return res.data;
  },

  removeShelterAdmin: async (shelterId: string, userId: string) => {
    const res = await apiClient.delete(`/admin-panel/shelters/${shelterId}/administrators/${userId}/`);
    return res.data;
  },

  listUsers: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/users/', { params });
    return res.data;
  },

  updateUser: async (userId: string, data: { is_active?: boolean }) => {
    const res = await apiClient.patch(`/admin-panel/users/${userId}/`, data);
    return res.data;
  },

  resetUserPassword: async (userId: string) => {
    const res = await apiClient.post(`/admin-panel/users/${userId}/reset-password/`);
    return res.data;
  },

  listAnimals: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/animals/', { params });
    return res.data;
  },

  getAnimal: async (id: string) => {
    const res = await apiClient.get(`/admin-panel/animals/${id}/`);
    return res.data;
  },

  createAnimal: async (data: Record<string, any> | FormData) => {
    const isFormData = data instanceof FormData;
    const res = await apiClient.post('/admin-panel/animals/', data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return res.data;
  },

  updateAnimal: async (id: string, data: Record<string, any> | FormData) => {
    const isFormData = data instanceof FormData;
    const res = await apiClient.patch(`/admin-panel/animals/${id}/`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return res.data;
  },

  archiveAnimal: async (id: string) => {
    const res = await apiClient.delete(`/admin-panel/animals/${id}/`);
    return res.data;
  },

  listAdoptions: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/adoptions/', { params });
    return res.data;
  },

  listStrayReports: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/stray-reports/', { params });
    return res.data;
  },

  updateStrayReport: async (id: string, data: Record<string, any>) => {
    const res = await apiClient.patch(`/admin-panel/stray-reports/${id}/`, data);
    return res.data;
  },

  getReports: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/reports/', { params });
    return res.data;
  },

  exportReportsCsv: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/reports/export/', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },

  listAuditLogs: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/audit-logs/', { params });
    return res.data;
  },

  exportAuditLogsCsv: async (params?: Record<string, any>) => {
    const res = await apiClient.get('/admin-panel/audit-logs/export/', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },

  getSettings: async () => {
    const res = await apiClient.get('/admin-panel/settings/');
    return res.data;
  },

  updateSettings: async (data: Record<string, any>) => {
    const res = await apiClient.patch('/admin-panel/settings/', data);
    return res.data;
  },
};

