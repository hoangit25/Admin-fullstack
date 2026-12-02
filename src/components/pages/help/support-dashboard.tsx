import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import {
  Ticket,
  Clock,
  CheckCircle2,
  MessageSquare,
  AlertCircle,
  Loader2,
  ArrowRight,
  Inbox,
} from 'lucide-react';
import StatCard from '../../commons/starcarf';
import { useSupportDashboardQuery } from '../../../hooks/useSupport';

const STATUS_LABEL: Record<string, string> = {
  OPEN: 'Mới mở',
  IN_PROGRESS: 'Đang xử lý',
  WAITING_USER: 'Chờ khách',
  RESOLVED: 'Đã giải quyết',
  CLOSED: 'Đã đóng',
};

export default function SupportDashboardPage() {
  const [days, setDays] = useState(14);
  const { data, isLoading, error: queryError } = useSupportDashboardQuery(days);
  const error = queryError
    ? (queryError as any)?.message || 'Không thể tải dữ liệu Support Dashboard'
    : null;

  const kpi = data?.kpi;

  return (
    <div className="w-full space-y-6 lg:space-y-8">
      {/* Header + Quick Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-800">
            Support Center & Helpdesk
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Theo dõi Ticket hỗ trợ, Live Chat và hiệu suất phản hồi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
          >
            <option value={7}>7 ngày qua</option>
            <option value={14}>14 ngày qua</option>
            <option value={30}>30 ngày qua</option>
          </select>

          <Link
            to="/admin/support/chat"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Inbox size={15} />
            <span>Mở Chat Inbox</span>
          </Link>

          <Link
            to="/admin/support/tickets"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            <Ticket size={15} />
            <span>Quản lý Tickets</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          icon={Ticket}
          color="bg-blue-500"
          value={isLoading ? '...' : String(kpi?.totalTickets ?? 0)}
          label="Tổng số Ticket"
        />
        <StatCard
          icon={AlertCircle}
          color="bg-amber-500"
          value={isLoading ? '...' : String(kpi?.openTickets ?? 0)}
          label="Ticket đang mở (Open)"
        />
        <StatCard
          icon={Clock}
          color="bg-indigo-500"
          value={isLoading ? '...' : String(kpi?.inProgressTickets ?? 0)}
          label="Đang xử lý (In Progress)"
        />
        <StatCard
          icon={CheckCircle2}
          color="bg-emerald-500"
          value={isLoading ? '...' : String(kpi?.resolvedTickets ?? 0)}
          label="Đã giải quyết (Resolved)"
        />
        <StatCard
          icon={MessageSquare}
          color="bg-purple-500"
          value={isLoading ? '...' : String(kpi?.activeLiveChats ?? 0)}
          label="Live Chat đang hoạt động"
        />
        <StatCard
          icon={Clock}
          color="bg-slate-600"
          value={isLoading ? '...' : `${kpi?.avgResponseMinutes ?? 0} phút`}
          label="Thời gian phản hồi TB"
        />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-gray-800">
            Ticket & Tin nhắn hỗ trợ theo ngày
          </h2>
          <p className="text-xs text-gray-400 mb-4">
            Thống kê số lượng Ticket mới và tin nhắn trao đổi
          </p>
          <div className="h-[260px]">
            {isLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 size={24} className="animate-spin text-blue-600" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.timeline || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => String(v).slice(5).split('-').reverse().join('/')}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="tickets"
                    name="Ticket mới"
                    stroke="#3B82F6"
                    strokeWidth={2.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="messages"
                    name="Tin nhắn"
                    stroke="#10B981"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-gray-800">Phân bổ trạng thái Ticket</h2>
          <p className="text-xs text-gray-400 mb-4">Tỷ lệ các trạng thái hiện tại</p>
          <div className="h-[260px]">
            {isLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 size={24} className="animate-spin text-blue-600" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={(data?.statusDistribution || []).map((s) => ({
                    name: STATUS_LABEL[s.status] || s.status,
                    count: s.count,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Số lượng" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Recent Tickets */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-gray-800">Hoạt động Ticket gần đây</h2>
          <Link
            to="/admin/support/tickets"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
          >
            <span>Xem tất cả</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        <div className="divide-y divide-gray-100">
          {(data?.recentTickets || []).length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-400">Chưa có Ticket nào</p>
          ) : (
            data!.recentTickets.map((t) => (
              <Link
                key={t._id}
                to={`/admin/support/tickets/${t._id}`}
                className="flex items-center justify-between py-3 hover:bg-gray-50 px-2 rounded-lg transition"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">
                    <span className="font-mono text-xs text-blue-600 mr-2">
                      {t.ticketNumber}
                    </span>
                    {t.subject}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {t.user?.fullName || t.user?.email} ·{' '}
                    {new Date(t.updatedAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  {STATUS_LABEL[t.status] || t.status}
                </span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
