import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  CheckCircle2,
  Clock,
  Calendar,
  ArrowRight,
  FileDown,
  MapPin,
  Video,
  Home as HomeIcon,
  Building2,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import useAutoSync from '../../hooks/useAutoSync';
import { downloadBookingReceipt } from '../../utils/downloadReceipt';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatSessionMode,
  getModeBadgeClass,
} from '../../utils/formatters';
import LoadingSpinner from '../common/LoadingSpinner';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const MemberHomeView = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [scheduleFilter, setScheduleFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadMemberHome = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [bookRes, svcRes] = await Promise.all([
        api.get('/bookings/my-bookings'),
        api.get('/services'),
      ]);
      setBookings((bookRes.data.bookings || []).filter((b) => b.bookingStatus === 'CONFIRMED'));
      setServices((svcRes.data.services || []).slice(0, 6));
    } catch {
      // keep silent
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMemberHome({ silent: false });
  }, [loadMemberHome]);

  useAutoSync(() => loadMemberHome({ silent: true }), 15000);

  const nextVisit = bookings[0] || null;

  const filteredUpcoming = useMemo(() => {
    if (scheduleFilter === 'ONLINE') {
      return bookings.filter((b) => b.sessionMode === 'ONLINE');
    }
    if (scheduleFilter === 'OFFLINE') {
      return bookings.filter((b) => b.sessionMode === 'HOME' || b.sessionMode === 'CENTER');
    }
    return bookings;
  }, [bookings, scheduleFilter]);

  if (loading) return <LoadingSpinner message="Loading your ElderWell home..." />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink tracking-tight">
            {getGreeting()}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-base text-ink-muted">
            {bookings.length > 0
              ? `You have ${bookings.length} upcoming wellness ${
                  bookings.length === 1 ? 'session' : 'sessions'
                } scheduled.`
              : 'Explore our wellness services below to schedule your next session.'}
          </p>
        </div>

        <Link
          to="/dashboard/book"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-semibold text-white hover:bg-primary-hover transition shadow-sm shrink-0"
        >
          <PlusCircle className="w-5 h-5" />
          Book a Session
        </Link>
      </div>

      <section aria-label="Your Next Visit">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-ink">Your Next Visit</h2>
          {nextVisit && (
            <span className="text-xs font-semibold text-secondary">
              Ref: {nextVisit.bookingId}
            </span>
          )}
        </div>

        {nextVisit ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
                </span>
                <span className="text-sm font-medium text-ink-muted">
                  {formatDate(nextVisit.appointmentDate)} &bull; {formatTime(nextVisit.startTime)} -{' '}
                  {formatTime(nextVisit.endTime)}
                </span>
              </div>

              <h3 className="text-2xl font-bold text-ink">{nextVisit.service?.name}</h3>

              <p className="text-sm text-ink-muted flex items-center gap-2">
                {nextVisit.sessionMode === 'ONLINE' ? (
                  <>
                    <Video className="w-4 h-4 text-sky-600" />
                    <span>Guided Online Session &bull; {formatCurrency(nextVisit.amount)}</span>
                  </>
                ) : nextVisit.sessionMode === 'HOME' ? (
                  <>
                    <HomeIcon className="w-4 h-4 text-primary" />
                    <span>
                      Home Visit: {nextVisit.homeAddress?.addressLine},{' '}
                      {nextVisit.homeAddress?.city} ({nextVisit.homeAddress?.pinCode})
                    </span>
                  </>
                ) : (
                  <>
                    <Building2 className="w-4 h-4 text-secondary" />
                    <span>
                      Center Visit:{' '}
                      {nextVisit.centerDetails?.name || nextVisit.center?.name || 'ElderWell Center'}
                    </span>
                  </>
                )}
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/dashboard/bookings"
                  className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition"
                >
                  Manage / Reschedule
                </Link>
                <button
                  type="button"
                  onClick={() => downloadBookingReceipt({ booking: nextVisit, user })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50 transition"
                >
                  <FileDown className="w-4 h-4 text-secondary" />
                  PDF Receipt
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-surface border border-slate-200 p-4 lg:w-64 shrink-0 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Session Summary
              </p>
              <p className="text-base font-bold text-ink">
                {formatSessionMode(nextVisit.sessionMode)}
              </p>
              <p className="text-sm text-ink-muted">
                {nextVisit.service?.duration || 45} mins &bull; {nextVisit.paymentMethod} (
                {nextVisit.paymentStatus})
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center">
            <p className="text-base text-ink-muted">No upcoming appointments yet.</p>
            <Link
              to="/dashboard/book"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
            >
              Book Your First Session
            </Link>
          </div>
        )}
      </section>

      <section aria-label="Upcoming Schedule">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold text-ink">Upcoming Schedule</h2>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'ALL', label: `All Visits (${bookings.length})` },
              { id: 'OFFLINE', label: 'Home & Center' },
              { id: 'ONLINE', label: 'Online Sessions' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setScheduleFilter(pill.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition ${
                  scheduleFilter === pill.id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-ink-muted border-slate-200 hover:bg-slate-50'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {filteredUpcoming.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-sm text-ink-muted">
            No upcoming appointments match this filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredUpcoming.slice(0, 4).map((b) => (
              <div
                key={b._id}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-ink-muted flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-primary" />
                      {formatDate(b.appointmentDate)} &bull; {formatTime(b.startTime)}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getModeBadgeClass(
                        b.sessionMode
                      )}`}
                    >
                      {formatSessionMode(b.sessionMode)}
                    </span>
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-ink">{b.service?.name}</h3>
                  <p className="mt-1 text-sm text-ink-muted flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" />
                    <span>
                      {b.sessionMode === 'ONLINE'
                        ? 'Online Guided Session'
                        : b.sessionMode === 'HOME'
                        ? `PIN ${b.homeAddress?.pinCode || ''} • ${b.homeAddress?.city || ''}`
                        : b.centerDetails?.name || b.center?.name || 'ElderWell Center'}
                    </span>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    to="/dashboard/bookings"
                    className="rounded-lg bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-slate-200 transition"
                  >
                    View Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => downloadBookingReceipt({ booking: b, user })}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    PDF Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Book a Wellness Service">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-ink">Book a Therapy or Wellness Service</h2>
            <p className="text-sm text-ink-muted">
              Select any service below to pick a comfortable day, mode, and time.
            </p>
          </div>
          <Link
            to="/services"
            className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            See All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {services.slice(0, 3).map((s) => (
            <div
              key={s._id}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <span className="inline-block rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary mb-3">
                  {s.category}
                </span>
                <h3 className="text-lg font-bold text-ink">{s.name}</h3>
                <p className="mt-2 text-sm text-ink-muted line-clamp-3">{s.description}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm text-ink-muted inline-flex items-center gap-1">
                  <Clock className="w-4 h-4 text-primary" /> {s.duration} min &bull;{' '}
                  <strong className="text-ink">{formatCurrency(s.price)}</strong>
                </span>
                <Link
                  to={`/dashboard/book/${s._id}`}
                  className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  Book Now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default MemberHomeView;