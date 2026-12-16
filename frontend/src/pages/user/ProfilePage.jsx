import { useState } from 'react';
import { UserCheck, KeyRound, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ErrorMessage from '../../components/common/ErrorMessage';

const ProfilePage = () => {
  const { user, setUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileMsg('');

    try {
      setProfileLoading(true);
      const { data } = await api.put('/auth/profile', { name, phone });
      setUser(data.user);
      setProfileMsg(data.message || 'Profile updated successfully.');
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Unable to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwMsg('');

    try {
      setPwLoading(true);
      const { data } = await api.put('/auth/change-password', pwForm);
      setPwMsg(data.message || 'Password changed successfully.');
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
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">My Profile &amp; Security</h1>
        <p className="mt-1 text-base text-ink-muted">
          Keep your contact details and account password up to date.
        </p>
      </div>

      <form
        onSubmit={handleProfileSave}
        className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5"
      >
        <h2 className="text-xl font-bold text-ink flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-primary" />
          Personal Details
        </h2>

        <ErrorMessage message={profileError} />
        {profileMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-emerald-800 text-base">
            <CheckCircle2 className="w-5 h-5 text-primary" />
            <span>{profileMsg}</span>
          </div>
        )}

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
            <label className="block text-sm font-semibold text-ink mb-1.5">Account Role</label>
            <input
              type="text"
              value={user?.role || ''}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-base text-slate-500"
            />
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
        {pwMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-emerald-800 text-base">
            <CheckCircle2 className="w-5 h-5 text-primary" />
            <span>{pwMsg}</span>
          </div>
        )}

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