import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, CheckCircle2, Calendar, ArrowLeft, CalendarCheck } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, formatTime } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80';

const ServiceDetailsPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/services/${id}`);
        setService(data.service);
        setSlots(data.availableSlots || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load service details');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleBookClick = (slotId) => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/dashboard/book/${id}` } } });
      return;
    }
    navigate(`/dashboard/book/${id}${slotId ? `?slotId=${slotId}` : ''}`);
  };

  if (loading) return <LoadingSpinner message="Loading service details..." />;
  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <ErrorMessage message={error} />
      </div>
    );
  }
  if (!service) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link
        to="/services"
        className="inline-flex items-center gap-2 text-base font-semibold text-ink-muted hover:text-primary mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to All Services
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
            <img
              src={service.image || FALLBACK_IMAGE}
              alt={service.name}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
              className="w-full h-72 sm:h-96 object-cover"
            />
            <div className="p-8">
              <span className="inline-block rounded-full bg-primary-light px-3.5 py-1 text-sm font-semibold text-primary">
                {service.category}
              </span>
              <h1 className="mt-3 text-3xl font-bold text-ink">{service.name}</h1>
              <p className="mt-4 text-lg text-ink-muted leading-relaxed">
                {service.description}
              </p>

              {service.benefits?.length > 0 && (
                <div className="mt-8">
                  <h2 className="text-xl font-bold text-ink mb-4">Key Wellness Benefits</h2>
                  <ul className="space-y-3">
                    {service.benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-3 text-base text-ink">
                        <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-1" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <span className="text-base text-ink-muted">Session Fee</span>
              <span className="text-3xl font-bold text-primary">
                {formatCurrency(service.price)}
              </span>
            </div>

            <div className="py-4 flex items-center gap-3 text-base text-ink">
              <Clock className="w-5 h-5 text-primary" />
              <span>Duration: <strong>{service.duration} minutes</strong></span>
            </div>

            <button
              type="button"
              disabled={!service.isActive || user?.role === 'ADMIN'}
              onClick={() => handleBookClick('')}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-lg font-semibold text-white hover:bg-primary-hover transition disabled:opacity-50"
            >
              <CalendarCheck className="w-5 h-5" />
              {user?.role === 'ADMIN' ? 'Admin View Only' : 'Book Appointment'}
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Upcoming Available Slots
            </h3>

            {slots.length === 0 ? (
              <p className="text-base text-ink-muted">
                No upcoming slots available right now. Please check back later.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {slots.slice(0, 8).map((slot) => (
                  <button
                    key={slot._id}
                    type="button"
                    disabled={user?.role === 'ADMIN'}
                    onClick={() => handleBookClick(slot._id)}
                    className="w-full text-left rounded-xl border border-slate-200 p-3.5 hover:border-primary hover:bg-primary-light/40 transition flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink">{formatDate(slot.date)}</p>
                      <p className="text-sm text-ink-muted">
                        {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-primary bg-primary-light px-2.5 py-1 rounded-full">
                      {slot.capacity - slot.bookedCount} left
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceDetailsPage;