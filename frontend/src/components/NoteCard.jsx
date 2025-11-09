import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, buildDownloadUrl, buildFileUrl } from '../services/api';

export default function NoteCard({ note, onDelete, onLike, onSave, onLibraryChange, allowDownload = false }) {
  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
  const isAdmin = currentUser && currentUser.role === 'admin';
  const isOwner = currentUser && note.user_id === currentUser.id;
  const canModify = isAdmin || isOwner;
  
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [likesCount, setLikesCount] = useState(note.likes || 0);
  const [isAddedToLibrary, setIsAddedToLibrary] = useState(false);
  const [addingToLibrary, setAddingToLibrary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [liking, setLiking] = useState(false);

  // Check if note is already liked/saved
  useEffect(() => {
    if (currentUser) {
      checkLikedStatus();
      checkSavedStatus();
      checkAddedToLibraryStatus();
    }
  }, [note.id, currentUser]);

  async function checkLikedStatus() {
    try {
      const res = await api.get('/liked_notes.php');
      const likedNotes = Array.isArray(res.data) ? res.data : [];
      setIsLiked(likedNotes.some(n => n.id === note.id));
    } catch (e) {
      // Silently fail
    }
  }

  async function checkSavedStatus() {
    try {
      const res = await api.get('/saved_notes.php');
      const savedNotes = Array.isArray(res.data) ? res.data : [];
      setIsSaved(savedNotes.some(n => n.id === note.id));
    } catch (e) {
      // Silently fail
    }
  }

  async function checkAddedToLibraryStatus() {
    try {
      // Assuming /library.php returns all notes in the user's library
      const res = await api.get('/library.php');
      const libraryNotes = Array.isArray(res.data) ? res.data : [];
      setIsAddedToLibrary(libraryNotes.some(n => n.id === note.id));
    } catch (e) {
      console.error('Error checking library status:', e);
      // Silently fail
    }
  }

  const handleLike = async (e) => {
    e.preventDefault();
    if (!currentUser || liking) return;
    
    setLiking(true);
    try {
      if (isLiked) {
        // Remove like
        await api.delete(`/liked_notes.php?note_id=${note.id}`);
        setIsLiked(false);
        setLikesCount(prev => Math.max(0, prev - 1));
      } else {
        // Add like
        await api.post('/liked_notes.php', { note_id: note.id });
        setIsLiked(true);
        setLikesCount(prev => prev + 1);
      }
      if (onLike) onLike();
    } catch (e) {
      console.error('Like error:', e);
      alert(e.response?.data?.error || 'Failed to like note');
    } finally {
      setLiking(false);
    }
  };

  const handleAddToLibrary = async (e) => {
    e.preventDefault();
    if (!currentUser || addingToLibrary) return;

    setAddingToLibrary(true);
    try {
      if (isAddedToLibrary) {
        // Remove from library
        await api.delete(`/library.php?note_id=${note.id}`);
        setIsAddedToLibrary(false);
        if (onLibraryChange) onLibraryChange(note.id, false);
      } else {
        // Add to library
        await api.post('/library.php', { note_id: note.id });
        setIsAddedToLibrary(true);
        if (onLibraryChange) onLibraryChange(note.id, true);
      }
    } catch (e) {
      const status = e.response?.status;
      const msg = e.response?.data?.error || '';
      // If already in library, treat POST as success
      if (!isAddedToLibrary && status === 400 && /already/i.test(msg)) {
        setIsAddedToLibrary(true);
        if (onLibraryChange) onLibraryChange(note.id, true);
      // If trying to remove but it's not there, treat as success
      } else if (isAddedToLibrary && (status === 404 || /not found/i.test(msg))) {
        setIsAddedToLibrary(false);
        if (onLibraryChange) onLibraryChange(note.id, false);
      } else {
        console.error('Library toggle error:', e);
        alert(msg || 'Failed to add/remove note from library');
      }
    } finally {
      setAddingToLibrary(false);
    }
  };
  
  async function handleSave(e) {
    e.preventDefault();
    if (!currentUser || saving) return;
    
    setSaving(true);
    try {
      if (isSaved) {
        // Unsave
        await api.delete(`/saved_notes.php?note_id=${note.id}`);
        setIsSaved(false);
        // No need to update count for saved notes
      } else {
        await api.post('/saved_notes.php', { note_id: note.id });
        setIsSaved(true);
      }
      if (onSave) onSave();
    } catch (e) {
      console.error('Save error:', e);
      alert(e.response?.data?.error || 'Failed to save note');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col h-full group">
      <div className="p-5 flex flex-col flex-1">
        <div className="mb-3 -mt-2 -mx-2 overflow-hidden rounded-lg border border-gray-100 bg-gray-50 flex items-center justify-center h-40">
          {note.thumbnail ? (
            <img
              src={buildFileUrl(note.thumbnail)}
              alt={note.title}
              className="h-full w-auto object-contain"
              onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement.innerHTML = '<div class=\'flex items-center justify-center h-full w-full text-gray-400\'>No thumbnail</div>'; }}
            />
          ) : (
            <div className="flex items-center justify-center h-full w-full text-gray-400">No thumbnail</div>
          )}
        </div>
        <div className="flex items-start justify-between mb-3">
          <Link to={`/notes/${note.id}`} className="flex-1">
            <h3 className="text-lg font-bold text-gray-900 line-clamp-2 group-hover:text-teal-600 transition-colors">{note.title}</h3>
          </Link>
        </div>
        
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-100 text-teal-700">
            {note.subject}
          </span>
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {new Date(note.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>

        {note.uploader_name && (
          <div className="mb-3 flex items-center gap-2 text-xs text-gray-600">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span className="font-medium">{note.uploader_name}</span>
          </div>
        )}

        <p className="text-sm text-gray-600 line-clamp-3 mb-4 flex-1">{note.preview_text || note.description || 'No description provided.'}</p>
        
        {/* Stats Row */}
        <div className="flex items-center gap-4 text-xs text-gray-500 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-1">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>{note.downloads || 0}</span>
          </div>
          <div className="flex items-center gap-1">
            <svg className="h-4 w-4" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            <span>{likesCount}</span>
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 pt-0 border-t border-gray-100">
        <div className="flex items-center gap-2 mt-4 mb-3">
          {currentUser && (
            <>
              <button
                onClick={handleAddToLibrary}
                
                disabled={addingToLibrary}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md transform hover:-translate-y-0.5 ${
                  isAddedToLibrary
                    ? 'bg-green-100 text-green-600 hover:bg-green-200'
                    : 'bg-teal-600 text-white hover:bg-teal-700'
                } ${addingToLibrary ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={isAddedToLibrary ? 'Remove from Library' : 'Add to Library'}
              >
                {addingToLibrary ? (
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  isAddedToLibrary ? (
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  )
                )}
                <span className="hidden sm:inline">{isAddedToLibrary ? 'In Library' : 'Add to Library'}</span>
              </button>
              <button
                onClick={handleLike}
                disabled={liking}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1 ${
                  isLiked
                    ? 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                } ${liking ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={isLiked ? 'Unlike' : 'Like'}
              >
                {liking ? (
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} fill={isLiked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                )}
                <span className="hidden sm:inline">{isLiked ? 'Liked' : 'Like'}</span>
              </button>
              
              <button
                onClick={handleSave}
                disabled={saving}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1 ${
                  isSaved
                    ? 'bg-green-100 text-green-600 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={isSaved ? 'Unsave' : 'Save'}
              >
                {saving ? (
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} fill={isSaved ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                )}
                <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </>
          )}
        </div>
        
        {canModify ? (
          <div className="flex gap-2">
            <Link
              to={`/edit/${note.id}`}
              className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors flex items-center justify-center gap-1"
              title="Edit"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit
            </Link>
            <button
              className="flex-1 px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-sm font-medium transition-colors flex items-center justify-center gap-1"
              onClick={() => onDelete(note.id)}
              title="Delete"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete
            </button>
          </div>
        ) : (
          <div className="flex gap-2 w-full">
            <Link
              to={`/notes/${note.id}`}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
              title="View Details"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-4.553A2 2 0 0017.142 3H6.858a2 2 0 00-1.411.447L2 6h20M4 6v10a2 2 0 002 2h12a2 2 0 002-2V6" />
              </svg>
              View Details
            </Link>
            {allowDownload && (
              <a
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md transform hover:-translate-y-0.5 cursor-pointer"
                href={buildDownloadUrl(note.id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
