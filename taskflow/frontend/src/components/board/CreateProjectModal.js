import React, { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectAPI } from '../../services/api';

const COLORS = ['#6366f1','#8b5cf6','#ec4899','#ef4444','#f59e0b','#10b981','#3b82f6','#06b6d4'];

export default function CreateProjectModal({ onClose, onCreated }) {
  const [form, setForm]     = useState({ name: '', description: '', color: COLORS[0] });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Project name is required'); return; }
    setLoading(true);
    try {
      const res = await projectAPI.create(form);
      toast.success(`"${res.data.project.name}" created!`);
      onCreated(res.data.project);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">New Project</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="form-group">
            <label className="form-label">Project Name *</label>
            <input
              className={`form-input ${error ? 'error' : ''}`}
              placeholder="e.g. Website Redesign"
              value={form.name}
              onChange={(e) => { setForm(p=>({...p,name:e.target.value})); setError(''); }}
              autoFocus
            />
            {error && <span className="form-error">{error}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              placeholder="What's this project about?"
              rows={3}
              value={form.description}
              onChange={(e) => setForm(p=>({...p,description:e.target.value}))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {COLORS.map((c) => (
                <button
                  key={c} type="button"
                  onClick={() => setForm(p=>({...p,color:c}))}
                  style={{
                    width:28, height:28, borderRadius:'50%', background:c, border:'none',
                    cursor:'pointer', outline: form.color===c ? `3px solid ${c}` : '3px solid transparent',
                    outlineOffset: 2, transition:'outline 0.15s',
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:4 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{width:14,height:14,borderWidth:2}} /> : null}
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
