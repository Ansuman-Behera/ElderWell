import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, CheckCircle2, Calendar, ArrowLeft, CalendarCheck, Star } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatSessionMode,
  getModeBadgeClass,
} from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import SeoHead from '../../components/common/SeoHead';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80';

const ServiceDetailsPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [slots, setSlots] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const [svcRes, revRes] = await Promise.all([
          api.get(`/services/${id}`),
          api.get(`/reviews/service/${id}`),
        ]);
        setService(svcRes.data.service);
        setSlots(svcRes.data.availableSlots || []);
        setReviews(revRes.data.reviews || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load service details');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleBookClick = (slot) => {
    const query = slot
      ? `?slotId=${slot._id}&mode=${slot.sessionMode || 'ONLINE'}${
          slot.center?._id ? `&centerId=${slot.center._id}` : ''
        }`
      : '';
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/dashboard/book/${id}${query}` } } });
      return;
    }
    navigate(`/dashboard/book/${id}${query}`);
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

  const modes = service.availableModes?.length ? service.availableModes : ['ONLINE'];

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description,
    serviceType: service.category,
    provider: { '@type': 'MedicalOrganization', name: 'ElderWell' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: service.price,
      availability: service.isActive
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
    ...(service.reviewCount > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: service.averageRating,
        reviewCount: service.reviewCount,
      },
    }),
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-up">
      <SeoHead
        title={service.name}
        description={service.description.slice(0, 155)}
        canonicalPath={`/services/${service._id}`}
        structuredData={serviceJsonLd}
      />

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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-primary-light px-3.5 py-1 text-sm font-semibold text-primary">
                  {service.category}
                </span>
                {service.reviewCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    {service.averageRating} ({service.reviewCount} verified reviews)
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-3xl font-bold text-ink">{service.name}</h1>

              <div className="mt-3 flex flex-wrap gap-2">
                {modes.map((m) => (
                  <span
                    key={m}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${getModeBadgeClass(
                      m
                    )}`}
                  >
                    {formatSessionMode(m)}
                  </span>
                ))}
              </div>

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

          <div className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
            <h2 className="text-xl font-bold text-ink mb-5">
              Verified Member Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-base text-ink-muted">
                No reviews yet. Members can leave a review after completing a session.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="rounded-xl border border-slate-200 bg-surface p-5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <p className="font-bold text-ink">{rev.user?.name || 'ElderWell Member'}</p>
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="text-base text-ink-muted">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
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

            <div className="py-4 space-y-2 text-base text-ink">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-primary" />
                <span>Duration: <strong>{service.duration} minutes</strong></span>
              </div>
              <p className="text-xs text-ink-muted">
                {modes.includes('HOME') || modes.includes('CENTER')
                  ? 'Home & Center Visits support Online Payment + COD. Online sessions support Razorpay Online Payment.'
                  : 'Online sessions support secure Razorpay Online Payment.'}
              </p>
            </div>

            <button
              type="button"
              disabled={!service.isActive || user?.role === 'ADMIN'}
              onClick={() => handleBookClick(null)}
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
                    onClick={() => handleBookClick(slot)}
                    className="w-full text-left rounded-xl border border-slate-200 p-3.5 hover:border-primary hover:bg-primary-light/40 transition flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink">{formatDate(slot.date)}</p>
                      <p className="text-sm text-ink-muted">
                        {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                      </p>
                      <p className="text-xs font-medium text-secondary mt-0.5">
                        {formatSessionMode(slot.sessionMode)}
                        {slot.center?.name ? ` • ${slot.center.city}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-primary bg-primary-light px-2.5 py-1 rounded-full shrink-0">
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