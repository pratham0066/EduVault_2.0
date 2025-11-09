import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

export default function Comments({ noteId }) {
  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
  const isAdmin = currentUser && currentUser.role === 'admin';

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');

  async function fetchComments() {
    setLoading(true);
    try {
      const res = await api.get(`/comments.php?note_id=${noteId}`);
      setComments(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchComments(); }, [noteId]);

  async function addComment(e) {
    e.preventDefault();
    if (!content.trim() || saving) return;
    setSaving(true);
    try {
      await api.post('/comments.php', { note_id: noteId, content: content.trim() });
      setContent('');
      fetchComments();
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to add comment');
    } finally {
      setSaving(false);
    }
  }

  function startEdit(c) {
    setEditingId(c.id);
    setEditContent(c.content);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditContent('');
  }

  async function saveEdit(id) {
    if (!editContent.trim()) return;
    try {
      await api.put('/comments.php', { id, content: editContent.trim() });
      setEditingId(null);
      setEditContent('');
      fetchComments();
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to update comment');
    }
  }

  async function removeComment(id) {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await api.delete(`/comments.php?id=${id}`);
      setComments(prev => prev.filter(c => c.id !== id));
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to delete comment');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={addComment} className="bg-white border border-gray-200 rounded-lg p-4">
        <label className="block text-sm font-semibold text-gray-700 mb-2">Add a comment</label>
        <textarea
          className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
          rows={3}
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Share your thoughts or ask a question"
        />
        <div className="mt-3 flex justify-end">
          <button
            disabled={saving || !content.trim()}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-60"
            type="submit"
          >
            {saving ? 'Posting...' : 'Post comment'}
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {loading ? (
          <div className="text-sm text-gray-600">Loading comments...</div>
        ) : comments.length === 0 ? (
          <div className="text-sm text-gray-600">No comments yet.</div>
        ) : (
          comments.map(c => {
            const canModify = isAdmin || (currentUser && Number(currentUser.id) === Number(c.user_id));
            return (
              <div key={c.id} className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="text-sm text-gray-700 font-semibold">{c.user_name || 'User #' + c.user_id}</div>
                    <div className="text-xs text-gray-500">{new Date(c.created_at).toLocaleString()}</div>
                    {editingId === c.id ? (
                      <div className="mt-2">
                        <textarea
                          className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                          rows={3}
                          value={editContent}
                          onChange={e => setEditContent(e.target.value)}
                        />
                        <div className="mt-2 flex gap-2">
                          <button className="px-3 py-1.5 bg-indigo-600 text-white rounded" onClick={() => saveEdit(c.id)}>Save</button>
                          <button className="px-3 py-1.5 bg-gray-100 rounded" onClick={cancelEdit}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-gray-800 whitespace-pre-wrap">{c.content}</p>
                    )}
                  </div>
                  {canModify && editingId !== c.id && (
                    <div className="flex gap-2">
                      <button className="px-3 py-1.5 bg-gray-100 rounded" onClick={() => startEdit(c)}>Edit</button>
                      <button className="px-3 py-1.5 bg-red-50 text-red-600 rounded" onClick={() => removeComment(c.id)}>Delete</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
