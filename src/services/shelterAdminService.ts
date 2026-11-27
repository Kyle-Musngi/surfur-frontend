import apiClient from '../api/client';

export const shelterAdminService = {
  getMyShelter: async () => {
    const res = await apiClient.get('/shelters/my-shelter/');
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

  getAnimalDetail: async (petId: string) => {
    const res = await apiClient.get(`/pets/${petId}/`);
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
