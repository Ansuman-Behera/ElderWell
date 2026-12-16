import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, XCircle, PlusCircle } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate, formatTime, getStatusBadgeClass } from '../../utils/formatters';

const MyBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/bookings/my-bookings');
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      setError('');
      const { data } = await api.patch(`/bookings/${cancelTarget._id}/cancel`, {
        reason: cancelReason,
      });
      setFeedback(data.message || 'Booking cancelled successfully.');
      setCancelTarget(null);
      setCancelReason('');
      await loadBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your upcoming bookings..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Upcoming Appointments</h1>
          <p className="mt-1 text-base text-ink-muted">
            View appointment details, payment status, or cancel eligible bookings.
          </p>
        </div>
        <Link
          to="/dashboard/book"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-semibold text-white hover:bg-primary-hover transition"
        >
          <PlusCircle className="w-5 h-5" />
          New Booking
        </Link>
      </div>

      <ErrorMessage message={error} />

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-800 text-base">
          {feedback}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
          <p className="text-lg font-medium text-ink">No upcoming appointments found.</p>
          <Link
            to="/dashboard/book"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-white"
          >
            Book Your First Session
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary bg-secondary-light px-3 py-1 rounded-full">
                    {b.bookingId}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                      b.bookingStatus
                    )}`}
                  >
                    {b.bookingStatus}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                      b.paymentStatus
                    )}`}
                  >
                    {b.paymentMethod} &bull; {b.paymentStatus}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-ink">{b.service?.name}</h2>

                <div className="flex flex-wrap items-center gap-5 text-base text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-primary" />
                    {formatDate(b.appointmentDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-primary" />
                    {formatTime(b.startTime)} - {formatTime(b.endTime)}
                  </span>
                </div>
              </div>

              <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3">
                <p className="text-2xl font-bold text-primary">{formatCurrency(b.amount)}</p>
                {b.bookingStatus !== 'COMPLETED' && b.bookingStatus !== 'CANCELLED' && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(b)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 transition"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Appointment"
      >
        <div className="space-y-4">
          <p className="text-base text-ink-muted">
            Are you sure you want to cancel{' '}
            <strong className="text-ink">{cancelTarget?.service?.name}</strong> on{' '}
            <strong className="text-ink">{formatDate(cancelTarget?.appointmentDate)}</strong>?
          </p>
          {cancelTarget?.paymentMethod === 'PREPAID' && cancelTarget?.paymentStatus === 'PAID' && (
            <p className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-800">
              Since this appointment was prepaid, a refund request will be initiated automatically.
            </p>
          )}
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Reason for Cancellation (Optional)
            </label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g., Rescheduling for next week..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-base font-semibold text-ink"
            >
              Keep Appointment
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleConfirmCancel}
              className="rounded-xl bg-red-600 px-5 py-2.5 text-base font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MyBookingsPage;