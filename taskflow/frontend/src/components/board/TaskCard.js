import React from 'react';
import { Calendar, MessageSquare, AlertCircle } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
import './TaskCard.css';

const PRIORITY_CONFIG = {
  low:    { label: 'Low',    color: '#64748b' },
  medium: { label: 'Medium', color: '#f59e0b' },
  high:   { label: 'High',   color: '#ef4444' },
  urgent: { label: 'Urgent', color: '#dc2626' },
};

export default function TaskCard({ task, onClick }) {
  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
  const dueDate  = task.dueDate ? new Date(task.dueDate) : null;
  const isOverdue = dueDate && isPast(dueDate) && !isToday(dueDate);
  const isDueToday = dueDate && isToday(dueDate);

  const completedChecks = task.checklist?.filter((c) => c.completed).length || 0;
  const totalChecks     = task.checklist?.length || 0;

  const assigneeInitials = (u) =>
    u?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  return (
    <div className="task-card" onClick={onClick}>
      {/* Labels */}
      {task.labels?.length > 0 && (
        <div className="task-labels">
          {task.labels.slice(0, 3).map((lbl, i) => (
            <span key={i} className="task-label" style={{ background: lbl.color + '33', color: lbl.color }}>
              {lbl.name}
            </span>
          ))}
        </div>
      )}

      {/* Title */}
      <p className="task-title">{task.title}</p>

      {/* Due date */}
      {dueDate && (
        <div className={`task-due ${isOverdue ? 'overdue' : ''} ${isDueToday ? 'due-today' : ''}`}>
          {isOverdue && <AlertCircle size={12} />}
          <Calendar size={12} />
          <span>{format(dueDate, 'MMM d')}</span>
        </div>
      )}

      {/* Checklist progress */}
      {totalChecks > 0 && (
        <div className="task-checklist-bar">
          <div
            className="task-checklist-fill"
            style={{ width: `${(completedChecks / totalChecks) * 100}%` }}
          />
        </div>
      )}

      {/* Footer */}
      <div className="task-card-footer">
        <div className="task-meta-left">
          {/* Priority dot */}
          <span className="priority-dot" style={{ background: priority.color }} title={priority.label} />

          {/* Checklist count */}
          {totalChecks > 0 && (
            <span className="task-meta-chip">
              ✓ {completedChecks}/{totalChecks}
            </span>
          )}
        </div>

        {/* Assignees */}
        <div className="task-assignees">
          {task.assignees?.slice(0, 3).map((u) => (
            <div
              key={u._id}
              className="avatar avatar-sm task-avatar"
              style={{ background: u.avatarColor || '#6366f1' }}
              title={u.name}
            >
              {assigneeInitials(u)}
            </div>
          ))}
          {(task.assignees?.length || 0) > 3 && (
            <div className="avatar avatar-sm task-avatar" style={{ background: 'var(--bg-hover)', color: 'var(--text-3)', fontSize: '0.6rem' }}>
              +{task.assignees.length - 3}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
