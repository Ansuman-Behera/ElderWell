import { useEffect, useState } from 'react';
import { Plus, Pencil, Ban } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Modal from '../../components/common/Modal';
import { formatDate, formatTime } from '../../utils/formatters';

const isSlotEnded = (dateStr, startTimeStr) => {
  const now = new Date();
  const istParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const map = Object.fromEntries(istParts.map((p) => [p.type, p.value]));
  const today = `${map.year}-${map.month}-${map.day}`;
  const currentTime = `${map.hour === '24' ? '00' : map.hour}:${map.minute}`;
  return dateStr < today || (dateStr === today && startTimeStr <= currentTime);
};

const ManageSlotsPage = () => {
  const [slots, setSlots] = useState([]);
  const [services, setServices] = useState([]);
  const [filterService, setFilterService] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [form, setForm] = useState({
    serviceId: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '10:45',
    capacity: '3',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [slotsRes, servicesRes] = await Promise.all([
        api.get('/slots', {
          params: {
            includeInactive: true,
            serviceId: filterService || undefined,
            date: filterDate || undefined,
          },
        }),
        api.get('/services', { params: { includeInactive: true } }),
      ]);
      setSlots(slotsRes.data.slots || []);
      const svcList = servicesRes.data.services || [];
      setServices(svcList);
      if (!form.serviceId && svcList.length > 0) {
        setForm((prev) => ({ ...prev, serviceId: svcList[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load slots');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterService, filterDate]);

  const openCreateModal = () => {
    setEditingSlot(null);
    setForm({
      serviceId: services[0]?._id || '',
      date: new Date().toISOString().slice(0, 10),
      startTime: '10:00',
      endTime: '10:45',
      capacity: '3',
      isActive: true,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (slot) => {
    setEditingSlot(slot);
    setForm({
      serviceId: slot.service?._id || '',
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      capacity: String(slot.capacity),
      isActive: Boolean(slot.isActive),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      setSaving(true);
      if (editingSlot) {
        await api.put(`/slots/${editingSlot._id}`, form);
      } else {
        await api.post('/slots', form);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save slot');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await api.delete(`/slots/${id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to deactivate slot');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Appointment Slot Management</h1>
          <p className="mt-1 text-base text-ink-muted">
            Schedule non-overlapping service slots and manage booking capacity.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-semibold text-white hover:bg-primary-hover transition"
        >
          <Plus className="w-5 h-5" />
          Create Slot
        </button>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <select
          value={filterService}
          onChange={(e) => setFilterService(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white"
        >
          <option value="">All Services</option>
          {services.map((s) => (
            <option key={s._id} value={s._id}>{s.name}</option>
          ))}
        </select>
        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
        />
        <button
          type="button"
          onClick={() => {
            setFilterService('');
            setFilterDate('');
          }}
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-base font-semibold hover:bg-slate-50"
        >
          Clear Filters
        </button>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading appointment slots..." />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-ink-muted">
                <th className="py-3 pr-4">Service</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Time Window</th>
                <th className="py-3 pr-4">Booked / Cap</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-base">
              {slots.map((slot) => (
                <tr key={slot._id}>
                  <td className="py-4 pr-4 font-semibold text-ink">{slot.service?.name || '—'}</td>
                  <td className="py-4 pr-4">{formatDate(slot.date)}</td>
                  <td className="py-4 pr-4">
                    {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                  </td>
                  <td className="py-4 pr-4 font-semibold">
                    {slot.bookedCount} / {slot.capacity}
                  </td>
                  <td className="py-4 pr-4">
                    {(() => {
                      const ended = isSlotEnded(slot.date, slot.startTime);
                      if (!slot.isActive) {
                        return (
                          <span className="rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 text-slate-600">
                            Inactive
                          </span>
                        );
                      }
                      if (ended) {
                        return (
                          <span className="rounded-full px-3 py-1 text-xs font-semibold bg-amber-50 text-amber-700">
                            Ended
                          </span>
                        );
                      }
                      return (
                        <span className="rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700">
                          Active
                        </span>
                      );
                    })()}
                  </td>
                  <td className="py-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(slot)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      <Pencil className="w-4 h-4" /> Edit
                    </button>
                    {slot.isActive && (
                      <button
                        type="button"
                        onClick={() => handleDeactivate(slot._id)}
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
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSlot ? 'Edit Appointment Slot' : 'Create Appointment Slot'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <ErrorMessage message={formError} />

          <div>
            <label className="block text-sm font-semibold text-ink mb-1">Service *</label>
            <select
              disabled={Boolean(editingSlot)}
              value={form.serviceId}
              onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base bg-white disabled:bg-slate-100"
            >
              {services.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Capacity *</label>
              <input
                type="number"
                min="1"
                max="50"
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Start Time *</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">End Time *</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
          </div>

          {editingSlot && (
            <label className="flex items-center gap-2 text-base font-medium text-ink">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              Slot Active
            </label>
          )}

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
              {saving ? 'Saving...' : 'Save Slot'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageSlotsPage;