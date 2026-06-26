import React, { useState } from 'react';
import { X, Copy, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectAPI } from '../../services/api';

const COLORS = ['#6366f1','#8b5cf6','#ec4899','#ef4444','#f59e0b','#10b981','#3b82f6','#06b6d4'];

export default function ProjectSettingsModal({ project, onClose, onUpdated }) {
  const [form, setForm] = useState({
    name:        project.name,
    description: project.description || '',
    color:       project.color || '#6366f1',
  });
  const [loading, setLoading] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Project name is required'); return; }
    setLoading(true);
    try {
      const res = await projectAPI.update(project._id, form);
      toast.success('Project updated!');
      onUpdated(res.data.project);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update project');
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(project.inviteCode);
    toast.success('Invite code copied!');
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">Project Settings</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Project Name</label>
            <input
              className="form-input"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {COLORS.map((c) => (
                <button
                  key={c} type="button"
                  onClick={() => setForm((p) => ({ ...p, color: c }))}
                  style={{
                    width: 28, height: 28, borderRadius: '50%', background: c,
                    border: 'none', cursor: 'pointer',
                    outline: form.color === c ? `3px solid ${c}` : '3px solid transparent',
                    outlineOffset: 2, transition: 'outline 0.15s',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Invite code */}
          <div className="form-group">
            <label className="form-label">Invite Code</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="form-input"
                value={project.inviteCode}
                readOnly
                style={{ fontWeight: 700, letterSpacing: '0.1em', cursor: 'default' }}
              />
              <button type="button" className="btn btn-secondary" onClick={copyCode} title="Copy">
                <Copy size={14} />
              </button>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-3)' }}>
              Share this code so teammates can join your project.
            </span>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
