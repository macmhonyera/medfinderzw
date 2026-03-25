import { useState, FormEvent } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/auth.context';

export function LoginPage() {
  const { login, user } = useAuth();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      // user state now set → <Navigate> above triggers redirect
    } catch {
      setError('Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-primary-700 flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden flex" style={{ minHeight: 420 }}>

        {/* ── Left decorative panel ── */}
        <div className="hidden md:flex w-5/12 bg-primary-700 flex-col justify-between p-8 relative overflow-hidden">

          {/* Decorative spheres */}
          <div
            className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full"
            style={{ background: 'radial-gradient(circle at 35% 35%, #2dd4bf, #0f766e 60%, #134e4a)' }}
          />
          <div
            className="absolute bottom-16 right-[-40px] w-40 h-40 rounded-full"
            style={{ background: 'radial-gradient(circle at 35% 30%, #5eead4, #0d9488 55%, #0f766e)' }}
          />
          <div
            className="absolute top-6 right-6 w-20 h-20 rounded-full opacity-40"
            style={{ background: 'radial-gradient(circle at 35% 35%, #99f6e4, #0f766e)' }}
          />

          {/* Text content */}
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-8">
              <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 ring-2 ring-white/20">
                <img src="/logo.png" alt="MedFinderZW" className="w-full h-full object-cover" />
              </div>
              <span className="text-white font-bold text-sm">MedFinderZW</span>
            </div>
            <h2 className="text-white text-2xl font-bold leading-snug">WELCOME</h2>
            <p className="text-primary-200 text-xs mt-1 font-medium tracking-wide uppercase">Pharmacy Portal</p>
            <p className="text-primary-300 text-xs mt-4 leading-relaxed max-w-[180px]">
              Manage your inventory, reservations and patient visibility in real time.
            </p>
          </div>
        </div>

        {/* ── Right form panel ── */}
        <div className="flex-1 flex flex-col justify-center px-10 py-10">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Sign in</h1>
          <p className="text-gray-400 text-sm mb-7">Access your pharmacy dashboard</p>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 mb-5 text-sm text-red-700">
              <svg className="w-4 h-4 shrink-0 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Email */}
            <div className="flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-3 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100 transition bg-gray-50 focus-within:bg-white">
              <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                autoComplete="email"
                placeholder="Email address"
                className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
              />
            </div>

            {/* Password */}
            <div className="flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-3 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100 transition bg-gray-50 focus-within:bg-white">
              <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="Password"
                className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                tabIndex={-1}
                className="text-xs font-semibold text-primary-600 hover:text-primary-800 transition shrink-0"
              >
                {showPw ? 'HIDE' : 'SHOW'}
              </button>
            </div>

            {/* Sign in button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-700 hover:bg-primary-800 text-white font-semibold py-3 rounded-xl text-sm transition disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              )}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>

          </form>

          <p className="text-center text-xs text-gray-400 mt-6">
            New pharmacy?{' '}
            <Link to="/register" className="text-primary-700 font-semibold hover:text-primary-900">
              Register here
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}
