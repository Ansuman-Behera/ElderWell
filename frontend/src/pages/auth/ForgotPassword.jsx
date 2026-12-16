import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import ErrorMessage from '../../components/common/ErrorMessage';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^\S+@\S+\.\S+$/.test(cleaned)) {
      setError('Please enter a valid registered email address.');
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post('/auth/forgot-password', { email: cleaned });
      navigate('/verify-reset-otp', {
        state: {
          email: cleaned,
          resendCooldown: data.resendCooldownSeconds || 60,
          expiresIn: data.expiresInSeconds || 300,
          infoMessage: data.message,
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-surface">
      <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-light text-secondary mb-4">
            <KeyRound className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Forgot Password</h1>
          <p className="mt-2 text-base text-ink-muted">
            Enter your registered email address to receive a 6-digit password reset OTP
          </p>
        </div>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-base font-medium text-ink mb-1.5">
              Registered Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-lg font-semibold text-white hover:bg-primary-hover transition disabled:opacity-60"
          >
            <Mail className="w-5 h-5" />
            {loading ? 'Sending OTP...' : 'Send OTP'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-base font-semibold text-ink-muted hover:text-primary"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;