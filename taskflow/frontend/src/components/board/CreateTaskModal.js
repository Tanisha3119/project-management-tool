import React, { useState } from 'react';
import { X, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { taskAPI } from '../../services/api';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const PRIORITY_COLORS = { low: '#64748b', medium: '#f59e0b', high: '#ef4444', urgent: '#dc2626' };

export default function CreateTaskModal({ projectId, defaultStatus, members, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    assignees: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleAssignee = (userId) => {
    setForm((p) => ({
      ...p,
      assignees: p.assignees.includes(userId)
        ? p.assignees.filter((id) => id !== userId)
        : [...p.assignees, userId],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Task title is required'); return; }
    setLoading(true);
    try {
      const res = await taskAPI.create({
        ...form,
        project: projectId,
        status: defaultStatus,
        dueDate: form.dueDate || null,
      });
      toast.success('Task created!');
      onCreated(res.data.task);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">New Task</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Title */}
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              className={`form-input ${error ? 'error' : ''}`}
              placeholder="What needs to be done?"
              value={form.title}
              onChange={(e) => { setForm((p) => ({ ...p, title: e.target.value })); setError(''); }}
              autoFocus
            />
            {error && <span className="form-error">{error}</span>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              placeholder="Add more details…"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          {/* Priority & Due Date row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="form-input"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-input"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          {/* Assignees */}
          {members && members.length > 0 && (
            <div className="form-group">
              <label className="form-label">Assign To</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {members.map((m) => {
                  const u = m.user || m;
                  const selected = form.assignees.includes(u._id);
                  const initials = u.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => toggleAssignee(u._id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '5px 10px', borderRadius: 20,
                        border: `1.5px solid ${selected ? u.avatarColor || 'var(--primary)' : 'var(--border)'}`,
                        background: selected ? (u.avatarColor || 'var(--primary)') + '22' : 'transparent',
                        color: selected ? 'var(--text)' : 'var(--text-2)',
                        cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'inherit',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div className="avatar avatar-sm" style={{ background: u.avatarColor || '#6366f1', width: 20, height: 20, fontSize: '0.6rem' }}>
                        {initials}
                      </div>
                      {u.name?.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
