import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import useAutoSync from '../../hooks/useAutoSync';
import DashboardCard from '../../components/common/DashboardCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { formatCurrency, formatDate, formatTime, getStatusBadgeClass } from '../../utils/formatters';

const UserDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, upcoming: 0, completed: 0, cancelled: 0 });
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [historyRes, upcomingRes] = await Promise.all([
        api.get('/bookings/history'),
        api.get('/bookings/my-bookings'),
      ]);
      setStats(historyRes.data.stats || { total: 0, upcoming: 0, completed: 0, cancelled: 0 });
      setUpcomingBookings(
        (upcomingRes.data.bookings || []).filter((b) => b.bookingStatus === 'CONFIRMED')
      );
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Unable to load dashboard overview');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard({ silent: false });
  }, [loadDashboard]);

  useAutoSync(() => loadDashboard({ silent: true }), 15000);

  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const todayBookings = upcomingBookings.filter((b) => b.appointmentDate === todayIst);

  if (loading) return <LoadingSpinner message="Loading your wellness overview..." />;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-ink">
              Welcome back, {user?.name?.split(' ')[0]}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-semibold text-primary">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" /> Live
            </span>
          </div>
          <p className="mt-1 text-base text-ink-muted">
            Here is a clear summary of your wellness appointments and care schedule.
          </p>
        </div>
        <Link
          to="/dashboard/book"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-white hover:bg-primary-hover transition shadow-sm shrink-0"
        >
          <PlusCircle className="w-5 h-5" />
          Book Appointment
        </Link>
      </div>

      <ErrorMessage message={error} />

      {todayBookings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-base font-bold text-amber-950">
                Appointment Scheduled Today!
              </p>
              <p className="text-sm text-amber-800 mt-0.5">
                {todayBookings[0].service?.name} ({todayBookings[0].bookingId}) at{' '}
                <strong>{formatTime(todayBookings[0].startTime)}</strong>.
              </p>
            </div>
          </div>
          <Link
            to="/dashboard/bookings"
            className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition shrink-0 text-center"
          >
            View Details
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <DashboardCard title="Total Bookings" value={stats.total} icon={CalendarCheck} accent="emerald" />
        <DashboardCard title="Upcoming Sessions" value={stats.upcoming} icon={Clock} accent="teal" />
        <DashboardCard title="Completed Sessions" value={stats.completed} icon={CheckCircle2} accent="emerald" />
        <DashboardCard title="Cancelled" value={stats.cancelled} icon={XCircle} accent="red" />
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-ink">Upcoming Appointments</h2>
          <Link
            to="/dashboard/bookings"
            className="inline-flex items-center gap-1 text-base font-semibold text-primary hover:underline"
          >
            Manage All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {upcomingBookings.length === 0 ? (
          <div className="rounded-xl bg-surface border border-slate-200 p-8 text-center">
            <p className="text-base text-ink-muted">You have no upcoming appointments scheduled.</p>
            <Link
              to="/dashboard/services"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-base font-semibold text-white"
            >
              Browse Wellness Services
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {upcomingBookings.slice(0, 4).map((b) => (
              <div
                key={b._id}
                className="rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-bold text-ink">{b.service?.name}</h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                        b.bookingStatus
                      )}`}
                    >
                      {b.bookingStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">
                    Booking ID: <strong className="text-ink">{b.bookingId}</strong> &bull;{' '}
                    {formatDate(b.appointmentDate)} at {formatTime(b.startTime)}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-left sm:text-right">
                    <p className="text-base font-bold text-ink">{formatCurrency(b.amount)}</p>
                    <p className="text-xs font-medium text-ink-muted">
                      {b.paymentMethod} ({b.paymentStatus})
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserDashboard;