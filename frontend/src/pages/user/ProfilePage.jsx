import { useState } from 'react';
import { UserCheck, KeyRound, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ErrorMessage from '../../components/common/ErrorMessage';

const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [ecName, setEcName] = useState(user?.emergencyContact?.name || '');
  const [ecPhone, setEcPhone] = useState(user?.emergencyContact?.phone || '');
  const [ecRelation, setEcRelation] = useState(user?.emergencyContact?.relation || '');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');

    try {
      setProfileLoading(true);
      const { data } = await api.put('/auth/profile', {
        name,
        phone,
        emergencyContact: {
          name: ecName,
          phone: ecPhone,
          relation: ecRelation,
        },
      });
      setUser(data.user);
      showToast(data.message || 'Profile & emergency contact saved!', 'success');
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Unable to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');

    try {
      setPwLoading(true);
      const { data } = await api.put('/auth/change-password', pwForm);
      showToast(data.message || 'Password updated successfully!', 'success');
      setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Unable to change password');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">My Profile &amp; Caregiver Info</h1>
        <p className="mt-1 text-base text-ink-muted">
          Manage your personal contact details, family emergency contact, and security settings.
        </p>
      </div>

      <form
        onSubmit={handleProfileSave}
        className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
      >
        <h2 className="text-xl font-bold text-ink flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-primary" />
          Personal Details
        </h2>

        <ErrorMessage message={profileError} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-base text-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Member Since</label>
            <input
              type="text"
              value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Active Member'}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-base text-slate-500"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-4">
          <h3 className="text-lg font-bold text-ink flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-secondary" />
            Emergency / Family Caregiver Contact
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Caregiver Name</label>
              <input
                type="text"
                value={ecName}
                onChange={(e) => setEcName(e.target.value)}
                placeholder="e.g., Rohan Sharma"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Caregiver Phone</label>
              <input
                type="tel"
                value={ecPhone}
                onChange={(e) => setEcPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Relationship</label>
              <input
                type="text"
                value={ecRelation}
                onChange={(e) => setEcRelation(e.target.value)}
                placeholder="Son / Daughter / Spouse"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={profileLoading}
          className="rounded-xl bg-primary px-6 py-3 text-base font-semibold text-white hover:bg-primary-hover transition disabled:opacity-60"
        >
          {profileLoading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      <form
        onSubmit={handlePasswordChange}
        className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5"
      >
        <h2 className="text-xl font-bold text-ink flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-secondary" />
          Change Password
        </h2>

        <ErrorMessage message={pwError} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Current Password</label>
            <input
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">New Password</label>
            <input
              type="password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">Confirm New Password</label>
            <input
              type="password"
              value={pwForm.confirmNewPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pwLoading}
          className="rounded-xl bg-secondary px-6 py-3 text-base font-semibold text-white hover:bg-secondary-hover transition disabled:opacity-60"
        >
          {pwLoading ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
};

export default ProfilePage;