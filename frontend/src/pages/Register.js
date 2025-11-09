import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Validation
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/register.php', {
        name,
        email,
        password
      });

      if (res.data.success) {
        // Store user info in localStorage
        localStorage.setItem('user', JSON.stringify(res.data.user));
        // Navigate to home
        navigate('/home');
      } else {
        setError(res.data.error || 'Registration failed');
      }
    } catch (e) {
      // Handle different types of errors
      if (e.response) {
        // Server responded with error status
        const errorMessage = e.response.data?.error || 
          (e.response.status === 409 ? 'This email is already registered. Please use a different email or try logging in.' :
           e.response.status === 400 ? 'Invalid registration data. Please check your inputs.' :
           'Registration failed. Please try again.');
        setError(errorMessage);
      } else if (e.request) {
        // Request was made but no response received
        setError('Cannot connect to server. Please ensure Apache is running in XAMPP.');
      } else {
        // Error setting up the request
        setError('An error occurred. Please try again.');
      }
      console.error('Registration error:', e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center py-12 px-4">
      <div className="fixed inset-0 z-0" style={{
        backgroundImage: `url(${process.env.PUBLIC_URL}/bg-auth1.jpg)`,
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
          <h2 className="text-2xl font-semibold text-white">Create Account</h2>
          <p className="text-gray-100 mt-2">Join EduVault and start sharing knowledge.</p>
        </div>

        {/* Register Form */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="John Doe"
              />
            </div>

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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="your@email.com"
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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-600 text-white py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="text-teal-600 hover:text-teal-700 font-semibold">
              Sign in here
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

