import React, { useEffect, useState } from 'react';
import SearchBar from '../components/SearchBar';
import NoteCard from '../components/NoteCard';
import { api, API_BASE } from '../services/api';

export default function Home() {
  const [notes, setNotes] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function fetchNotes(params = {}) {
    setLoading(true); setError('');
    try {
      const qs = new URLSearchParams(params).toString();
      const res = await api.get(`/fetch.php${qs ? `?${qs}` : ''}`);
      setNotes(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error('Error fetching notes:', e);
      const errorMessage = e.response?.data?.error || e.response?.data?.details || e.message || 'Failed to fetch notes';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  async function fetchPopular() {
    try {
      const res = await api.get('/popular.php?limit=5');
      setPopular(Array.isArray(res.data) ? res.data : []);
    } catch (e) { /* ignore */ }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this note?')) return;
    try {
      await api.delete(`/delete.php?id=${id}`);
      setNotes(prev => prev.filter(n => n.id !== id));
      setPopular(prev => prev.filter(n => n.id !== id));
    } catch (e) {
      alert('Failed to delete');
    }
  }

  async function handleDownload() {
    // Refresh both notes and popular after download to update counts
    await fetchNotes();
    await fetchPopular();
  }

  useEffect(() => {
    fetchNotes();
    fetchPopular();
  }, []);

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Section */}
      <div
        className="relative overflow-hidden rounded-2xl border border-gray-200"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1513258496099-48168024aec0?q=80&w=1600&auto=format&fit=crop')",
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-[#0b1f3a]/80"></div>
        <div className="relative px-6 py-12 text-center">
          <h1 className="text-4xl font-bold text-white mb-3">Discover Study Notes</h1>
          <p className="text-lg text-white/80 max-w-2xl mx-auto">
            Access thousands of study materials shared by students worldwide. Find the perfect notes for your subjects.
          </p>
        </div>
      </div>

      <SearchBar onSearch={fetchNotes} />

      {/* Main Notes Section */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">All Notes</h2>
          {notes.length > 0 && (
            <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
              {notes.length} {notes.length === 1 ? 'note' : 'notes'} found
            </span>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
              <p className="text-gray-600">Loading notes...</p>
            </div>
          </div>
        ) : notes.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {notes.map(n => (
              <NoteCard key={n.id} note={n} onDelete={handleDelete} onDownload={handleDownload} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No notes found</h3>
            <p className="text-gray-600 mb-6">Try adjusting your search criteria or upload your first note!</p>
          </div>
        )}
      </section>

      {/* Popular Notes Section */}
      {popular.length > 0 && (
        <section className="mt-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-1 bg-gradient-to-b from-teal-500 to-orange-500 rounded-full"></div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Popular Notes</h2>
              <p className="text-sm text-gray-600 mt-1">Most downloaded study materials</p>
            </div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popular.map(n => (
              <NoteCard key={`p-${n.id}`} note={n} onDelete={handleDelete} onDownload={handleDownload} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
