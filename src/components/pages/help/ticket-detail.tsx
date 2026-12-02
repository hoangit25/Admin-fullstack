import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2, Lock, Paperclip, Send, X } from 'lucide-react';
import { adminSupportService } from '../../../services/support.service';
import {
  supportQueryKeys,
  useAdminTicketDetailQuery,
  useReplyAdminTicketMutation,
  useUpdateAdminTicketMutation,
  type AdminTicketDetailCache,
} from '../../../hooks/useSupport';
import { useAdminSupportSocket } from '../../../utils/support-socket';
import type {
  ConversationMessage,
  SupportAttachment,
  TicketPriority,
  TicketStatus,
} from '../../../types/support.type';

export default function AdminTicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data, isLoading } = useAdminTicketDetailQuery(id);
  const ticket = data?.ticket ?? null;
  const messages = data?.messages ?? [];

  const updateTicketMutation = useUpdateAdminTicketMutation(id || '');
  const replyTicketMutation = useReplyAdminTicketMutation(id || '');

  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [attachments, setAttachments] = useState<SupportAttachment[]>([]);
  const isSending = replyTicketMutation.isPending;
  const [isUploading, setIsUploading] = useState(false);

  const { socket } = useAdminSupportSocket(ticket?.conversation);

  useEffect(() => {
    if (!socket || !ticket?.conversation || !id) return;
    const handleNewMsg = (payload: {
      conversationId: string;
      message: ConversationMessage;
    }) => {
      if (payload.conversationId !== ticket.conversation) return;
      queryClient.setQueryData<AdminTicketDetailCache>(
        supportQueryKeys.ticketDetail(id),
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
    };
    socket.on('new_message', handleNewMsg);
    return () => {
      socket.off('new_message', handleNewMsg);
    };
  }, [socket, ticket?.conversation, id, queryClient]);

  const handleUpdate = async (patch: { status?: TicketStatus; priority?: TicketPriority }) => {
    if (!id) return;
    await updateTicketMutation.mutateAsync(patch);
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

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || (!replyText.trim() && attachments.length === 0) || isSending) return;
    const clientMessageId = `adm_tkt_${Date.now()}`;

    await replyTicketMutation.mutateAsync({
      message: replyText.trim(),
      attachments,
      clientMessageId,
      isInternalNote,
    });
    setReplyText('');
    setAttachments([]);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={28} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">Không tìm thấy Ticket</div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/admin/support/tickets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          <span>Quay lại danh sách Tickets</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={ticket.priority}
            onChange={(e) => handleUpdate({ priority: e.target.value as TicketPriority })}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none"
          >
            <option value="LOW">Priority: LOW</option>
            <option value="MEDIUM">Priority: MEDIUM</option>
            <option value="HIGH">Priority: HIGH</option>
            <option value="URGENT">Priority: URGENT</option>
          </select>

          <select
            value={ticket.status}
            onChange={(e) => handleUpdate({ status: e.target.value as TicketStatus })}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none"
          >
            <option value="OPEN">Status: OPEN</option>
            <option value="IN_PROGRESS">Status: IN_PROGRESS</option>
            <option value="WAITING_USER">Status: WAITING_USER</option>
            <option value="RESOLVED">Status: RESOLVED</option>
            <option value="CLOSED">Status: CLOSED</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Conversation + Reply */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="border-b border-slate-100 pb-4">
            <span className="font-mono text-xs font-bold text-blue-600">
              {ticket.ticketNumber}
            </span>
            <h1 className="mt-1 text-lg font-bold text-slate-900">{ticket.subject}</h1>
          </div>

          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {messages.map((m) => {
              const isAdmin = m.senderRole === 'ADMIN';
              if (m.isInternalNote) {
                return (
                  <div key={m._id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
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
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      isAdmin
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {m.message && <p className="whitespace-pre-wrap">{m.message}</p>}
                    {m.attachments?.length > 0 && (
                      <div className="mt-1.5 space-y-1">
                        {m.attachments.map((a, idx) => (
                          <a
                            key={idx}
                            href={a.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block text-xs underline"
                          >
                            {a.name || 'Tệp đính kèm'}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="mt-1 text-[10px] text-slate-400">
                    {isAdmin ? 'Admin' : ticket.user?.fullName || 'User'} ·{' '}
                    {new Date(m.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Reply / Internal Note Form */}
          <form onSubmit={handleReply} className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsInternalNote(false)}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${
                  !isInternalNote
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                Phản hồi khách hàng
              </button>
              <button
                type="button"
                onClick={() => setIsInternalNote(true)}
                className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold ${
                  isInternalNote
                    ? 'bg-amber-100 text-amber-800'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <Lock size={11} />
                <span>Internal Note</span>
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
                      onClick={() => setAttachments((p) => p.filter((_, i) => i !== idx))}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <textarea
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={
                isInternalNote
                  ? 'Ghi chú nội bộ cho đội ngũ Admin...'
                  : 'Nhập phản hồi gửi khách hàng...'
              }
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                isInternalNote
                  ? 'border-amber-300 bg-amber-50/40 focus:border-amber-500'
                  : 'border-slate-200 focus:border-blue-500'
              }`}
            />

            <div className="flex items-center justify-between">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600">
                {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Paperclip size={14} />}
                <span>Đính kèm tệp</span>
                <input type="file" multiple onChange={handleFileUpload} className="hidden" />
              </label>

              <button
                type="submit"
                disabled={isSending || isUploading}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
                  isInternalNote
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {isSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>{isInternalNote ? 'Lưu ghi chú' : 'Gửi phản hồi'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Ticket Information */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit text-xs">
          <h3 className="text-sm font-bold text-slate-800">Thông tin Ticket</h3>
          <div className="space-y-2.5 text-slate-600">
            <div>
              <span className="text-slate-400 block">Khách hàng</span>
              <b className="text-slate-800">
                {ticket.user?.fullName || 'N/A'} ({ticket.user?.email})
              </b>
            </div>
            <div>
              <span className="text-slate-400 block">Danh mục</span>
              <b className="text-slate-800">{ticket.category?.name || '-'}</b>
            </div>
            <div>
              <span className="text-slate-400 block">Đơn hàng liên quan</span>
              <b className="text-slate-800">{ticket.relatedOrder?.orderCode || 'Không có'}</b>
            </div>
            <div>
              <span className="text-slate-400 block">Ngày tạo</span>
              <b className="text-slate-800">
                {new Date(ticket.createdAt).toLocaleString('vi-VN')}
              </b>
            </div>
            <div>
              <span className="text-slate-400 block">Cập nhật lần cuối</span>
              <b className="text-slate-800">
                {new Date(ticket.updatedAt).toLocaleString('vi-VN')}
              </b>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
