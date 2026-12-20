import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import api from '../../services/api';
import useAutoSync from '../../hooks/useAutoSync';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Pagination from '../../components/common/Pagination';
import { formatCurrency, getStatusBadgeClass } from '../../utils/formatters';

const ManagePaymentsPage = () => {
  const { showToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayments = async (targetPage = page, { silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const { data } = await api.get('/admin/payments', {
        params: {
          method: methodFilter,
          status: statusFilter,
          page: targetPage,
          limit: 10,
        },
      });
      setPayments(data.payments || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Unable to load payment records');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    loadPayments(1);
  }, [methodFilter, statusFilter]);

  useAutoSync(() => loadPayments(page, { silent: true }), 15000);

  const handleCodCollect = async (id) => {
    try {
      const { data } = await api.patch(`/admin/payments/${id}/cod-collect`);
      showToast(data.message || 'COD collection recorded!', 'success');
      await loadPayments(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to verify COD collection', 'error');
    }
  };

  const handleRefundProcess = async (id) => {
    try {
      const { data } = await api.patch(`/admin/payments/${id}/refund`);
      showToast(data.message || 'Refund marked as processed!', 'success');
      await loadPayments(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to mark refund processed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Payment Management</h1>
        <p className="mt-1 text-base text-ink-muted">
          Track Razorpay transactions, verify Cash on Delivery collections, and process refunds.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white"
        >
          <option value="ALL">All Payment Methods</option>
          <option value="PREPAID">Razorpay Prepaid</option>
          <option value="COD">Cash on Delivery (COD)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading payment records..." />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-ink-muted">
                <th className="py-3 pr-4">Booking Ref</th>
                <th className="py-3 pr-4">User</th>
                <th className="py-3 pr-4">Method</th>
                <th className="py-3 pr-4">Transaction ID</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Refund</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm sm:text-base">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="py-4 pr-4 font-semibold">{p.booking?.bookingId || '—'}</td>
                  <td className="py-4 pr-4">{p.user?.name || '—'}</td>
                  <td className="py-4 pr-4 font-medium">{p.method}</td>
                  <td className="py-4 pr-4 text-xs font-mono text-ink-muted">
                    {p.razorpayPaymentId || p.razorpayOrderId || 'COD-OFFLINE'}
                  </td>
                  <td className="py-4 pr-4 font-semibold">{formatCurrency(p.amount)}</td>
                  <td className="py-4 pr-4">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                        p.status
                      )}`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-4 pr-4">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                        p.refundStatus
                      )}`}
                    >
                      {p.refundStatus}
                    </span>
                  </td>
                  <td className="py-4 flex flex-wrap gap-2">
                    {p.method === 'COD' &&
                      p.status === 'PENDING' &&
                      p.booking?.bookingStatus !== 'CANCELLED' && (
                        <button
                          type="button"
                          onClick={() => handleCodCollect(p._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Record COD Paid
                        </button>
                      )}
                    {p.refundStatus === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => handleRefundProcess(p._id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Mark Refunded
                      </button>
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
            onPageChange={(p) => {
              setPage(p);
              loadPayments(p);
            }}
          />
        </div>
      )}
    </div>
  );
};

export default ManagePaymentsPage;