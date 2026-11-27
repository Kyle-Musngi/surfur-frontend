import apiClient from '../api/client';

export const shelterAdminService = {
  getMyShelter: async () => {
    const res = await apiClient.get('/shelters/my-shelter/');
    return res.data;
  },

  updateMyShelter: async (data: Record<string, any>) => {
    const res = await apiClient.patch('/shelters/my-shelter/', data);
    return res.data;
  },

  getMyShelterStats: async () => {
    const res = await apiClient.get('/shelters/my-shelter/stats/');
    return res.data;
  },

  listMyAnimals: async (shelterSlug: string) => {
    const res = await apiClient.get(`/pets/shelter/${shelterSlug}/`, { params: { all: 'true' } });
    return res.data;
  },

  createAnimal: async (shelterSlug: string, data: Record<string, any> | FormData) => {
    const isFormData = data instanceof FormData;
    const res = await apiClient.post(`/pets/shelter/${shelterSlug}/create/`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return res.data;
  },

  getAnimal: async (petId: string) => {
    const res = await apiClient.get(`/pets/${petId}/update/`);
    return res.data;
  },

  updateAnimal: async (petId: string, data: Record<string, any> | FormData) => {
    const isFormData = data instanceof FormData;
    const res = await apiClient.patch(`/pets/${petId}/update/`, data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return res.data;
  },

  archiveAnimal: async (petId: string) => {
    const res = await apiClient.delete(`/pets/${petId}/update/`);
    return res.data;
  },

  listMyAdoptions: async (shelterSlug: string) => {
    const res = await apiClient.get(`/adoptions/shelter/${shelterSlug}/`);
    return res.data;
  },

  updateAdoptionStatus: async (inquiryId: string, payload: { status: string; notes?: string; pet_status?: string }) => {
    const res = await apiClient.patch(`/adoptions/${inquiryId}/status/`, payload);
    return res.data;
  },

  listAssignedStrayReports: async () => {
    const res = await apiClient.get('/reports/shelter-assigned/');
    return res.data;
  },

  updateAssignedStrayReport: async (id: string, payload: { status: string; public_note?: string }) => {
    const res = await apiClient.patch(`/reports/shelter-assigned/${id}/`, payload);
    return res.data;
  },
};
