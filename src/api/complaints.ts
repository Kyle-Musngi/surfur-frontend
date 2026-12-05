import { apiClient } from "./client";
export const complaintCategories = [
  "Animal abuse or neglect",
  "Fraud or suspicious activity",
  "False or misleading animal information",
  "Harassment or inappropriate communication",
  "Suspicious adoption fees",
  "Inappropriate adoption process",
  "Unsafe shelter conditions",
  "Privacy or personal information concerns",
  "Discrimination or unfair treatment",
  "Other concerns",
  "Harassment",
  "Threats",
  "Spam",
  "Inappropriate content",
  "Privacy violations",
  "Abusive language",
  "Suspicious adoption requests",
  "Abusive conduct",
];
export const userComplaintCategories = [...complaintCategories.slice(10), "Spam or solicitation", "Suspicious activity", "Other concerns"];
export const shelterComplaintCategories = complaintCategories.slice(0, 10);
export const complaintStatuses = [
  "submitted",
  "pending_review",
  "under_investigation",
  "awaiting_information",
  "resolved",
  "dismissed",
  "withdrawn",
];
export const label = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
export interface Evidence {
  id: string;
  name: string;
  mime_type: string;
  file_size: number;
  download_url: string | null;
  original_download_url?: string | null;
  original_sha256?: string;
  message: { content?: string; sender_name?: string; created_at?: string };
}
export interface Complaint {
  id: string;
  reference: string;
  target: "shelter" | "user";
  shelter_id: string;
  shelter_name: string;
  shelter_logo?: string;
  shelter_status?: string;
  reporter_name?: string;
  reporter_email?: string;
  reported_user_name?: string;
  reason?: string;
  source?: string;
  details?: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
  incident_date?: string;
  withdrawn_at: string | null;
  is_reporter: boolean;
  historical: boolean;
  shared_summary: string;
  allowed_transitions: string[];
  related_pet?: string;
  related_inquiry?: string;
  shelter_administrators?: string[];
  potential_duplicate_count?: number;
  related_complaints?: { id: string; reference: string; status: string }[];
  evidence?: Evidence[];
  events?: {
    id: string;
    actor: string;
    action: string;
    text: string;
    status: string;
    visibility: string;
    created_at: string;
  }[];
}
export const complaintApi = {
  list: async (params: Record<string, string | number>) =>
    (await apiClient.get("/messaging/complaints/", { params })).data as {
      count: number;
      results: Complaint[];
      next: string | null;
      previous: string | null;
    },
  get: async (id: string) =>
    (await apiClient.get(`/messaging/complaints/${id}/`)).data as Complaint,
  stats: async (target?: string) =>
    (
      await apiClient.get("/messaging/complaints/stats/", {
        params: { target },
      })
    ).data as Record<string, number>,
  submit: async (
    data: FormData,
    conversation?: string,
    progress?: (n: number) => void,
  ) =>
    (
      await apiClient.post(
        conversation
          ? `/messaging/user-conversations/${conversation}/report/`
          : "/messaging/complaints/",
        data,
        {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 70000,
          onUploadProgress: (e) =>
            progress?.(Math.round((e.loaded / (e.total || e.loaded)) * 100)),
        },
      )
    ).data as Complaint,
  action: async (id: string, data: FormData) =>
    (
      await apiClient.post(`/messaging/complaints/${id}/`, data, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 70000,
      })
    ).data as Complaint,
  block: async (id: string, blocked: boolean) =>
    (
      await apiClient.post(`/messaging/user-conversations/${id}/block/`, {
        blocked,
      })
    ).data,
  blob: async (path: string) =>
    (await apiClient.get(path, { responseType: "blob" })).data as Blob,
};
