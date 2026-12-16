import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

const MagicLoginVerify = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    const email = searchParams.get('email');
    const token = searchParams.get('token');

    if (!email || !token) {
      setError('Invalid magic sign-in link.');
      return;
    }

    const verify = async () => {
      try {
        const { data } = await api.post('/auth/magic-link/verify', { email, token });
        setUser(data.user);
        navigate(data.user?.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
      } catch (err) {
        setError(err.response?.data?.message || 'Magic link is invalid or expired.');
      }
    };

    verify();
  }, [searchParams, navigate, setUser]);

  if (!error) {
    return <LoadingSpinner fullScreen message="Signing you in securely..." />;
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-surface">
      <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 shadow-sm text-center space-y-5">
        <ErrorMessage message={error} />
        <Link
          to="/login"
          className="inline-block rounded-xl bg-primary px-6 py-3 text-base font-semibold text-white"
        >
          Return to Sign In
        </Link>
      </div>
    </div>
  );
};

export default MagicLoginVerify;