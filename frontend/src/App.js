import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Upload from './pages/Upload';
import Edit from './pages/Edit';
import Dashboard from './pages/Dashboard';
import MyLibrary from './pages/MyLibrary'; // <-- add this import
import NoteDetails from './pages/NoteDetails';

export default function App() {
  const location = useLocation();
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Update user state whenever route changes (login/register/logout)
  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      const newUser = stored ? JSON.parse(stored) : null;
      setUser(newUser);
    } catch {
      setUser(null);
    }
  }, [location.pathname]);
  
  return (
    <div className="min-h-screen bg-gray-50">
      {user && <Navbar />}
      <div className={`${user ? 'ml-64' : ''} flex min-h-screen flex-col`}>
      <main className="flex-1 container mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={user ? <Navigate to="/home" replace /> : <Landing />} />
          <Route path="/login" element={user ? <Navigate to="/home" replace /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/home" replace /> : <Register />} />
          <Route 
            path="/home" 
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/upload" 
            element={
              <ProtectedRoute>
                <Upload />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/edit/:id" 
            element={
              <ProtectedRoute>
                <Edit />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/notes/:id" 
            element={
              <ProtectedRoute>
                <NoteDetails />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/my-library" 
            element={
              <ProtectedRoute>
                <MyLibrary />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to={user ? "/home" : "/"} replace />} />
        </Routes>
      </main>
      <footer className={`border-t bg-white ${user ? '' : ''}`}>
        <div className="container mx-auto px-4 py-6 text-sm text-gray-600 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src="/logo.png" onError={(e)=>{ if (e.currentTarget.src.indexOf('/logo.svg')===-1) { e.currentTarget.src = '/logo.svg'; } else { e.currentTarget.style.display='none'; } }} alt="EduVault" className="h-6 w-6 object-contain" />
            <span>© {new Date().getFullYear()} EduVault. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-4 text-gray-500">
            <a href="#" className="hover:text-gray-700">Privacy</a>
            <a href="#" className="hover:text-gray-700">Terms</a>
            <a href="#" className="hover:text-gray-700">Support</a>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
