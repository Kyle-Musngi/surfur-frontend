import apiClient from './client';
import type { PaginatedResponse, StrayReport } from '../types';

export const reportsApi = {
  submit: async (data: Record<string, unknown> | FormData) => {
    const isFormData = data instanceof FormData;
    const res = await apiClient.post('/reports/', data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return res.data;
  },

  trackGuest: async (report_number: string, tracking_token: string) => {
    const res = await apiClient.post('/reports/track/', { report_number, tracking_token });
    return res.data;
  },

  verifyGuestContact: async (report_number: string, token: string) => {
    const res = await apiClient.post('/reports/verify-contact/', { report_number, token });
    return res.data;
  },

  claimGuestReport: async (report_number: string, tracking_token: string) => {
    const res = await apiClient.post('/reports/claim/', { report_number, tracking_token });
    return res.data;
  },

  getMyReports: async (): Promise<PaginatedResponse<StrayReport> | StrayReport[]> => {
    const res = await apiClient.get('/reports/mine/');
    return res.data;
  },
};
