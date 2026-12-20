import { useEffect, useState } from 'react';
import { MapPin, Building2, Plus } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Modal from '../../components/common/Modal';

const ManageLocationsPage = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState('pins'); // 'pins' | 'centers'
  const [areas, setAreas] = useState([]);
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pinModal, setPinModal] = useState(false);
  const [pinForm, setPinForm] = useState({
    pinCode: '',
    city: '',
    state: 'Odisha',
    homeVisitAvailable: true,
    isActive: true,
  });

  const [centerModal, setCenterModal] = useState(false);
  const [centerForm, setCenterForm] = useState({
    name: '',
    address: '',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pinCode: '',
    phone: '',
    isActive: true,
  });

  const loadLocations = async () => {
    try {
      setLoading(true);
      const [areaRes, centerRes] = await Promise.all([
        api.get('/locations/admin/service-areas'),
        api.get('/locations/admin/centers'),
      ]);
      setAreas(areaRes.data.serviceAreas || []);
      setCenters(centerRes.data.centers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load locations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLocations();
  }, []);

  const handleCreatePin = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/locations/admin/service-areas', pinForm);
      showToast(data.message || 'PIN code added!', 'success');
      setPinModal(false);
      setPinForm({ pinCode: '', city: '', state: 'Odisha', homeVisitAvailable: true, isActive: true });
      await loadLocations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add PIN code', 'error');
    }
  };

  const toggleAreaHomeVisit = async (area) => {
    try {
      await api.put(`/locations/admin/service-areas/${area._id}`, {
        homeVisitAvailable: !area.homeVisitAvailable,
      });
      showToast(`Updated ${area.pinCode}`, 'info');
      await loadLocations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleCreateCenter = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/locations/admin/centers', centerForm);
      showToast(data.message || 'Wellness center added!', 'success');
      setCenterModal(false);
      setCenterForm({
        name: '',
        address: '',
        city: 'Bhubaneswar',
        state: 'Odisha',
        pinCode: '',
        phone: '',
        isActive: true,
      });
      await loadLocations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add center', 'error');
    }
  };

  const toggleCenterStatus = async (center) => {
    try {
      await api.put(`/locations/admin/centers/${center._id}`, { isActive: !center.isActive });
      showToast(`${center.name} updated`, 'info');
      await loadLocations();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  if (loading) return <LoadingSpinner message="Loading PIN codes and wellness centers..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">PIN Codes &amp; Wellness Centers</h1>
          <p className="mt-1 text-base text-ink-muted">
            Control Home Visit PIN-code coverage and manage physical ElderWell centers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (tab === 'pins' ? setPinModal(true) : setCenterModal(true))}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-semibold text-white hover:bg-primary-hover transition"
        >
          <Plus className="w-5 h-5" />
          {tab === 'pins' ? 'Add PIN Code' : 'Add Wellness Center'}
        </button>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setTab('pins')}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold border transition ${
            tab === 'pins'
              ? 'bg-primary text-white border-primary'
              : 'bg-white text-ink border-slate-300 hover:bg-slate-50'
          }`}
        >
          <MapPin className="w-4 h-4" />
          PIN Serviceability ({areas.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('centers')}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold border transition ${
            tab === 'centers'
              ? 'bg-primary text-white border-primary'
              : 'bg-white text-ink border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Wellness Centers ({centers.length})
        </button>
      </div>

      <ErrorMessage message={error} />

      {tab === 'pins' ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-ink-muted">
                <th className="py-3 pr-4">PIN Code</th>
                <th className="py-3 pr-4">City</th>
                <th className="py-3 pr-4">State</th>
                <th className="py-3 pr-4">Home Visit</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-base">
              {areas.map((a) => (
                <tr key={a._id}>
                  <td className="py-4 pr-4 font-bold text-ink">{a.pinCode}</td>
                  <td className="py-4 pr-4">{a.city}</td>
                  <td className="py-4 pr-4 text-ink-muted">{a.state}</td>
                  <td className="py-4 pr-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        a.homeVisitAvailable && a.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {a.homeVisitAvailable && a.isActive ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="py-4">
                    <button
                      type="button"
                      onClick={() => toggleAreaHomeVisit(a)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      {a.homeVisitAvailable ? 'Disable Home Visit' : 'Enable Home Visit'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-ink-muted">
                <th className="py-3 pr-4">Center Name</th>
                <th className="py-3 pr-4">Address</th>
                <th className="py-3 pr-4">PIN Code</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-base">
              {centers.map((c) => (
                <tr key={c._id}>
                  <td className="py-4 pr-4 font-bold text-ink">{c.name}</td>
                  <td className="py-4 pr-4 text-sm text-ink-muted">
                    {c.address}, {c.city}, {c.state}
                  </td>
                  <td className="py-4 pr-4 font-semibold">{c.pinCode}</td>
                  <td className="py-4 pr-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-4">
                    <button
                      type="button"
                      onClick={() => toggleCenterStatus(c)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      {c.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={pinModal} onClose={() => setPinModal(false)} title="Add Serviceable PIN Code">
        <form onSubmit={handleCreatePin} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink mb-1">6-Digit PIN Code *</label>
            <input
              type="text"
              maxLength={6}
              required
              value={pinForm.pinCode}
              onChange={(e) => setPinForm({ ...pinForm, pinCode: e.target.value.replace(/\D/g, '') })}
              placeholder="e.g. 751015"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink mb-1">City / Area *</label>
            <input
              type="text"
              required
              value={pinForm.city}
              onChange={(e) => setPinForm({ ...pinForm, city: e.target.value })}
              placeholder="e.g. Bhubaneswar (Jayadev Vihar)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink mb-1">State *</label>
            <input
              type="text"
              required
              value={pinForm.state}
              onChange={(e) => setPinForm({ ...pinForm, state: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPinModal(false)}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-base font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-primary px-6 py-2.5 text-base font-semibold text-white"
            >
              Save PIN Code
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={centerModal} onClose={() => setCenterModal(false)} title="Add Wellness Center">
        <form onSubmit={handleCreateCenter} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink mb-1">Center Name *</label>
            <input
              type="text"
              required
              value={centerForm.name}
              onChange={(e) => setCenterForm({ ...centerForm, name: e.target.value })}
              placeholder="e.g. ElderWell Jayadev Vihar Center"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink mb-1">Address *</label>
            <input
              type="text"
              required
              value={centerForm.address}
              onChange={(e) => setCenterForm({ ...centerForm, address: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">City *</label>
              <input
                type="text"
                required
                value={centerForm.city}
                onChange={(e) => setCenterForm({ ...centerForm, city: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">PIN Code *</label>
              <input
                type="text"
                maxLength={6}
                required
                value={centerForm.pinCode}
                onChange={(e) => setCenterForm({ ...centerForm, pinCode: e.target.value.replace(/\D/g, '') })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCenterModal(false)}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-base font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-primary px-6 py-2.5 text-base font-semibold text-white"
            >
              Save Center
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageLocationsPage;