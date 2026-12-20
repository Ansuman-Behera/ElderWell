import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../../services/api';
import ServiceCard from '../../components/common/ServiceCard';
import SkeletonCard from '../../components/common/SkeletonCard';
import ErrorMessage from '../../components/common/ErrorMessage';
import SeoHead from '../../components/common/SeoHead';

const ServicesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategory = searchParams.get('category') || 'ALL';

  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(urlCategory);
  const [sort, setSort] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setCategory(urlCategory);
  }, [urlCategory]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchServices = async () => {
      try {
        setLoading(true);
        setError('');
        const { data } = await api.get('/services', {
          params: { search, category, sort },
          signal: controller.signal,
        });
        setServices(data.services || []);
        if (data.categories) setCategories(data.categories);
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setError(err.response?.data?.message || 'Failed to load wellness services');
        }
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchServices, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 animate-fade-up">
      <SeoHead
        title="Senior Wellness Services"
        description="Browse active physiotherapy, chair yoga, nutrition, mental wellness, and senior fitness programs with real-time slot availability."
        canonicalPath="/services"
      />

      <div className="mb-10">
        <span className="inline-block rounded-full bg-primary-light px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
          ElderWell Care Programs
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-ink">Senior Wellness Services</h1>
        <p className="mt-2 text-lg text-ink-muted">
          Explore active wellness programs tailored for comfort, mobility, and holistic senior care.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 mb-10 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search physiotherapy, yoga..."
            className="w-full rounded-xl border border-slate-300 pl-11 pr-4 py-3 text-base focus:border-primary focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            const val = e.target.value;
            setCategory(val);
            if (val === 'ALL') setSearchParams({});
            else setSearchParams({ category: val });
          }}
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
          <option value="">Sort: Recommended</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <SkeletonCard count={6} />
      ) : services.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
          <p className="text-lg font-medium text-ink">No wellness services match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('ALL');
              setSort('');
              setSearchParams({});
            }}
            className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-base font-semibold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service) => (
            <ServiceCard key={service._id} service={service} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ServicesPage;