import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartHandshake, MailCheck, Eye, EyeOff } from 'lucide-react';
import api from '../../services/api';
import ErrorMessage from '../../components/common/ErrorMessage';

const TRUSTED_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'yahoo.in',
  'yahoo.co.in',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'zohomail.in',
  'rediffmail.com',
  'aol.com',
  'gmx.com',
];

const RegisterPage = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const digits = form.phone.replace(/[\s+\-()]/g, '');

    if (!name || !email || !digits || !form.password || !form.confirmPassword) {
      setError('All fields are required.');
      return;
    }
    if (!/^[A-Za-z][A-Za-z\s.'-]{1,78}[A-Za-z.]$/.test(name)) {
      setError('Please enter a valid full name (letters and spaces only).');
      return;
    }
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) || email.includes('..')) {
      setError('Please enter a valid email address.');
      return;
    }

    const domain = email.split('@')[1];
    const isInstitutional = /\.(edu|edu\.in|ac\.in|gov\.in|nic\.in)$/.test(domain);
    if (!TRUSTED_DOMAINS.includes(domain) && !isInstitutional) {
      setError(
        'Temporary or unverified email domains are blocked. Please use Gmail, Outlook, Yahoo, iCloud, Proton, or an institutional email.'
      );
      return;
    }

    if (!/^\d{10,15}$/.test(digits) || /^(\d)\1+$/.test(digits) || digits === '1234567890') {
      setError('Please enter a valid 10 to 15 digit phone number.');
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.password)) {
      setError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post('/auth/register', {
        ...form,
        name,
        email,
      });
      navigate('/verify-registration-otp', {
        state: {
          email: data.email || email,
          resendCooldown: data.resendCooldownSeconds || 60,
          expiresIn: data.expiresInSeconds || 300,
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-surface">
      <div className="max-w-lg w-full rounded-2xl bg-white border border-slate-200 p-8 shadow-sm animate-fade-up">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary mb-4">
            <HeartHandshake className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Create Your Account</h1>
          <p className="mt-2 text-base text-ink-muted">
            Join ElderWell to book and manage senior wellness sessions
          </p>
        </div>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-base font-medium text-ink mb-1">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Ramesh Sharma"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-base font-medium text-ink mb-1">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@gmail.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-base font-medium text-ink mb-1">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-base font-medium text-ink mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 chars, uppercase, lowercase & number"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 text-base focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-ink p-1"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-base font-medium text-ink mb-1">Confirm Password</label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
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
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-lg font-semibold text-white hover:bg-primary-hover transition disabled:opacity-60"
          >
            <MailCheck className="w-5 h-5" />
            {loading ? 'Sending Verification OTP...' : 'Continue & Verify Email'}
          </button>
        </form>

        <p className="mt-6 text-center text-base text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;