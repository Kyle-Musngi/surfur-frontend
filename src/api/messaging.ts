import apiClient from './client';

export type MessageRequestType =
  | 'general'
  | 'add_animal'
  | 'update_animal'
  | 'update_shelter'
  | 'update_photo'
  | 'remove_animal';

export interface MessagingAttachment {
  id: string;
  original_filename: string;
  file_type: 'image' | 'pdf';
  mime_type: string;
  file_size: number;
  download_url: string;
  created_at: string;
}

export interface RelatedPetDetail {
  id: string;
  name: string;
  species?: string;
  breed?: string;
  age_category?: string;
  adoption_status?: string;
  is_published?: boolean;
  is_archived?: boolean;
  unavailable?: boolean;
  primary_image?: string | null;
}

export interface RelatedInquiryDetail {
  id: string;
  reference_number: string;
  status: string;
  pet_id: string;
  pet_name?: string | null;
  created_at: string;
}

export interface MessagingMessage {
  id: string;
  conversation: string;
  sender: string;
  sender_name: string;
  sender_role: 'platform_admin' | 'shelter_admin' | 'adopter';
  content: string;
  request_type: MessageRequestType;
  related_pet?: string | null;
  related_pet_name?: string | null;
  related_pet_detail?: RelatedPetDetail | null;
  related_inquiry?: string | null;
  related_inquiry_detail?: RelatedInquiryDetail | null;
  request_metadata?: Record<string, any>;
  client_id?: string;
  attachments: MessagingAttachment[];
  is_read: boolean;
  created_at: string;
  local_status?: 'sending' | 'failed';
}

export interface UserMessagingConversation {
  blocked?: boolean;
  blocked_by_me?: boolean;
  id: string;
  conversation_type: 'user_shelter';
  shelter_id: string;
  shelter_name: string;
  shelter_slug: string;
  shelter_logo?: string | null;
  shelter_is_active: boolean;
  participant_user_id: string;
  participant_name: string;
  is_archived: boolean;
  last_message?: {
    id: string;
    content: string;
    request_type: MessageRequestType;
    sender_role: string;
    sender_name: string;
    created_at: string;
  } | null;
  unread_count: number;
  active_inquiries: RelatedInquiryDetail[];
  created_at: string;
  last_activity_at: string;
}

export interface MessagingConversation {
  id: string;
  shelter_id: string;
  shelter_name: string;
  shelter_slug: string;
  shelter_logo?: string | null;
  shelter_admins: Array<{ id: string; full_name: string; email: string }>;
  last_message?: {
    id: string;
    content: string;
    request_type: MessageRequestType;
    sender_role: string;
    sender_name: string;
    created_at: string;
  } | null;
  unread_count: number;
  created_at: string;
  last_activity_at: string;
}

export const messagingApi = {
  getConversation: async (id: string) => {
    const res = await apiClient.get(`/messaging/conversations/${id}/`);
    return res.data as MessagingConversation;
  },
  listConversations: async (params?: { search?: string; unread_only?: boolean }) => {
    const res = await apiClient.get('/messaging/conversations/', { params });
    return res.data as { results: MessagingConversation[]; count: number };
  },

  getOrCreateConversation: async (shelterId?: string) => {
    const res = await apiClient.post('/messaging/conversations/', shelterId ? { shelter_id: shelterId } : {});
    return res.data as MessagingConversation;
  },

  getMessages: async (conversationId: string, params?: { since?: string; after_id?: string; before?: string; before_id?: string; page?: number }, signal?: AbortSignal) => {
    const res = await apiClient.get(`/messaging/conversations/${conversationId}/messages/`, { params, signal, timeout: 70000 });
    return res.data as { results: MessagingMessage[]; count: number; next?: string | null; recipient_read_at?: string | null; recipient_read_id?: string | null };
  },

  sendMessage: async (conversationId: string, formData: FormData) => {
    const res = await apiClient.post(`/messaging/conversations/${conversationId}/messages/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data as MessagingMessage;
  },

  markRead: async (conversationId: string, lastReadMessage: string, signal?: AbortSignal) => {
    const res = await apiClient.post(`/messaging/conversations/${conversationId}/mark-read/`, { last_read_message: lastReadMessage }, { signal });
    return res.data;
  },

  getUnreadCount: async () => {
    const res = await apiClient.get('/messaging/unread-count/');
    return res.data as { unread_count: number };
  },

  fetchAttachmentBlob: async (attachmentId: string): Promise<Blob> => {
    const res = await apiClient.get(`/messaging/attachments/${attachmentId}/`, {
      responseType: 'blob',
    });
    return res.data;
  },
};

export const userMessagingApi = {
  getConversation: async (id: string) => {
    const res = await apiClient.get(`/messaging/user-conversations/${id}/`);
    return res.data as UserMessagingConversation;
  },
  listConversations: async (params?: { search?: string; unread_only?: boolean; archived?: boolean }) => {
    const res = await apiClient.get('/messaging/user-conversations/', { params });
    return res.data as { results: UserMessagingConversation[]; count: number };
  },
  getOrCreateConversation: async (payload: { shelter_id?: string; user_id?: string }) => {
    const res = await apiClient.post('/messaging/user-conversations/', payload);
    return res.data as UserMessagingConversation;
  },
  getMessages: async (
    conversationId: string,
    params?: { since?: string; after_id?: string; before?: string; before_id?: string; page?: number },
    signal?: AbortSignal
  ) => {
    const res = await apiClient.get(`/messaging/user-conversations/${conversationId}/messages/`, {
      params,
      signal,
      timeout: 70000,
    });
    return res.data as {
      results: MessagingMessage[];
      count: number;
      next?: string | null;
      recipient_read_at?: string | null;
      recipient_read_id?: string | null;
    };
  },
  sendMessage: async (conversationId: string, formData: FormData) => {
    const res = await apiClient.post(`/messaging/user-conversations/${conversationId}/messages/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data as MessagingMessage;
  },
  markRead: async (conversationId: string, lastReadMessage: string, signal?: AbortSignal) => {
    const res = await apiClient.post(
      `/messaging/user-conversations/${conversationId}/mark-read/`,
      { last_read_message: lastReadMessage },
      { signal }
    );
    return res.data;
  },
  archiveConversation: async (conversationId: string, archived = true) => {
    const res = await apiClient.post(`/messaging/user-conversations/${conversationId}/archive/`, { archived });
    return res.data as { status: string; is_archived: boolean };
  },
  reportConversation: async (conversationId: string, payload: { reason: string; details?: string }) => {
    const res = await apiClient.post(`/messaging/user-conversations/${conversationId}/report/`, payload);
    return res.data as { status: string; report_id: string };
  },
  getUnreadCount: async () => {
    const res = await apiClient.get('/messaging/user-unread-count/');
    return res.data as { unread_count: number };
  },
};
