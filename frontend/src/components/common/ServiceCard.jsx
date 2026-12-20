import { Link } from 'react-router-dom';
import { Clock, ArrowRight, CalendarCheck, Star } from 'lucide-react';
import { formatCurrency, formatSessionMode, getModeBadgeClass } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80';

const ServiceCard = ({ service }) => {
  const { user } = useAuth();
  const bookPath =
    user?.role === 'USER'
      ? `/dashboard/book/${service._id}`
      : `/services/${service._id}`;
  const modes = service.availableModes?.length ? service.availableModes : ['ONLINE'];

  return (
    <article className="group flex flex-col rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
      <div className="relative h-52 w-full overflow-hidden bg-slate-100">
        <img
          src={service.image || FALLBACK_IMAGE}
          alt={service.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur px-3 py-1 text-xs font-semibold text-secondary shadow-sm">
          {service.category}
        </span>
        <span
          className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
            service.isActive ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'
          }`}
        >
          {service.isActive ? 'Available' : 'Unavailable'}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-xl font-bold text-ink group-hover:text-primary transition-colors line-clamp-2">
            {service.name}
          </h3>
          {service.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-800 shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {service.averageRating}
            </span>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {modes.map((m) => (
            <span
              key={m}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getModeBadgeClass(
                m
              )}`}
            >
              {formatSessionMode(m)}
            </span>
          ))}
        </div>

        <p className="mt-3 text-base text-ink-muted line-clamp-3 flex-1">
          {service.description}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <Clock className="w-4 h-4 text-primary" />
            <span>{service.duration} mins</span>
          </div>
          <span className="text-xl font-bold text-primary">
            {formatCurrency(service.price)}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link
            to={`/services/${service._id}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-ink hover:bg-slate-50 transition"
          >
            Details
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link
            to={bookPath}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-hover active:scale-[0.98] transition"
          >
            <CalendarCheck className="w-4 h-4" />
            Book Now
          </Link>
        </div>
      </div>
    </article>
  );
};

export default ServiceCard;