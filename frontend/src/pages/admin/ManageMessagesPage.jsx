import { useEffect, useState } from 'react';
import { Mail, CheckCircle2, RotateCcw } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useAutoSync from '../../hooks/useAutoSync';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Pagination from '../../components/common/Pagination';

const ManageMessagesPage = () => {
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMessages = async (targetPage = page, { silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const { data } = await api.get('/admin/messages', {
        params: { status: statusFilter, page: targetPage, limit: 10 },
      });
      setMessages(data.messages || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Unable to load contact messages');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    loadMessages(1, { silent: false });
  }, [statusFilter]);

  useAutoSync(() => loadMessages(page, { silent: true }), 15000);

  const handleToggleStatus = async (id) => {
    try {
      const { data } = await api.patch(`/admin/messages/${id}/status`);
      showToast(data.message || 'Message status updated', 'success');
      await loadMessages(page, { silent: true });
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update message', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Contact Inquiries Inbox</h1>
          <p className="mt-1 text-base text-ink-muted">
            Read and respond to messages submitted through the public Contact page.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-base bg-white"
        >
          <option value="ALL">All Messages</option>
          <option value="NEW">New / Unread</option>
          <option value="REVIEWED">Reviewed</option>
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading contact messages..." />
      ) : messages.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-ink-muted">
          No contact inquiries found.
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div
              key={m._id}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col lg:flex-row lg:items-start justify-between gap-5"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                      m.status === 'NEW'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {m.status}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {new Date(m.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-ink">{m.subject}</h2>
                <p className="text-sm text-ink-muted">
                  From <strong className="text-ink">{m.name}</strong> ({m.email}
                  {m.phone ? ` • ${m.phone}` : ''})
                </p>
                <p className="mt-2 rounded-xl bg-surface border border-slate-200 p-4 text-base text-ink whitespace-pre-line">
                  {m.message}
                </p>
              </div>

              <div className="flex flex-row lg:flex-col gap-2 shrink-0">
                <a
                  href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition"
                >
                  <Mail className="w-4 h-4" /> Reply Email
                </a>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(m._id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50 transition"
                >
                  {m.status === 'NEW' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-primary" /> Mark Reviewed
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" /> Reopen
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            onPageChange={(p) => {
              setPage(p);
              loadMessages(p, { silent: false });
            }}
          />
        </div>
      )}
    </div>
  );
};

export default ManageMessagesPage;