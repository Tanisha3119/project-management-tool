import React, { useState } from 'react';
import { X, Hash } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectAPI } from '../../services/api';

export default function JoinProjectModal({ onClose, onJoined }) {
  const [code, setCode]       = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code.trim()) { setError('Invite code is required'); return; }
    setLoading(true);
    try {
      const res = await projectAPI.join(code.trim().toUpperCase());
      toast.success(res.data.message);
      onJoined(res.data.project);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 400 }}>
        <div className="modal-header">
          <h3 className="modal-title">Join a Project</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <p style={{ color: 'var(--text-3)', fontSize: '0.875rem', marginBottom: 20 }}>
          Enter the 8-character invite code shared by your project admin.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Invite Code</label>
            <div style={{ position: 'relative' }}>
              <Hash size={16} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-3)' }} />
              <input
                className={`form-input ${error ? 'error' : ''}`}
                style={{ paddingLeft: 36, textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}
                placeholder="e.g. AB12CD34"
                value={code}
                onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
                maxLength={8}
                autoFocus
              />
            </div>
            {error && <span className="form-error">{error}</span>}
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading || code.length < 4}>
              {loading ? <span className="spinner" style={{ width:14, height:14, borderWidth:2 }} /> : null}
              Join Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
