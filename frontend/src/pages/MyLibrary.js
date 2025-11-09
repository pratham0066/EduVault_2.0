// src/pages/MyLibrary.js
import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import NoteCard from '../components/NoteCard';
import { openDB } from 'idb';

const dbPromise = openDB('edu-vault-db', 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('library')) {
      db.createObjectStore('library', { keyPath: 'id' });
    }
  },
});

function MyLibrary() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getNotesFromDB() {
      try {
        const db = await dbPromise;
        const allNotes = await db.getAll('library');
        setNotes(allNotes);
        setLoading(false);
      } catch (e) {
        console.error('Error fetching notes from IndexedDB:', e);
        setLoading(false);
      }
    }
    getNotesFromDB();
  }, []);

  // Syncs the local library with the server
  async function syncNotes() {
    try {
      const res = await api.get('/library.php');
      const fetchedNotes = res.data;
      setNotes(fetchedNotes);

      // Save notes to IndexedDB
      const db = await dbPromise;
      // Clear the library before adding new notes to handle removals
      const tx = db.transaction('library', 'readwrite');
      await tx.store.clear();
      await Promise.all(fetchedNotes.map(note => tx.store.put(note)));
      await tx.done;
      console.log('Library synced with IndexedDB');
    } catch (e) {
      console.error('Error fetching notes from library:', e);
      alert('Failed to sync library. Please try again.');
    }
  }

  // This function will be passed to NoteCard to handle state updates
  // when a note is removed from the library.
  const handleNoteLibraryStatusChange = async (noteId, isAdded) => {
    if (!isAdded) {
      // Remove from local state
      setNotes(prevNotes => prevNotes.filter(note => note.id !== noteId));

      // Remove from IndexedDB
      try {
        const db = await dbPromise;
        await db.delete('library', noteId);
        console.log(`Note ${noteId} removed from IndexedDB`);
      } catch (e) {
        console.error('Error removing note from IndexedDB:', e);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1>My Library</h1>
        <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors" onClick={syncNotes}>
          Sync Library
        </button>
      </div>
      {notes.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} onLibraryChange={handleNoteLibraryStatusChange} allowDownload={true} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-gray-600">Your library is empty. Add notes from the home page or sync to fetch your saved notes.</p>
        </div>
      )}
    </div>
  );
}

export default MyLibrary;