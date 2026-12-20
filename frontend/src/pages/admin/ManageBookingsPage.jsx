import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useAutoSync from '../../hooks/useAutoSync';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Pagination from '../../components/common/Pagination';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatSessionMode,
  getModeBadgeClass,
  getStatusBadgeClass,
} from '../../utils/formatters';

const ManageBookingsPage = () => {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [bookingIdQuery, setBookingIdQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = async (targetPage = page, { silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const { data } = await api.get('/admin/bookings', {
        params: {
          bookingId: bookingIdQuery || undefined,
          date: dateFilter || undefined,
          sessionMode: modeFilter,
          status: statusFilter,
          page: targetPage,
          limit: 10,
        },
      });
      setBookings(data.bookings || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Unable to load bookings');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    const timer = setTimeout(() => loadBookings(1, { silent: false }), 250);
    return () => clearTimeout(timer);
  }, [bookingIdQuery, dateFilter, modeFilter, statusFilter]);

  useAutoSync(() => loadBookings(page, { silent: true }), 15000);

  const handlePageChange = (newPage) => {
    setPage(newPage);
    loadBookings(newPage, { silent: false });
  };

  const handleStatusUpdate = async (id, bookingStatus) => {
    try {
      setError('');
      const { data } = await api.patch(`/admin/bookings/${id}/status`, { bookingStatus });
      showToast(data.message || `Marked ${bookingStatus}`, 'success');
      await loadBookings(page, { silent: true });
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update booking status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Booking Management</h1>
        <p className="mt-1 text-base text-ink-muted">
          Filter appointments by session mode (Home / Center / Online), date, or status.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={bookingIdQuery}
            onChange={(e) => setBookingIdQuery(e.target.value)}
            placeholder="Search Booking ID (EW-...)"
            className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-base"
          />
        </div>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white"
        >
          <option value="ALL">All Session Modes</option>
          <option value="HOME">Home Visit</option>
          <option value="CENTER">Center Visit</option>
          <option value="ONLINE">Online Session</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="PENDING_PAYMENT">Pending Payment</option>
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading bookings..." />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-ink-muted">
                <th className="py-3 pr-4">Booking ID</th>
                <th className="py-3 pr-4">Member</th>
                <th className="py-3 pr-4">Service &amp; Mode</th>
                <th className="py-3 pr-4">Schedule</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm sm:text-base">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="py-4 pr-4 font-semibold">{b.bookingId}</td>
                  <td className="py-4 pr-4">
                    <p className="font-semibold text-ink">{b.user?.name}</p>
                    <p className="text-xs text-ink-muted">{b.user?.phone || 'No phone'}</p>
                    {b.user?.emergencyContact?.phone && (
                      <p className="text-xs text-secondary">
                        ICE: {b.user.emergencyContact.name} ({b.user.emergencyContact.phone})
                      </p>
                    )}
                  </td>
                  <td className="py-4 pr-4">
                    <p className="font-medium text-ink">{b.service?.name}</p>
                    <span
                      className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getModeBadgeClass(
                        b.sessionMode
                      )}`}
                    >
                      {formatSessionMode(b.sessionMode)}
                    </span>
                    {b.sessionMode === 'HOME' && b.homeAddress?.pinCode && (
                      <p className="text-xs text-ink-muted mt-1">
                        PIN {b.homeAddress.pinCode} • {b.homeAddress.addressLine}
                      </p>
                    )}
                    {b.sessionMode === 'CENTER' && (b.centerDetails?.name || b.center?.name) && (
                      <p className="text-xs text-ink-muted mt-1">
                        {b.centerDetails?.name || b.center?.name}
                      </p>
                    )}
                  </td>
                  <td className="py-4 pr-4 text-sm">
                    <p>{formatDate(b.appointmentDate)}</p>
                    <p className="text-ink-muted">{formatTime(b.startTime)}</p>
                  </td>
                  <td className="py-4 pr-4 text-sm">
                    <p className="font-semibold">{formatCurrency(b.amount)}</p>
                    <p className="text-ink-muted">{b.paymentMethod} &bull; {b.paymentStatus}</p>
                  </td>
                  <td className="py-4 pr-4">
                    <span
                      className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                        b.bookingStatus
                      )}`}
                    >
                      {b.bookingStatus}
                    </span>
                  </td>
                  <td className="py-4">
                    {b.bookingStatus === 'CONFIRMED' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(b._id, 'COMPLETED')}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(b._id, 'CANCELLED')}
                          className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">No actions</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
};

export default ManageBookingsPage;