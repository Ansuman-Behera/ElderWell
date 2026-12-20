import { useEffect, useState } from 'react';
import {
  Users,
  HeartPulse,
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../../services/api';
import useAutoSync from '../../hooks/useAutoSync';
import DashboardCard from '../../components/common/DashboardCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { formatCurrency } from '../../utils/formatters';

const PIE_COLORS = ['#059669', '#0F766E', '#EF4444', '#F59E0B'];

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Unable to load admin analytics');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard({ silent: false });
  }, []);

  useAutoSync(() => fetchDashboard({ silent: true }), 15000);

  if (loading) return <LoadingSpinner message="Loading ElderWell analytics..." />;
  if (error) return <ErrorMessage message={error} />;
  if (!data) return null;

  const { overview, charts } = data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Admin Analytics Dashboard <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-semibold text-primary align-middle"><span className="h-2 w-2 rounded-full bg-primary animate-pulse" />Live 15s</span></h1>
        <p className="mt-1 text-base text-ink-muted">
          Live overview of registered seniors, wellness services, bookings, and revenue.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <DashboardCard title="Registered Users" value={overview.totalUsers} icon={Users} accent="emerald" />
        <DashboardCard title="Active Services" value={overview.totalServices} icon={HeartPulse} accent="teal" />
        <DashboardCard title="Total Bookings" value={overview.totalBookings} icon={CalendarCheck} accent="emerald" />
        <DashboardCard title="Upcoming Bookings" value={overview.upcomingBookings} icon={Clock} accent="teal" />
        <DashboardCard title="Completed Bookings" value={overview.completedBookings} icon={CheckCircle2} accent="emerald" />
        <DashboardCard title="Cancelled Bookings" value={overview.cancelledBookings} icon={XCircle} accent="red" />
        <DashboardCard
          title="Collected Revenue"
          value={formatCurrency(overview.totalRevenue)}
          icon={IndianRupee}
          accent="emerald"
        />
        <DashboardCard
          title="Pending COD Payments"
          value={formatCurrency(overview.pendingPaymentsAmount)}
          subtitle={`${overview.pendingPaymentsCount} pending collections`}
          icon={Wallet}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-ink mb-4">Monthly Bookings &amp; Revenue</h2>
          {charts.monthlyStats.length === 0 ? (
            <p className="text-base text-ink-muted py-12 text-center">No booking statistics yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="bookings" name="Bookings" fill="#059669" radius={[6, 6, 0, 0]} />
                  <Bar yAxisId="right" dataKey="revenue" name="Revenue (INR)" fill="#0F766E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-ink mb-4">Booking Status Distribution</h2>
          {charts.statusDistribution.length === 0 ? (
            <p className="text-base text-ink-muted py-12 text-center">No booking records yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.statusDistribution}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {charts.statusDistribution.map((entry, idx) => (
                      <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-ink mb-4">Most Popular Wellness Services</h2>
        {charts.popularServices.length === 0 ? (
          <p className="text-base text-ink-muted py-8 text-center">No confirmed service bookings yet.</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.popularServices}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="Bookings Count" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;