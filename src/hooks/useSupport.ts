import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminSupportService } from '../services/support.service';
import type {
  ConversationMessage,
  ConversationStatus,
  ConversationType,
  SupportAttachment,
  SupportConversation,
  SupportTicket,
  TicketPriority,
  TicketStatus,
} from '../types/support.type';

export interface AdminTicketsParams {
  status?: string;
  priority?: string;
  categoryId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface AdminConversationsParams {
  search?: string;
  status?: string;
  type?: ConversationType;
  dateFilter?: 'all' | 'today' | 'week' | 'month';
  sortOrder?: 'newest' | 'oldest';
  page?: number;
  limit?: number;
}

export interface AdminConversationMessagesCache {
  messages: ConversationMessage[];
  hasMore: boolean;
  oldestCursor: string | null;
}

export interface AdminTicketDetailCache {
  ticket: SupportTicket;
  messages: ConversationMessage[];
  hasMore: boolean;
}

export const supportQueryKeys = {
  all: ['admin-support'] as const,
  dashboard: (days: number) => [...supportQueryKeys.all, 'dashboard', days] as const,
  tickets: () => [...supportQueryKeys.all, 'tickets'] as const,
  ticketList: (params: AdminTicketsParams) =>
    [...supportQueryKeys.tickets(), 'list', params] as const,
  ticketDetail: (id: string) => [...supportQueryKeys.tickets(), 'detail', id] as const,
  conversations: () => [...supportQueryKeys.all, 'conversations'] as const,
  conversationList: (params: AdminConversationsParams) =>
    [...supportQueryKeys.conversations(), 'list', params] as const,
  conversationDetail: (id: string) =>
    [...supportQueryKeys.conversations(), 'detail', id] as const,
  conversationMessages: (id: string) =>
    [...supportQueryKeys.conversations(), 'messages', id] as const,
};

function appendUniqueMessage(
  list: ConversationMessage[],
  incoming: ConversationMessage
): ConversationMessage[] {
  const exists = list.some(
    (m) =>
      m._id === incoming._id ||
      (incoming.clientMessageId && m.clientMessageId === incoming.clientMessageId)
  );
  return exists ? list : [...list, incoming];
}

// ── Dashboard ──
export function useSupportDashboardQuery(days = 14) {
  return useQuery({
    queryKey: supportQueryKeys.dashboard(days),
    queryFn: () => adminSupportService.getDashboard(days),
    staleTime: 1000 * 60 * 2,
  });
}

// ── Tickets ──
export function useAdminTicketsQuery(params: AdminTicketsParams = {}) {
  return useQuery({
    queryKey: supportQueryKeys.ticketList(params),
    queryFn: () => adminSupportService.getTickets(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useAdminTicketDetailQuery(id?: string) {
  return useQuery<AdminTicketDetailCache>({
    queryKey: supportQueryKeys.ticketDetail(id || ''),
    queryFn: () => adminSupportService.getTicketDetail(id!),
    enabled: Boolean(id),
  });
}

export function useUpdateAdminTicketMutation(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      status?: TicketStatus;
      priority?: TicketPriority;
      assignedTo?: string | null;
    }) => adminSupportService.updateTicket(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminTicketDetailCache>(
        supportQueryKeys.ticketDetail(id),
        (old) => (old ? { ...old, ticket: updated } : old)
      );
      queryClient.invalidateQueries({ queryKey: supportQueryKeys.tickets() });
    },
  });
}

export function useReplyAdminTicketMutation(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      message?: string;
      attachments?: SupportAttachment[];
      clientMessageId?: string;
      isInternalNote?: boolean;
    }) => adminSupportService.replyTicket(id, payload),
    onSuccess: (sent) => {
      queryClient.setQueryData<AdminTicketDetailCache>(
        supportQueryKeys.ticketDetail(id),
        (old) => {
          if (!old) return old;
          return {
            ...old,
            messages: appendUniqueMessage(old.messages, sent),
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: supportQueryKeys.tickets() });
    },
  });
}

// ── Conversations / Live Chat ──
export function useAdminConversationsQuery(params: AdminConversationsParams = {}) {
  const normalized: AdminConversationsParams = {
    ...params,
    type: params.type || 'LIVE_CHAT',
  };
  return useQuery({
    queryKey: supportQueryKeys.conversationList(normalized),
    queryFn: () => adminSupportService.getConversations(normalized),
    placeholderData: (previousData) => previousData,
  });
}

export function useAdminConversationDetailQuery(id?: string) {
  return useQuery({
    queryKey: supportQueryKeys.conversationDetail(id || ''),
    queryFn: () => adminSupportService.getConversationDetail(id!),
    enabled: Boolean(id),
  });
}

export function useAdminConversationMessagesQuery(conversationId?: string) {
  return useQuery<AdminConversationMessagesCache>({
    queryKey: supportQueryKeys.conversationMessages(conversationId || ''),
    queryFn: () =>
      adminSupportService.getConversationMessages(conversationId!, { limit: 20 }),
    enabled: Boolean(conversationId),
  });
}

export function useSendAdminConversationMessageMutation(conversationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      message?: string;
      attachments?: SupportAttachment[];
      clientMessageId?: string;
      isInternalNote?: boolean;
    }) => adminSupportService.sendConversationMessage(conversationId!, payload),
    onSuccess: (sent) => {
      if (!conversationId) return;
      queryClient.setQueryData<AdminConversationMessagesCache>(
        supportQueryKeys.conversationMessages(conversationId),
        (old) => {
          if (!old) {
            return { messages: [sent], hasMore: false, oldestCursor: sent.createdAt };
          }
          return {
            ...old,
            messages: appendUniqueMessage(old.messages, sent),
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: supportQueryKeys.conversations() });
    },
  });
}

export function useUpdateConversationStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ConversationStatus }) =>
      adminSupportService.updateConversationStatus(id, status),
    onSuccess: (updated: SupportConversation) => {
      queryClient.setQueriesData<{ conversations: SupportConversation[]; meta: any }>(
        { queryKey: supportQueryKeys.conversations() },
        (old) => {
          if (!old?.conversations) return old;
          return {
            ...old,
            conversations: old.conversations.map((c) =>
              c._id === updated._id ? updated : c
            ),
          };
        }
      );
    },
  });
}

export function useDeleteConversationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => adminSupportService.deleteConversation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: supportQueryKeys.conversations() });
    },
  });
}

export function useMarkAdminConversationReadMutation() {
  return useMutation({
    mutationFn: (conversationId: string) =>
      adminSupportService.markConversationRead(conversationId),
  });
}
