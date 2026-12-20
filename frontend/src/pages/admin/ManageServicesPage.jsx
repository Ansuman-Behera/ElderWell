import { useEffect, useState } from 'react';
import { Plus, Pencil, Ban } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Modal from '../../components/common/Modal';
import {
  formatCurrency,
  formatSessionMode,
  getModeBadgeClass,
} from '../../utils/formatters';

const CATEGORIES = [
  'Physiotherapy',
  'Yoga and Meditation',
  'Nutrition Consultation',
  'General Wellness',
  'Mental Wellness Support',
  'Senior Fitness',
];

const MODES = ['HOME', 'CENTER', 'ONLINE'];

const EMPTY_FORM = {
  name: '',
  category: CATEGORIES[0],
  availableModes: ['ONLINE'],
  price: '',
  duration: '45',
  image: '',
  description: '',
  benefits: '',
  isActive: true,
};

const ManageServicesPage = () => {
  const { showToast } = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadServices = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/services', { params: { includeInactive: true } });
      setServices(data.services || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (service) => {
    setEditingId(service._id);
    setForm({
      name: service.name || '',
      category: service.category || CATEGORIES[0],
      availableModes: service.availableModes?.length ? service.availableModes : ['ONLINE'],
      price: String(service.price ?? ''),
      duration: String(service.duration ?? '45'),
      image: service.image || '',
      description: service.description || '',
      benefits: (service.benefits || []).join('\n'),
      isActive: Boolean(service.isActive),
    });
    setFormError('');
    setModalOpen(true);
  };

  const toggleMode = (mode) => {
    setForm((prev) => {
      const exists = prev.availableModes.includes(mode);
      const next = exists
        ? prev.availableModes.filter((m) => m !== mode)
        : [...prev.availableModes, mode];
      return { ...prev, availableModes: next };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (form.availableModes.length === 0) {
      setFormError('Select at least one session mode (Home, Center, or Online).');
      return;
    }

    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/services/${editingId}`, form);
        showToast('Service updated successfully!', 'success');
      } else {
        await api.post('/services', form);
        showToast('Service created successfully!', 'success');
      }
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await api.delete(`/services/${id}`);
      showToast('Service deactivated', 'info');
      await loadServices();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to deactivate service');
    }
  };

  if (loading) return <LoadingSpinner message="Loading wellness services..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Service Management</h1>
          <p className="mt-1 text-base text-ink-muted">
            Configure service details, pricing, and available session modes (Home / Center / Online).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-semibold text-white hover:bg-primary-hover transition"
        >
          <Plus className="w-5 h-5" />
          Add New Service
        </button>
      </div>

      <ErrorMessage message={error} />

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-sm text-ink-muted">
              <th className="py-3 pr-4">Service</th>
              <th className="py-3 pr-4">Category</th>
              <th className="py-3 pr-4">Available Modes</th>
              <th className="py-3 pr-4">Price</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-base">
            {services.map((s) => (
              <tr key={s._id}>
                <td className="py-4 pr-4">
                  <p className="font-semibold text-ink">{s.name}</p>
                  <p className="text-xs text-ink-muted">{s.duration} mins</p>
                </td>
                <td className="py-4 pr-4 text-sm text-ink-muted">{s.category}</td>
                <td className="py-4 pr-4">
                  <div className="flex flex-wrap gap-1">
                    {(s.availableModes || ['ONLINE']).map((m) => (
                      <span
                        key={m}
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getModeBadgeClass(
                          m
                        )}`}
                      >
                        {formatSessionMode(m)}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-4 pr-4 font-semibold text-primary">{formatCurrency(s.price)}</td>
                <td className="py-4 pr-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {s.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                  >
                    <Pencil className="w-4 h-4" /> Edit
                  </button>
                  {s.isActive && (
                    <button
                      type="button"
                      onClick={() => handleDeactivate(s._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Ban className="w-4 h-4" /> Deactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Wellness Service' : 'Add Wellness Service'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <ErrorMessage message={formError} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Service Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Price (INR) *</label>
              <input
                type="number"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Duration (minutes) *</label>
              <input
                type="number"
                min="10"
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-2">
              Available Session Modes *
            </label>
            <div className="flex flex-wrap gap-3">
              {MODES.map((m) => (
                <label
                  key={m}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={form.availableModes.includes(m)}
                    onChange={() => toggleMode(m)}
                    className="h-4 w-4 accent-primary"
                  />
                  {formatSessionMode(m)}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1">Image URL</label>
            <input
              type="url"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="https://images.unsplash.com/..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1">Description *</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1">
              Benefits (one per line)
            </label>
            <textarea
              rows={3}
              value={form.benefits}
              onChange={(e) => setForm({ ...form, benefits: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>

          <label className="flex items-center gap-2 text-base font-medium text-ink">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Service is Active &amp; Available for Booking
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-base font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-primary px-6 py-2.5 text-base font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Service'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageServicesPage;