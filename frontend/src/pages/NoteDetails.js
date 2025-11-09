import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, buildDownloadUrl, buildFileUrl } from '../services/api';
import NoteCard from '../components/NoteCard';
import Comments from '../components/Comments';

export default function NoteDetails() {
  const { id } = useParams();
  const noteId = useMemo(() => parseInt(id, 10), [id]);
  const [note, setNote] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadNote() {
    setLoading(true); setError('');
    try {
      const res = await api.get(`/fetch.php?id=${noteId}`);
      setNote(res.data || null);
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to load note');
    } finally {
      setLoading(false);
    }
  }

  async function loadRelated() {
    try {
      const res = await api.get(`/related_notes.php?note_id=${noteId}&limit=6`);
      setRelated(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      // ignore silently
    }
  }

  useEffect(() => {
    if (!Number.isFinite(noteId)) return;
    loadNote();
    loadRelated();
  }, [noteId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error || 'Note not found'}
        </div>
        <Link className="text-indigo-600 hover:underline" to="/home">Back to notes</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      <div className="bg-white rounded-xl shadow border border-gray-200 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{note.title}</h1>
            <div className="mt-2 flex items-center gap-3 text-sm text-gray-600">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">{note.subject}</span>
              {note.uploader_name && <span>by {note.uploader_name}</span>}
              <span>• {new Date(note.uploaded_at).toLocaleDateString()}</span>
              <span>• {note.downloads || 0} downloads</span>
            </div>
          </div>
          <a
            className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-semibold"
            href={buildDownloadUrl(note.id)}
            target="_blank"
            rel="noopener noreferrer"
            title="Download"
          >
            Download
          </a>
        </div>

        {/* File Preview */}
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">File Preview</h3>
          {(() => {
            const fileUrl = buildFileUrl(note.filename);
            const ext = (note.filename?.split('.').pop() || '').toLowerCase();
            if (!fileUrl) return <div className="text-sm text-gray-600">Preview not available.</div>;
            if (ext === 'pdf') {
              return (
                <div className="w-full border rounded-lg overflow-hidden" style={{height: '70vh'}}>
                  <embed src={`${fileUrl}#toolbar=1&navpanes=0&scrollbar=1`} type="application/pdf" width="100%" height="100%" />
                </div>
              );
            }
            if (['jpg','jpeg','png','gif','webp','bmp','svg'].includes(ext)) {
              return (
                <div className="w-full border rounded-lg overflow-hidden bg-gray-50 flex items-center justify-center">
                  <img src={fileUrl} alt={note.title} className="max-h-[70vh] w-auto" />
                </div>
              );
            }
            return (
              <div className="text-sm text-gray-700">
                Inline preview is not supported for this file type. You can use the Download button above to open it.
              </div>
            );
          })()}
        </div>

        {note.description && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Description</h3>
            <p className="text-gray-700 whitespace-pre-wrap">{note.description}</p>
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Related Notes</h2>
        {related.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((n) => (
              <NoteCard key={n.id} note={n} />
            ))}
          </div>
        ) : (
          <div className="text-sm text-gray-600">No related notes found.</div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Comments & Discussions</h2>
        <Comments noteId={noteId} />
      </div>
    </div>
  );
}
