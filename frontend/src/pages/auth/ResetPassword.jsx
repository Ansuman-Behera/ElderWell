import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, Eye, EyeOff } from 'lucide-react';
import api from '../../services/api';
import ErrorMessage from '../../components/common/ErrorMessage';

const ResetPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || '';
  const resetToken = location.state?.resetToken || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!email || !resetToken) {
    return (
      <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-surface">
        <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 shadow-sm text-center">
          <h1 className="text-2xl font-bold text-ink">Reset Session Missing</h1>
          <p className="mt-2 text-base text-ink-muted">
            Please verify your email OTP before setting a new password.
          </p>
          <Link
            to="/forgot-password"
            className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 text-base font-semibold text-white"
          >
            Start Forgot Password
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(newPassword)) {
      setError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post('/auth/reset-password', {
        email,
        resetToken,
        newPassword,
        confirmNewPassword,
      });

      navigate('/login', {
        replace: true,
        state: {
          successMessage:
            data.message || 'Password reset successful! Please sign in with your new password.',
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-surface">
      <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary mb-4">
            <LockKeyhole className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Reset Password</h1>
          <p className="mt-2 text-base text-ink-muted">
            Create a strong new password for <strong className="text-ink">{email}</strong>
          </p>
        </div>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-base font-medium text-ink mb-1.5">New Password</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, uppercase, lowercase & number"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 text-base focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNew((p) => !p)}
                aria-label="Toggle new password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-ink p-1"
              >
                {showNew ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-base font-medium text-ink mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 text-base focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                aria-label="Toggle confirm password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-ink p-1"
              >
                {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary px-6 py-3.5 text-lg font-semibold text-white hover:bg-primary-hover transition disabled:opacity-60"
          >
            {loading ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;