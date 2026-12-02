import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Send,
  Paperclip,
  MoreVertical,
  Trash2,
  CheckCircle2,
  Info,
  X,
  ArrowLeft,
  Loader2,
  MessageSquare,
  Wifi,
  WifiOff,
  Lock,
} from 'lucide-react';
import { adminSupportService } from '../../../services/support.service';
import {
  supportQueryKeys,
  useAdminConversationDetailQuery,
  useAdminConversationMessagesQuery,
  useAdminConversationsQuery,
  useDeleteConversationMutation,
  useMarkAdminConversationReadMutation,
  useSendAdminConversationMessageMutation,
  useUpdateConversationStatusMutation,
  type AdminConversationMessagesCache,
} from '../../../hooks/useSupport';
import { useAdminSupportSocket } from '../../../utils/support-socket';
import type {
  ConversationMessage,
  ConversationStatus,
  SupportAttachment,
  SupportConversation,
} from '../../../types/support.type';

type DateFilter = 'all' | 'today' | 'week' | 'month';
type StatusFilter = 'all' | 'open' | 'in_progress' | 'resolved' | 'closed';
type SortOrder = 'newest' | 'oldest';

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop';

function formatContactDate(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

export default function ChatDashboard() {
  const queryClient = useQueryClient();
  const [activeConvId, setActiveConvId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [showMobileChat, setShowMobileChat] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showMenuId, setShowMenuId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'respond' | 'comment'>('respond');
  const [messageInput, setMessageInput] = useState('');
  const [attachments, setAttachments] = useState<SupportAttachment[]>([]);
  const [isUserTyping, setIsUserTyping] = useState(false);

  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const { socket, isConnected, onlineUserIds } = useAdminSupportSocket(activeConvId);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 200);
    return () => clearTimeout(t);
  }, [search]);

  const conversationParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      type: 'LIVE_CHAT' as const,
      dateFilter,
      sortOrder,
      limit: 50,
    }),
    [debouncedSearch, statusFilter, dateFilter, sortOrder]
  );

  const { data: convListData, isLoading: isLoadingList } =
    useAdminConversationsQuery(conversationParams);
  const conversations = convListData?.conversations ?? [];

  useEffect(() => {
    if (conversations.length > 0) {
      setActiveConvId((prev) => prev || conversations[0]._id);
    }
  }, [conversations]);

  const { data: messagesData, isLoading: isLoadingMsgs } =
    useAdminConversationMessagesQuery(activeConvId || undefined);
  const messages = messagesData?.messages ?? [];
  const hasMore = messagesData?.hasMore ?? false;
  const oldestCursor = messagesData?.oldestCursor ?? null;

  const { data: detailData } = useAdminConversationDetailQuery(activeConvId || undefined);
  const userTickets = detailData?.userTickets ?? [];

  const sendMessageMutation = useSendAdminConversationMessageMutation(
    activeConvId || undefined
  );
  const updateStatusMutation = useUpdateConversationStatusMutation();
  const deleteConversationMutation = useDeleteConversationMutation();
  const markReadMutation = useMarkAdminConversationReadMutation();
  const isSending = sendMessageMutation.isPending;

  // Clear unread badge locally when switching active conversation
  useEffect(() => {
    if (!activeConvId) return;
    queryClient.setQueriesData<{ conversations: SupportConversation[]; meta: any }>(
      { queryKey: supportQueryKeys.conversations() },
      (old) => {
        if (!old?.conversations) return old;
        return {
          ...old,
          conversations: old.conversations.map((c) =>
            c._id === activeConvId ? { ...c, unreadByAdmin: 0 } : c
          ),
        };
      }
    );
  }, [activeConvId, queryClient]);

  // Auto scroll to newest message
  useEffect(() => {
    if (!isLoadingMsgs && !isLoadingMore && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages.length, isLoadingMsgs, isLoadingMore]);

  // Realtime Socket.IO listeners updating TanStack Query cache
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (payload: {
      conversationId: string;
      message: ConversationMessage;
    }) => {
      queryClient.setQueryData<AdminConversationMessagesCache>(
        supportQueryKeys.conversationMessages(payload.conversationId),
        (old) => {
          if (!old) return old;
          const exists = old.messages.some(
            (m) =>
              m._id === payload.message._id ||
              (payload.message.clientMessageId &&
                m.clientMessageId === payload.message.clientMessageId)
          );
          if (exists) return old;
          return { ...old, messages: [...old.messages, payload.message] };
        }
      );

      if (
        payload.conversationId === activeConvId &&
        payload.message.senderRole === 'USER'
      ) {
        markReadMutation.mutate(payload.conversationId);
      }
    };

    const handleConvUpdated = (updated: SupportConversation) => {
      if (updated.type !== 'LIVE_CHAT') return;
      const normalized =
        updated._id === activeConvId ? { ...updated, unreadByAdmin: 0 } : updated;
      queryClient.setQueriesData<{ conversations: SupportConversation[]; meta: any }>(
        { queryKey: supportQueryKeys.conversations() },
        (old) => {
          if (!old?.conversations) return old;
          const exists = old.conversations.some((c) => c._id === normalized._id);
          const next = exists
            ? old.conversations.map((c) => (c._id === normalized._id ? normalized : c))
            : [normalized, ...old.conversations];
          return {
            ...old,
            conversations: [...next].sort(
              (a, b) =>
                new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
            ),
          };
        }
      );
    };

    const handleTyping = (payload: {
      conversationId: string;
      senderRole: 'USER' | 'ADMIN';
      isTyping: boolean;
    }) => {
      if (payload.conversationId === activeConvId && payload.senderRole === 'USER') {
        setIsUserTyping(payload.isTyping);
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('conversation_updated', handleConvUpdated);
    socket.on('typing', handleTyping);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('conversation_updated', handleConvUpdated);
      socket.off('typing', handleTyping);
    };
  }, [socket, activeConvId, queryClient]);

  // Load older messages when scrolling to top
  const handleScroll = async () => {
    if (!scrollRef.current || !hasMore || isLoadingMore || !activeConvId || !oldestCursor) {
      return;
    }
    if (scrollRef.current.scrollTop <= 40) {
      const prevHeight = scrollRef.current.scrollHeight;
      try {
        setIsLoadingMore(true);
        const res = await adminSupportService.getConversationMessages(activeConvId, {
          limit: 20,
          before: oldestCursor,
        });
        queryClient.setQueryData<AdminConversationMessagesCache>(
          supportQueryKeys.conversationMessages(activeConvId),
          (old) => ({
            messages: [...res.messages, ...(old?.messages ?? [])],
            hasMore: res.hasMore,
            oldestCursor: res.oldestCursor,
          })
        );
        requestAnimationFrame(() => {
          if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight - prevHeight;
          }
        });
      } finally {
        setIsLoadingMore(false);
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    try {
      setIsUploading(true);
      const uploaded = await adminSupportService.uploadAttachments(files.slice(0, 5));
      setAttachments((prev) => [...prev, ...uploaded].slice(0, 5));
    } finally {
      setIsUploading(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeConvId || isSending) return;
    const text = messageInput.trim();
    if (!text && attachments.length === 0) return;

    const clientMessageId = `adm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const isInternalNote = activeTab === 'comment';

    await sendMessageMutation.mutateAsync({
      message: text,
      attachments,
      clientMessageId,
      isInternalNote,
    });
    setMessageInput('');
    setAttachments([]);
  };

  const handleStatusChange = async (status: ConversationStatus) => {
    if (!activeConvId) return;
    await updateStatusMutation.mutateAsync({ id: activeConvId, status });
  };

  const handleDeleteChat = async (id: string) => {
    await deleteConversationMutation.mutateAsync(id);
    setShowMenuId(null);
    if (activeConvId === id) {
      const remaining = conversations.filter((c) => c._id !== id);
      setActiveConvId(remaining[0]?._id || null);
    }
  };

  const activeConv = useMemo(
    () => conversations.find((c) => c._id === activeConvId) || null,
    [conversations, activeConvId]
  );

  return (
    <div className="flex h-[calc(100vh-110px)] min-h-[540px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* COLUMN 1: CONVERSATION LIST */}
      <aside
        className={`flex w-full flex-col border-r border-slate-200 bg-slate-50/50 md:w-80 lg:w-96 shrink-0 ${
          showMobileChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="border-b border-slate-200 p-4 space-y-3 bg-white">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800">Hộp thư hỗ trợ</h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isConnected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {isConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
              {isConnected ? 'Live' : 'Sync'}
            </span>
          </div>

          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên khách hàng, nội dung..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 outline-none"
            >
              <option value="all">Tất cả TT</option>
              <option value="open">Mới mở</option>
              <option value="in_progress">Đang xử lý</option>
              <option value="resolved">Đã xong</option>
              <option value="closed">Đã đóng</option>
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 outline-none"
            >
              <option value="all">Mọi ngày</option>
              <option value="today">Hôm nay</option>
              <option value="week">Tuần này</option>
              <option value="month">Tháng này</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 outline-none"
            >
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {isLoadingList ? (
            <div className="flex justify-center py-12">
              <Loader2 size={22} className="animate-spin text-blue-600" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Không có cuộc trò chuyện nào
            </div>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv._id === activeConvId;
              const userName = conv.user?.fullName || conv.user?.email || 'Khách hàng';
              return (
                <div
                  key={conv._id}
                  onClick={() => {
                    setActiveConvId(conv._id);
                    setShowMobileChat(true);
                  }}
                  className={`relative flex cursor-pointer items-center gap-3 px-4 py-3.5 transition ${
                    isSelected
                      ? 'bg-blue-50/70 border-l-4 border-blue-600'
                      : 'hover:bg-white'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={conv.user?.avatar || DEFAULT_AVATAR}
                      alt={userName}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    {conv.user?._id && onlineUserIds.includes(conv.user._id) && (
                      <span
                        title="Đang online"
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {userName}
                      </p>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatContactDate(conv.lastMessageAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="truncate text-xs text-slate-500">
                        {conv.lastMessage || 'Chưa có tin nhắn'}
                      </p>
                      {conv.unreadByAdmin > 0 && (
                        <span className="shrink-0 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {conv.unreadByAdmin}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenuId(showMenuId === conv._id ? null : conv._id);
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-slate-200"
                  >
                    <MoreVertical size={14} />
                  </button>

                  {showMenuId === conv._id && (
                    <div className="absolute right-4 top-10 z-20 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(conv._id);
                        }}
                        className="flex items-center gap-1.5 rounded px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={13} />
                        <span>Xóa</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* COLUMN 2: CHAT WINDOW */}
      <main
        className={`flex flex-1 flex-col min-w-0 bg-white ${
          showMobileChat ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeConv ? (
          <div className="flex flex-1 flex-col items-center justify-center text-slate-400">
            <MessageSquare size={36} className="mb-2 text-slate-300" />
            <p className="text-sm">Chọn một cuộc trò chuyện để bắt đầu hỗ trợ</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowMobileChat(false)}
                  className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
                >
                  <ArrowLeft size={18} />
                </button>
                <img
                  src={activeConv.user?.avatar || DEFAULT_AVATAR}
                  alt={activeConv.user?.fullName || 'User'}
                  className="h-9 w-9 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-slate-900">
                    {activeConv.user?.fullName || activeConv.user?.email}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {activeConv.type === 'TICKET' && activeConv.ticket?.ticketNumber
                      ? `Ticket ${activeConv.ticket.ticketNumber}`
                      : 'Live Chat'}{' '}
                    · {activeConv.status}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleStatusChange(
                      activeConv.status === 'RESOLVED' ? 'OPEN' : 'RESOLVED'
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    activeConv.status === 'RESOLVED'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 size={13} />
                  <span className="hidden sm:inline">
                    {activeConv.status === 'RESOLVED' ? 'Đã giải quyết' : 'Đánh dấu xong'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInfo((v) => !v)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  title="Thông tin khách hàng"
                >
                  <Info size={16} />
                </button>
              </div>
            </header>

            {/* Messages */}
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40"
            >
              {isLoadingMore && (
                <div className="flex justify-center py-2">
                  <Loader2 size={16} className="animate-spin text-blue-600" />
                </div>
              )}

              {isLoadingMsgs ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 size={24} className="animate-spin text-blue-600" />
                </div>
              ) : (
                messages.map((m) => {
                  const isAdmin = m.senderRole === 'ADMIN';
                  if (m.isInternalNote) {
                    return (
                      <div key={m._id} className="flex justify-end">
                        <div className="max-w-[75%] rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                          <div className="flex items-center gap-1 font-bold text-amber-700 mb-1">
                            <Lock size={11} />
                            <span>Ghi chú nội bộ (User không thấy)</span>
                          </div>
                          <p className="whitespace-pre-wrap">{m.message}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={m._id}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm shadow-2xs ${
                          isAdmin
                            ? 'bg-blue-600 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {m.message && <p className="whitespace-pre-wrap">{m.message}</p>}
                        {m.attachments?.length > 0 && (
                          <div className="mt-1.5 space-y-1">
                            {m.attachments.map((att, idx) => (
                              <a
                                key={idx}
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="block text-xs underline"
                              >
                                {att.name || 'Tệp đính kèm'}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <span className="mt-1 text-[10px] text-slate-400">
                        {new Date(m.createdAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  );
                })
              )}

              {isUserTyping && (
                <p className="text-xs italic text-slate-400">Khách hàng đang nhập...</p>
              )}
            </div>

            {/* Composer with Respond / Internal Note Tabs */}
            <form
              onSubmit={handleSend}
              className="border-t border-slate-200 bg-white p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('respond')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    activeTab === 'respond'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  Phản hồi khách
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('comment')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    activeTab === 'comment'
                      ? 'bg-amber-100 text-amber-800'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <Lock size={11} />
                  <span>Ghi chú nội bộ</span>
                </button>
              </div>

              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {attachments.map((att, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-xs"
                    >
                      {att.name}
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((p) => p.filter((_, i) => i !== idx))
                        }
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-end gap-2">
                <label className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                  {isUploading ? (
                    <Loader2 size={17} className="animate-spin text-blue-600" />
                  ) : (
                    <Paperclip size={17} />
                  )}
                  <input type="file" multiple onChange={handleFileUpload} className="hidden" />
                </label>

                <textarea
                  rows={2}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={
                    activeTab === 'comment'
                      ? 'Nhập ghi chú nội bộ (chỉ Admin nhìn thấy)...'
                      : 'Nhập tin nhắn phản hồi khách hàng...'
                  }
                  className={`flex-1 resize-none rounded-xl border px-3 py-2 text-sm outline-none ${
                    activeTab === 'comment'
                      ? 'border-amber-300 bg-amber-50/40 focus:border-amber-500'
                      : 'border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white'
                  }`}
                />

                <button
                  type="submit"
                  disabled={isSending || isUploading}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-white transition disabled:opacity-50 ${
                    activeTab === 'comment'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
            </form>
          </>
        )}
      </main>

      {/* COLUMN 3: USER DETAILS PANEL */}
      {showInfo && activeConv && (
        <aside className="w-72 border-l border-slate-200 bg-slate-50/50 p-4 overflow-y-auto shrink-0 hidden lg:block">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-bold text-slate-800">Thông tin khách hàng</h4>
            <button
              type="button"
              onClick={() => setShowInfo(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X size={16} />
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2 text-xs">
            <p className="font-bold text-slate-900 text-sm">
              {activeConv.user?.fullName || 'Khách hàng'}
            </p>
            <p className="text-slate-600">{activeConv.user?.email}</p>
            {activeConv.user?.phone && (
              <p className="text-slate-600">SĐT: {activeConv.user.phone}</p>
            )}
          </div>

          <div className="mt-4 space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Trạng thái hội thoại
            </label>
            <select
              value={activeConv.status}
              onChange={(e) => handleStatusChange(e.target.value as ConversationStatus)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold outline-none"
            >
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>

          <div className="mt-5">
            <h5 className="text-xs font-bold text-slate-700 mb-2">
              Tickets của khách ({userTickets.length})
            </h5>
            <div className="space-y-2">
              {userTickets.map((t) => (
                <Link
                  key={t._id}
                  to={`/admin/support/tickets/${t._id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-2.5 text-xs hover:border-blue-400"
                >
                  <p className="font-mono font-bold text-blue-600">{t.ticketNumber}</p>
                  <p className="truncate font-medium text-slate-800 mt-0.5">{t.subject}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{t.status}</p>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
