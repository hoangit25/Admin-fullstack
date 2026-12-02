export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'WAITING_USER'
  | 'RESOLVED'
  | 'CLOSED';

export type ConversationStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type ConversationType = 'LIVE_CHAT' | 'TICKET';

export interface HelpCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface SupportAttachment {
  url: string;
  name?: string;
  mimeType?: string;
  size?: number;
}

export interface SupportUserSummary {
  _id: string;
  fullName?: string;
  email?: string;
  avatar?: string;
  phone?: string;
  createdAt?: string;
}

export interface SupportTicket {
  _id: string;
  ticketNumber: string;
  user: SupportUserSummary;
  subject: string;
  category: HelpCategory;
  relatedOrder?: {
    _id: string;
    orderCode?: string;
    totalAmount?: number;
    orderStatus?: string;
  } | null;
  description: string;
  attachments: SupportAttachment[];
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo?: SupportUserSummary | null;
  conversation: string;
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupportConversation {
  _id: string;
  type: ConversationType;
  user: SupportUserSummary;
  assignedTo?: SupportUserSummary | null;
  ticket?: {
    _id: string;
    ticketNumber?: string;
    subject?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
  } | null;
  status: ConversationStatus;
  lastMessage: string;
  lastMessageAt: string;
  unreadByUser: number;
  unreadByAdmin: number;
  channel: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  _id: string;
  conversation: string;
  sender: SupportUserSummary | string;
  senderRole: 'USER' | 'ADMIN';
  message: string;
  attachments: SupportAttachment[];
  messageType: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM' | 'INTERNAL_NOTE';
  isInternalNote: boolean;
  clientMessageId?: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface AdminSupportDashboardData {
  kpi: {
    totalTickets: number;
    openTickets: number;
    inProgressTickets: number;
    resolvedTickets: number;
    activeLiveChats: number;
    avgResponseMinutes: number;
  };
  statusDistribution: Array<{ status: TicketStatus; count: number }>;
  timeline: Array<{ date: string; tickets: number; messages: number }>;
  recentTickets: SupportTicket[];
}
