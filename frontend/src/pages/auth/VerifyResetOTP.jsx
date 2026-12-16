import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Clock, RotateCw, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import ErrorMessage from '../../components/common/ErrorMessage';

const VerifyResetOTP = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [expirySeconds, setExpirySeconds] = useState(location.state?.expiresIn || 300);
  const [resendSeconds, setResendSeconds] = useState(location.state?.resendCooldown || 60);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState(location.state?.infoMessage || '');

  useEffect(() => {
    if (expirySeconds <= 0) return;
    const timer = setInterval(() => {
      setExpirySeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [expirySeconds]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (expirySeconds <= 0) {
      setError('OTP has expired. Please click Resend OTP.');
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post('/auth/verify-reset-otp', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      navigate('/reset-password', {
        replace: true,
        state: {
          email: email.trim().toLowerCase(),
          resetToken: data.resetToken,
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendSeconds > 0 || !email.trim()) return;
    setError('');
    setInfoMsg('');

    try {
      setResending(true);
      const { data } = await api.post('/auth/resend-reset-otp', {
        email: email.trim().toLowerCase(),
      });
      setInfoMsg(data.message || 'If registered, a new OTP has been sent.');
      setExpirySeconds(data.expiresInSeconds || 300);
      setResendSeconds(data.resendCooldownSeconds || 60);
      setOtp('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-surface">
      <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-light text-secondary mb-4">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Verify Reset OTP</h1>
          <p className="mt-2 text-base text-ink-muted">
            Enter the 6-digit code sent to{' '}
            <strong className="text-ink">{email || 'your email'}</strong>
          </p>
        </div>

        <div
          className={`mb-5 flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            expirySeconds > 0
              ? 'border-emerald-200 bg-primary-light text-primary'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <Clock className="w-4 h-4" />
          {expirySeconds > 0
            ? `OTP valid for ${formatTime(expirySeconds)}`
            : 'OTP expired — please click Resend OTP'}
        </div>

        <ErrorMessage message={error} />

        {infoMsg && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800 text-sm">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-5 space-y-5">
          {!location.state?.email && (
            <div>
              <label className="block text-base font-medium text-ink mb-1">Registered Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-base font-medium text-ink mb-1.5">6-Digit OTP</label>
            <input
              type="text"
              maxLength={6}
              inputMode="numeric"
              disabled={expirySeconds <= 0}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full rounded-xl border border-slate-300 px-4 py-3.5 text-center text-2xl font-bold tracking-widest focus:border-primary focus:outline-none disabled:bg-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={loading || expirySeconds <= 0}
            className="w-full rounded-xl bg-primary px-6 py-3.5 text-lg font-semibold text-white hover:bg-primary-hover transition disabled:opacity-50"
          >
            {loading ? 'Verifying OTP...' : 'Verify OTP'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <Link
            to="/forgot-password"
            className="inline-flex items-center gap-1 font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" /> Change Email
          </Link>

          <button
            type="button"
            disabled={resendSeconds > 0 || resending}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline disabled:text-slate-400 disabled:no-underline"
          >
            <RotateCw className={`w-4 h-4 ${resending ? 'animate-spin' : ''}`} />
            {resendSeconds > 0 ? `Resend OTP in ${resendSeconds}s` : 'Resend OTP'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerifyResetOTP;