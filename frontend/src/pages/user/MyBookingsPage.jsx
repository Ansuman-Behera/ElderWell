import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, XCircle, PlusCircle, FileDown, CalendarClock } from 'lucide-react';
import api from '../../services/api';
import useAutoSync from '../../hooks/useAutoSync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Modal from '../../components/common/Modal';
import { downloadBookingReceipt } from '../../utils/downloadReceipt';
import { formatCurrency, formatDate, formatTime, formatSessionMode, getModeBadgeClass, getStatusBadgeClass } from '../../utils/formatters';

const MyBookingsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedNewSlotId, setSelectedNewSlotId] = useState('');
  const [loadingReschedule, setLoadingReschedule] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const loadBookings = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const { data } = await api.get('/bookings/my-bookings');
      setBookings(data.bookings || []);
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Unable to load your bookings');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings({ silent: false });
  }, []);

  useAutoSync(() => loadBookings({ silent: true }), 15000);

  const openRescheduleModal = async (booking) => {
    setRescheduleTarget(booking);
    setSelectedNewSlotId('');
    setAvailableSlots([]);
    try {
      setLoadingReschedule(true);
      const { data } = await api.get('/slots/available', {
        params: { serviceId: booking.service?._id, sessionMode: booking.sessionMode || 'ONLINE', ...(booking.sessionMode === 'CENTER' && (booking.center?._id || booking.center) ? { centerId: booking.center?._id || booking.center } : {}) },
      });
      const currentSlotId = booking.slot?._id || booking.slot;
      const filtered = (data.slots || []).filter(
        (s) => s.isBookable && s._id !== currentSlotId
      );
      setAvailableSlots(filtered);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to load slots', 'error');
    } finally {
      setLoadingReschedule(false);
    }
  };

  const handleReschedule = async () => {
    if (!rescheduleTarget || !selectedNewSlotId) return;
    try {
      setRescheduling(true);
      const { data } = await api.patch(`/bookings/${rescheduleTarget._id}/reschedule`, {
        newSlotId: selectedNewSlotId,
      });
      showToast(data.message || 'Appointment rescheduled!', 'success');
      setRescheduleTarget(null);
      await loadBookings();
    } catch (err) {
      showToast(err.response?.data?.message || 'Reschedule failed', 'error');
    } finally {
      setRescheduling(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      const { data } = await api.patch(`/bookings/${cancelTarget._id}/cancel`, {
        reason: cancelReason,
      });
      showToast(data.message || 'Booking cancelled.', 'info');
      setCancelTarget(null);
      setCancelReason('');
      await loadBookings();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to cancel booking', 'error');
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
            Download PDF receipts, reschedule to another slot, or cancel eligible bookings.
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
                    className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${getModeBadgeClass(
                      b.sessionMode
                    )}`}
                  >
                    {formatSessionMode(b.sessionMode)}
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

              <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3">
                <p className="text-2xl font-bold text-primary">{formatCurrency(b.amount)}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadBookingReceipt({ booking: b, user })}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-ink hover:bg-slate-50 transition"
                  >
                    <FileDown className="w-4 h-4 text-secondary" />
                    PDF Receipt
                  </button>

                  {b.bookingStatus === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() => openRescheduleModal(b)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-primary-light px-3.5 py-2 text-sm font-semibold text-primary hover:bg-emerald-100 transition"
                    >
                      <CalendarClock className="w-4 h-4" />
                      Reschedule
                    </button>
                  )}

                  {b.bookingStatus !== 'COMPLETED' && b.bookingStatus !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(b)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule — ${rescheduleTarget?.service?.name || ''}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-muted">
            Current Slot: <strong className="text-ink">{formatDate(rescheduleTarget?.appointmentDate)}</strong> at{' '}
            <strong className="text-ink">{formatTime(rescheduleTarget?.startTime)}</strong>
          </p>

          {loadingReschedule ? (
            <LoadingSpinner message="Loading open slots..." />
          ) : availableSlots.length === 0 ? (
            <p className="text-base text-ink-muted">
              No other open slots available right now for this service.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {availableSlots.map((slot) => (
                <button
                  key={slot._id}
                  type="button"
                  onClick={() => setSelectedNewSlotId(slot._id)}
                  className={`w-full rounded-xl border p-3.5 text-left flex items-center justify-between transition ${
                    selectedNewSlotId === slot._id
                      ? 'border-primary bg-primary-light ring-2 ring-primary/30'
                      : 'border-slate-200 hover:border-primary'
                  }`}
                >
                  <div>
                    <p className="font-bold text-ink">{formatDate(slot.date)}</p>
                    <p className="text-sm text-ink-muted">
                      {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-primary">
                    {slot.remainingSpots} left
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-base font-semibold"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!selectedNewSlotId || rescheduling}
              onClick={handleReschedule}
              className="rounded-xl bg-primary px-5 py-2.5 text-base font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {rescheduling ? 'Updating...' : 'Confirm Reschedule'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Cancel Modal */}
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