import { useEffect, useState } from 'react';
import { Search, History, ShieldAlert, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { formatCurrency, formatDate, getStatusBadgeClass } from '../../utils/formatters';

const ManageUsersPage = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [historyModal, setHistoryModal] = useState({ open: false, user: null, bookings: [] });

  const loadUsers = async (targetPage = page) => {
    try {
      setLoading(true);
      const { data } = await api.get('/admin/users', {
        params: {
          search: search || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          page: targetPage,
          limit: 10,
        },
      });
      setUsers(data.users || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    const timer = setTimeout(() => loadUsers(1), 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const handleToggleStatus = async (userId) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/status`);
      showToast(data.message || 'User status updated', 'info');
      await loadUsers(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update user status', 'error');
    }
  };

  const openUserHistory = async (userId) => {
    try {
      const { data } = await api.get(`/admin/users/${userId}/bookings`);
      setHistoryModal({ open: true, user: data.user, bookings: data.bookings || [] });
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to load user booking history', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">User Management</h1>
        <p className="mt-1 text-base text-ink-muted">
          Search senior member accounts, inspect booking histories, and manage access.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-base"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white"
        >
          <option value="all">All Accounts</option>
          <option value="active">Active Only</option>
          <option value="inactive">Deactivated Only</option>
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading registered users..." />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-ink-muted">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Phone</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-base">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-4 pr-4 font-semibold text-ink">{u.name}</td>
                  <td className="py-4 pr-4 text-sm text-ink-muted">{u.email}</td>
                  <td className="py-4 pr-4">{u.phone || '—'}</td>
                  <td className="py-4 pr-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="py-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openUserHistory(u._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      <History className="w-4 h-4" /> Bookings
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(u._id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold ${
                        u.isActive
                          ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {u.isActive ? (
                        <>
                          <ShieldAlert className="w-4 h-4" /> Deactivate
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" /> Activate
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            onPageChange={(p) => {
              setPage(p);
              loadUsers(p);
            }}
          />
        </div>
      )}

      <Modal
        isOpen={historyModal.open}
        onClose={() => setHistoryModal({ open: false, user: null, bookings: [] })}
        title={`Booking History — ${historyModal.user?.name || ''}`}
        maxWidth="max-w-2xl"
      >
        {historyModal.bookings.length === 0 ? (
          <p className="text-base text-ink-muted">This user has not placed any bookings yet.</p>
        ) : (
          <div className="space-y-3">
            {historyModal.bookings.map((b) => (
              <div
                key={b._id}
                className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-ink">{b.service?.name}</p>
                  <p className="text-sm text-ink-muted">
                    {b.bookingId} &bull; {formatDate(b.appointmentDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary">{formatCurrency(b.amount)}</p>
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                      b.bookingStatus
                    )}`}
                  >
                    {b.bookingStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ManageUsersPage;