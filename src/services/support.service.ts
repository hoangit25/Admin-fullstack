import { api } from '../utils/api';
import type {
  AdminSupportDashboardData,
  ConversationMessage,
  ConversationStatus,
  ConversationType,
  HelpCategory,
  SupportAttachment,
  SupportConversation,
  SupportTicket,
  TicketPriority,
  TicketStatus,
} from '../types/support.type';

export const adminSupportService = {
  getCategories: async (): Promise<HelpCategory[]> => {
    const res = await api.get<HelpCategory[]>('/support/categories');
    return res.data || [];
  },

  uploadAttachments: async (files: File[]): Promise<SupportAttachment[]> => {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    const res = await api.post<{ attachments: SupportAttachment[] }>(
      '/support/upload-attachments',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data?.attachments || [];
  },

  getDashboard: async (days = 14): Promise<AdminSupportDashboardData> => {
    const res = await api.get<AdminSupportDashboardData>('/admin/support/dashboard', {
      days,
    });
    return res.data;
  },

  getConversations: async (params?: {
    search?: string;
    status?: string;
    type?: ConversationType;
    dateFilter?: 'all' | 'today' | 'week' | 'month';
    sortOrder?: 'newest' | 'oldest';
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get<SupportConversation[]>(
      '/admin/support/conversations',
      params
    );
    return {
      conversations: res.data || [],
      meta: res.meta,
    };
  },

  getConversationDetail: async (
    id: string
  ): Promise<{ conversation: SupportConversation; userTickets: SupportTicket[] }> => {
    const res = await api.get<{
      conversation: SupportConversation;
      userTickets: SupportTicket[];
    }>(`/admin/support/conversations/${id}`);
    return res.data;
  },

  updateConversationStatus: async (
    id: string,
    status: ConversationStatus
  ): Promise<SupportConversation> => {
    const res = await api.patch<SupportConversation>(
      `/admin/support/conversations/${id}/status`,
      { status }
    );
    return res.data;
  },

  deleteConversation: async (id: string) => {
    const res = await api.delete<{ id: string }>(`/admin/support/conversations/${id}`);
    return res.data;
  },

  getConversationMessages: async (
    conversationId: string,
    params?: { limit?: number; before?: string }
  ): Promise<{
    messages: ConversationMessage[];
    hasMore: boolean;
    oldestCursor: string | null;
  }> => {
    const res = await api.get<{
      messages: ConversationMessage[];
      hasMore: boolean;
      oldestCursor: string | null;
    }>(`/support/conversations/${conversationId}/messages`, params);
    return res.data;
  },

  sendConversationMessage: async (
    conversationId: string,
    payload: {
      message?: string;
      attachments?: SupportAttachment[];
      clientMessageId?: string;
      isInternalNote?: boolean;
    }
  ): Promise<ConversationMessage> => {
    const res = await api.post<ConversationMessage>(
      `/support/conversations/${conversationId}/messages`,
      payload
    );
    return res.data;
  },

  markConversationRead: async (conversationId: string): Promise<{ conversationId: string }> => {
    const res = await api.patch<{ conversationId: string }>(
      `/support/conversations/${conversationId}/read`
    );
    return res.data;
  },

  getTickets: async (params?: {
    status?: string;
    priority?: string;
    categoryId?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get<SupportTicket[]>('/admin/support/tickets', params);
    return {
      tickets: res.data || [],
      meta: res.meta || { totalItems: 0, page: 1, limit: 10, totalPages: 1 },
    };
  },

  getTicketDetail: async (
    id: string
  ): Promise<{
    ticket: SupportTicket;
    messages: ConversationMessage[];
    hasMore: boolean;
  }> => {
    const res = await api.get<{
      ticket: SupportTicket;
      messages: ConversationMessage[];
      hasMore: boolean;
    }>(`/admin/support/tickets/${id}`);
    return res.data;
  },

  updateTicket: async (
    id: string,
    payload: {
      status?: TicketStatus;
      priority?: TicketPriority;
      assignedTo?: string | null;
    }
  ): Promise<SupportTicket> => {
    const res = await api.patch<SupportTicket>(`/admin/support/tickets/${id}`, payload);
    return res.data;
  },

  replyTicket: async (
    id: string,
    payload: {
      message?: string;
      attachments?: SupportAttachment[];
      clientMessageId?: string;
      isInternalNote?: boolean;
    }
  ): Promise<ConversationMessage> => {
    const res = await api.post<ConversationMessage>(
      `/admin/support/tickets/${id}/reply`,
      payload
    );
    return res.data;
  },
};
