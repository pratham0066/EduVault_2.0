import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function Navbar() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  async function handleLogout() {
    try {
      await api.post('/logout.php');
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      localStorage.removeItem('user');
      navigate('/');
    }
  }

  return (
    <aside className="w-64 bg-[#0b1f3a] text-white fixed top-0 left-0 h-screen flex flex-col shadow-xl overflow-hidden">
      <div className="px-5 py-5 border-b border-white/10">
        <Link to="/home" className="flex items-center gap-3 hover:opacity-90 transition-opacity group">
          <div className="h-10 w-10 rounded-lg overflow-hidden bg-white/10 flex items-center justify-center">
            <img
              src="/logo.png"
              onError={(e) => { if (e.currentTarget.src.indexOf('/logo.svg') === -1) { e.currentTarget.src = '/logo.svg'; } else { e.currentTarget.outerHTML = '<span class=\"text-white font-bold text-lg\">EV</span>'; } }}
              alt="Logo"
              className="h-10 w-10 object-contain"
            />
          </div>
          <span className="text-xl font-bold">EduVault</span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        <NavLink
          to="/home"
          end
          className={({isActive}) => `block px-4 py-2.5 rounded-lg font-medium transition-colors ${isActive ? 'bg-white/10 text-teal-300' : 'hover:bg-white/5 hover:text-teal-300'}`}
        >Home</NavLink>
        <NavLink
          to="/upload"
          className={({isActive}) => `block px-4 py-2.5 rounded-lg font-medium transition-colors ${isActive ? 'bg-white/10 text-teal-300' : 'hover:bg-white/5 hover:text-teal-300'}`}
        >Upload</NavLink>
        <NavLink
          to="/dashboard"
          className={({isActive}) => `block px-4 py-2.5 rounded-lg font-medium transition-colors ${isActive ? 'bg-white/10 text-teal-300' : 'hover:bg-white/5 hover:text-teal-300'}`}
        >Dashboard</NavLink>
        <NavLink
          to="/my-library"
          className={({isActive}) => `block px-4 py-2.5 rounded-lg font-medium transition-colors ${isActive ? 'bg-white/10 text-teal-300' : 'hover:bg-white/5 hover:text-teal-300'}`}
        >My Library</NavLink>
      </nav>

      {user && (
        <div className="px-4 py-4 border-t border-white/10 flex items-center gap-3">
          <div className="h-9 w-9 bg-gradient-to-br from-orange-400 to-teal-400 rounded-full flex items-center justify-center text-white font-semibold text-sm">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-white/70">Welcome back,</div>
            <div className="text-sm font-semibold truncate">{user.name}</div>
          </div>
          <button
            onClick={handleLogout}
            className="px-3 py-2 text-sm font-medium text-[#0b1f3a] bg-white rounded-lg hover:bg-white/90 transition-colors"
            title="Logout"
          >Logout</button>
        </div>
      )}
    </aside>
  );
}






