import { useEffect, useState } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { formatCurrency, formatDate, formatTime, getStatusBadgeClass } from '../../utils/formatters';

const BookingHistoryPage = () => {
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  if (loading) return <LoadingSpinner message="Loading booking & payment history..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Booking &amp; Payment History</h1>
        <p className="mt-1 text-base text-ink-muted">
          Review completed appointments, cancelled bookings, and payment receipts.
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
                  <th className="py-3 pr-4">Service</th>
                  <th className="py-3 pr-4">Appointment</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-base">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-4 pr-4 font-semibold text-ink">{b.bookingId}</td>
                    <td className="py-4 pr-4">{b.service?.name}</td>
                    <td className="py-4 pr-4 text-sm text-ink-muted">
                      {formatDate(b.appointmentDate)} ({formatTime(b.startTime)})
                    </td>
                    <td className="py-4 pr-4 font-semibold">{formatCurrency(b.amount)}</td>
                    <td className="py-4 pr-4 text-sm">
                      {b.paymentMethod} ({b.paymentStatus})
                    </td>
                    <td className="py-4">
                      <span
                        className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                          b.bookingStatus
                        )}`}
                      >
                        {b.bookingStatus}
                      </span>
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
                  <th className="py-3 pr-4">Service</th>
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
    </div>
  );
};

export default BookingHistoryPage;