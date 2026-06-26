import React, { useState, useEffect } from 'react';
import { X, Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { projectAPI } from '../../services/api';
import './ActivityPanel.css';

const ACTION_ICONS = {
  created_project: '🚀',
  updated_project: '✏️',
  added_member:    '👋',
  removed_member:  '👋',
  created_task:    '✅',
  updated_task:    '📝',
  moved_task:      '📦',
  deleted_task:    '🗑️',
  commented:       '💬',
  assigned_task:   '👤',
  completed_task:  '🎉',
  archived_task:   '📁',
};

export default function ActivityPanel({ projectId, onClose }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    projectAPI.getActivity(projectId)
      .then((res) => setActivities(res.data.activities))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [projectId]);

  return (
    <div className="activity-panel">
      <div className="activity-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={16} />
          <span className="font-semibold">Activity Log</span>
        </div>
        <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
      </div>

      <div className="activity-list">
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
            <div className="spinner" style={{ width: 28, height: 28 }} />
          </div>
        ) : activities.length === 0 ? (
          <div className="empty-state">
            <Activity size={28} />
            <p>No activity yet</p>
          </div>
        ) : (
          activities.map((a) => {
            const u = a.user;
            const initials = u?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
            return (
              <div key={a._id} className="activity-item">
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <div className="avatar avatar-sm" style={{ background: u?.avatarColor || '#6366f1' }}>{initials}</div>
                  <span className="activity-icon">{ACTION_ICONS[a.action] || '•'}</span>
                </div>
                <div className="activity-body">
                  <p className="activity-desc">{a.description}</p>
                  <span className="activity-time">
                    {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
