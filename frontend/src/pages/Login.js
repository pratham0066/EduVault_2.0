import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
      e.preventDefault();
      setError('');
      setLoading(true);
  
      try {
          // Use admin login endpoint if admin mode is selected
          const endpoint = isAdminLogin ? '/admin_login.php' : '/login.php';
          const res = await api.post(endpoint, {
              email,
              password
          });
  
          if (res.data.success) {
              localStorage.setItem('user', JSON.stringify(res.data.user));
              navigate('/home');
          } else {
              setError(res.data.error || 'Login failed');
          }
      } catch (e) {
          console.error('Login error:', e);
          setError(e.response?.data?.error || 'Login failed. Please try again.');
      } finally {
          setLoading(false);
      }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center py-12 px-4">
      <div className="fixed inset-0 z-0" style={{
        backgroundImage: `url(${process.env.PUBLIC_URL}/bg-auth.jpg)`,
        backgroundSize: 'cover', backgroundPosition: 'center'
      }}>
        <div className="w-full h-full bg-[#0b1f3a]/80" />
      </div>
      <div className="relative z-10 max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <img
              src={process.env.PUBLIC_URL + '/logo.png'}
              onError={(e) => { const svg = process.env.PUBLIC_URL + '/logo.svg'; if (!e.currentTarget.src.endsWith('/logo.svg')) { e.currentTarget.src = svg; } else { e.currentTarget.outerHTML = '<span class=\"text-white font-bold text-3xl\">EV</span>'; } }}
              alt="EduVault Logo" className="h-12 w-12 bg-white/10 rounded-lg p-1 object-contain" />
            <span className="text-3xl font-bold text-white">EduVault</span>
          </Link>
          <h2 className="text-2xl font-semibold text-white">Sign In</h2>
          <p className="text-gray-100 mt-2">Welcome back! Please login to your account.</p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {/* Admin/User Toggle */}
            <div className="flex items-center justify-center gap-4 mb-4">
              <button
                type="button"
                onClick={() => setIsAdminLogin(false)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  !isAdminLogin
                    ? 'bg-teal-600 text-white hover:bg-teal-700'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                User Login
              </button>
              <button
                type="button"
                onClick={() => setIsAdminLogin(true)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  isAdminLogin
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Admin Login
              </button>
            </div>

            {isAdminLogin && (
              <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded text-sm">
                <strong>Admin Mode:</strong> Enter your administrator credentials
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder={isAdminLogin ? "admin@eduvault.com" : "your@email.com"}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                isAdminLogin
                  ? 'bg-orange-600 text-white hover:bg-orange-700'
                  : 'bg-teal-600 text-white hover:bg-teal-700'
              }`}
            >
              {loading ? (isAdminLogin ? 'Signing In as Admin...' : 'Signing In...') : (isAdminLogin ? 'Sign In as Admin' : 'Sign In')}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-teal-600 hover:text-teal-700 font-semibold">
              Sign up here
            </Link>
          </div>

          <div className="mt-4 text-center">
            <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

