import { useEffect, useState } from 'react';
import { FileDown, Star } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Modal from '../../components/common/Modal';
import { downloadBookingReceipt } from '../../utils/downloadReceipt';
import { formatCurrency, formatDate, formatTime, formatSessionMode, getModeBadgeClass, getStatusBadgeClass } from '../../utils/formatters';

const BookingHistoryPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        setLoading(true);
        const [histRes, payRes] = await Promise.all([
          api.get('/bookings/history'),
          api.get('/payments/my-payments'),
        ]);
        setBookings(histRes.data.bookings || []);
        setPayments(payRes.data.payments || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load booking history');
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, []);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget?.service?._id) return;
    if (comment.trim().length < 5) {
      showToast('Please write at least 5 characters for your review.', 'error');
      return;
    }

    try {
      setSubmittingReview(true);
      const { data } = await api.post('/reviews', {
        serviceId: reviewTarget.service._id,
        rating,
        comment: comment.trim(),
      });
      showToast(data.message || 'Review submitted!', 'success');
      setReviewTarget(null);
      setComment('');
      setRating(5);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading booking & payment history..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Booking &amp; Payment History</h1>
        <p className="mt-1 text-base text-ink-muted">
          Download receipts, review completed sessions, and inspect payment records.
        </p>
      </div>

      <ErrorMessage message={error} />

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-4">Past Appointments</h2>

        {bookings.length === 0 ? (
          <p className="text-base text-ink-muted py-4">
            No completed or cancelled appointments yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-sm text-ink-muted">
                  <th className="py-3 pr-4">Booking ID</th>
                  <th className="py-3 pr-4">Service &amp; Mode</th>
                  <th className="py-3 pr-4">Appointment</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-base">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-4 pr-4 font-semibold text-ink">{b.bookingId}</td>
                    <td className="py-4 pr-4"><p className="font-medium text-ink">{b.service?.name}</p><span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getModeBadgeClass(b.sessionMode)}`}>{formatSessionMode(b.sessionMode)}</span></td>
                    <td className="py-4 pr-4 text-sm text-ink-muted">
                      {formatDate(b.appointmentDate)} ({formatTime(b.startTime)})
                    </td>
                    <td className="py-4 pr-4 font-semibold">{formatCurrency(b.amount)}</td>
                    <td className="py-4 pr-4">
                      <span
                        className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                          b.bookingStatus
                        )}`}
                      >
                        {b.bookingStatus}
                      </span>
                    </td>
                    <td className="py-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => downloadBookingReceipt({ booking: b, user })}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                      >
                        <FileDown className="w-3.5 h-3.5" /> Receipt
                      </button>
                      {b.bookingStatus === 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewTarget(b);
                            setRating(5);
                            setComment('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> Leave Review
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-4">Payment Records</h2>

        {payments.length === 0 ? (
          <p className="text-base text-ink-muted py-4">No payment records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-sm text-ink-muted">
                  <th className="py-3 pr-4">Booking Ref</th>
                  <th className="py-3 pr-4">Service &amp; Mode</th>
                  <th className="py-3 pr-4">Method</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-base">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="py-4 pr-4 font-semibold">{p.booking?.bookingId || '—'}</td>
                    <td className="py-4 pr-4">{p.booking?.service?.name || '—'}</td>
                    <td className="py-4 pr-4">{p.method}</td>
                    <td className="py-4 pr-4 font-semibold">{formatCurrency(p.amount)}</td>
                    <td className="py-4 pr-4">
                      <span
                        className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                          p.status
                        )}`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-4">
                      <span
                        className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                          p.refundStatus
                        )}`}
                      >
                        {p.refundStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Rate ${reviewTarget?.service?.name || 'Service'}`}
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-ink mb-2">Select Rating</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1.5 rounded-lg hover:bg-amber-50 transition"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Your Feedback</label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share how this wellness session helped you..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-base font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className="rounded-xl bg-primary px-6 py-2.5 text-base font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default BookingHistoryPage;