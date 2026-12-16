import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { formatCurrency, formatDate, formatTime, getStatusBadgeClass } from '../../utils/formatters';

const ManageBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [bookingIdQuery, setBookingIdQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/admin/bookings', {
        params: {
          bookingId: bookingIdQuery || undefined,
          date: dateFilter || undefined,
          status: statusFilter,
        },
      });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadBookings, 250);
    return () => clearTimeout(timer);
  }, [bookingIdQuery, dateFilter, statusFilter]);

  const handleStatusUpdate = async (id, bookingStatus) => {
    try {
      setError('');
      await api.patch(`/admin/bookings/${id}/status`, { bookingStatus });
      await loadBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update booking status');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Booking Management</h1>
        <p className="mt-1 text-base text-ink-muted">
          Track all appointments, filter by date or status, and mark completed sessions.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                <th className="py-3 pr-4">User</th>
                <th className="py-3 pr-4">Service</th>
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
                    <p className="text-xs text-ink-muted">{b.user?.phone}</p>
                  </td>
                  <td className="py-4 pr-4">{b.service?.name}</td>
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
        </div>
      )}
    </div>
  );
};

export default ManageBookingsPage;