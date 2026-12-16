import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../../services/api';
import ServiceCard from '../../components/common/ServiceCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

const BrowseServicesPage = () => {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [sort, setSort] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadServices = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/services', { params: { search, category, sort } });
        setServices(data.services || []);
        if (data.categories) setCategories(data.categories);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load services');
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(loadServices, 250);
    return () => clearTimeout(timer);
  }, [search, category, sort]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">Browse Wellness Services</h1>
        <p className="mt-1 text-base text-ink-muted">
          Select any wellness service below to check open slots and book an appointment.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services..."
            className="w-full rounded-xl border border-slate-300 pl-11 pr-4 py-3 text-base focus:border-primary focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base bg-white focus:border-primary focus:outline-none"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base bg-white focus:border-primary focus:outline-none"
        >
          <option value="">Sort: Default</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading wellness services..." />
      ) : services.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-ink-muted">
          No active wellness services found matching your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {services.map((s) => (
            <ServiceCard key={s._id} service={s} />
          ))}
        </div>
      )}
    </div>
  );
};

export default BrowseServicesPage;