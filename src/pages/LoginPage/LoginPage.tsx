import './LoginPage.css';
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../../contexts/AuthContext';
import { Button } from '../../components/Button/Button';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { Eye, EyeOff } from 'lucide-react';

function isSafeInternalPath(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    path.startsWith('/') &&
    !path.startsWith('//') &&
    path !== '/login' &&
    path !== '/register'
  );
}

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { from?: string; message?: string } | null) || null;

  useEffect(() => {
    const hidePassword = () => setShowPassword(false);
    hidePassword();
    window.addEventListener('pageshow', hidePassword);
    window.addEventListener('pagehide', hidePassword);
    window.addEventListener('popstate', hidePassword);
    return () => {
      window.removeEventListener('pageshow', hidePassword);
      window.removeEventListener('pagehide', hidePassword);
      window.removeEventListener('popstate', hidePassword);
    };
  }, [location.key]);

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'adopter' && isSafeInternalPath(state?.from)) {
        navigate(state.from, { replace: true });
      } else {
        navigate(getRoleHomePath(user.role), { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, state]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const loggedInUser = await login(email, password);
      if (loggedInUser?.role === 'adopter' && isSafeInternalPath(state?.from)) {
        navigate(state.from, { replace: true });
      } else {
        navigate(getRoleHomePath(loggedInUser?.role), { replace: true });
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-[#2A1A2A] p-8 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <img
              src="/images/sulfor-logo.jpeg"
              alt="SurFur Logo"
              className="h-14 w-auto object-contain rounded-2xl shadow-xs"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/images/surfur-logo.jpg';
              }}
            />
          </div>
          <h1 className="text-2xl font-black text-[#352633] dark:text-[#FCE4EC]">Log in to SurFur</h1>
          <p className="text-xs text-[#786875] dark:text-[#C9B8C7]">
            Access your saved favorites and track adoption applications.
          </p>
        </div>

        {state?.message && (
          <div className="p-3 rounded-2xl bg-[#FCE4EC] dark:bg-[#382338] border border-[#F1D5DF] dark:border-[#4D2E4D] text-xs font-semibold text-[#352633] dark:text-[#FCE4EC]">
            {state.message}
          </div>
        )}
        {error && <ErrorMessage message={error} />}

        <form onSubmit={handleSubmit} onReset={() => { setShowPassword(false); setEmail(''); setPassword(''); }} className="space-y-4 text-xs">
          <div>
            <label htmlFor="login-email" className="block font-bold text-[#352633] dark:text-[#FCE4EC] mb-1">Email Address</label>
            <input
              id="login-email"
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] bg-[#FCE4EC]/30 dark:bg-[#231423] text-[#352633] dark:text-[#FCE4EC] focus:ring-2 focus:ring-[#F48FB1] outline-none"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block font-bold text-[#352633] dark:text-[#FCE4EC] mb-1">Password</label>
            <div className="login-password-field">
            <input
              id="login-password"
              autoComplete="current-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="login-password-input w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] bg-[#FCE4EC]/30 dark:bg-[#231423] text-[#352633] dark:text-[#FCE4EC] focus:ring-2 focus:ring-[#F48FB1] outline-none"
              placeholder="••••••••"
            />
            <button
              type="button"
              className="login-password-toggle"
              aria-label={showPassword ? 'Hide Password' : 'Show Password'}
              aria-pressed={showPassword}
              aria-controls="login-password"
              onClick={() => setShowPassword(visible => !visible)}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
            </div>
          </div>

          <Button type="submit" size="md" className="w-full font-bold" isLoading={loading}>
            Sign In
          </Button>
        </form>

        <div className="text-center text-xs text-[#786875] dark:text-[#C9B8C7] pt-2 border-t border-[#F1D5DF] dark:border-[#4D2E4D]">
          Don't have an account?{' '}
          <Link to="/register" className="text-[#F4435A] dark:text-[#F48FB1] font-bold hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}
