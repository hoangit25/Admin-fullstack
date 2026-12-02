import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Search, ArrowLeft, Ticket as TicketIcon } from 'lucide-react';
import { adminSupportService } from '../../../services/support.service';
import { useAdminTicketsQuery } from '../../../hooks/useSupport';
import type { HelpCategory } from '../../../types/support.type';

const STATUS_STYLE: Record<string, string> = {
  OPEN: 'bg-blue-50 text-blue-700 border-blue-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-200',
  WAITING_USER: 'bg-purple-50 text-purple-700 border-purple-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function AdminTicketManagementPage() {
  const [categories, setCategories] = useState<HelpCategory[]>([]);
  const [status, setStatus] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    adminSupportService.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading } = useAdminTicketsQuery({
    status,
    priority,
    categoryId: categoryId || undefined,
    search: debouncedSearch || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    page,
    limit: 10,
  });

  const tickets = data?.tickets || [];
  const totalPages = data?.meta?.totalPages || 1;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/support"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 mb-1"
          >
            <ArrowLeft size={14} />
            <span>Support Dashboard</span>
          </Link>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-800">
            Quản lý Support Tickets
          </h1>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative lg:col-span-2">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm mã Ticket hoặc tiêu đề..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none bg-white"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="OPEN">OPEN</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
          <option value="WAITING_USER">WAITING_USER</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="CLOSED">CLOSED</option>
        </select>

        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none bg-white"
        >
          <option value="ALL">Tất cả độ ưu tiên</option>
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
          <option value="URGENT">URGENT</option>
        </select>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none bg-white"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs outline-none"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={26} className="animate-spin text-blue-600" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <TicketIcon size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Không tìm thấy Ticket nào</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã Ticket</th>
                <th className="px-4 py-3">Tiêu đề</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Danh mục</th>
                <th className="px-4 py-3">Ưu tiên</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <tr key={t._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">
                    <Link to={`/admin/support/tickets/${t._id}`} className="hover:underline">
                      {t.ticketNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 max-w-xs truncate">
                    <Link to={`/admin/support/tickets/${t._id}`} className="hover:text-blue-600">
                      {t.subject}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {t.user?.fullName || t.user?.email}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{t.category?.name || '-'}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{t.priority}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_STYLE[t.status] || STATUS_STYLE.OPEN
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(t.updatedAt).toLocaleDateString('vi-VN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            Trước
          </button>
          <span className="px-3 py-1.5 text-xs text-slate-600">
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            Sau
          </button>
        </div>
      )}
    </div>
  );
}
