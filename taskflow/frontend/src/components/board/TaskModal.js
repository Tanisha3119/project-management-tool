import React, { useState, useEffect, useRef } from 'react';
import {
  X, Calendar, Flag, Trash2, Edit3, Check, Send,
  ChevronDown, User, Clock, MessageSquare, CheckSquare, Plus,
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { taskAPI, commentAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { getSocket } from '../../services/socket';
import './TaskModal.css';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const PRIORITY_COLORS = { low: '#64748b', medium: '#f59e0b', high: '#ef4444', urgent: '#dc2626' };
const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' };

export default function TaskModal({ task: initialTask, project, members, onClose, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const [task, setTask]           = useState(initialTask);
  const [comments, setComments]   = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDesc, setEditingDesc]   = useState(false);
  const [titleVal, setTitleVal]   = useState(task.title);
  const [descVal, setDescVal]     = useState(task.description || '');
  const [loadingComment, setLoadingComment] = useState(false);
  const [typingUsers, setTypingUsers]       = useState([]);
  const [confirmDelete, setConfirmDelete]   = useState(false);
  const commentRef = useRef(null);
  const typingTimeout = useRef(null);

  // Load comments
  useEffect(() => {
    commentAPI.getForTask(task._id)
      .then((res) => setComments(res.data.comments))
      .catch(() => {});
  }, [task._id]);

  // Real-time comment updates via Socket.io
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onCreated = ({ comment, taskId }) => {
      if (taskId !== task._id) return;
      setComments((prev) => {
        if (prev.find((c) => c._id === comment._id)) return prev;
        return [...prev, comment];
      });
    };
    const onUpdated = ({ comment }) => {
      if (comment.task !== task._id) return;
      setComments((prev) => prev.map((c) => c._id === comment._id ? comment : c));
    };
    const onDeleted = ({ commentId }) => {
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    };
    const onTyping = ({ user: typingUser, taskId }) => {
      if (taskId !== task._id || typingUser._id === user._id) return;
      setTypingUsers((prev) => {
        if (prev.find((u) => u._id === typingUser._id)) return prev;
        return [...prev, typingUser];
      });
    };
    const onStopTyping = ({ userId }) => {
      setTypingUsers((prev) => prev.filter((u) => u._id !== userId));
    };

    socket.on('comment:created',     onCreated);
    socket.on('comment:updated',     onUpdated);
    socket.on('comment:deleted',     onDeleted);
    socket.on('comment:typing',      onTyping);
    socket.on('comment:stop_typing', onStopTyping);

    return () => {
      socket.off('comment:created',     onCreated);
      socket.off('comment:updated',     onUpdated);
      socket.off('comment:deleted',     onDeleted);
      socket.off('comment:typing',      onTyping);
      socket.off('comment:stop_typing', onStopTyping);
    };
  }, [task._id, user._id]);

  // ── Field save helpers ──────────────────────────
  const saveField = async (field, value) => {
    try {
      const res = await taskAPI.update(task._id, { [field]: value });
      setTask(res.data.task);
      onUpdated(res.data.task);
    } catch {
      toast.error('Failed to update task');
    }
  };

  const handleTitleSave = () => {
    if (titleVal.trim() && titleVal !== task.title) saveField('title', titleVal.trim());
    setEditingTitle(false);
  };

  const handleDescSave = () => {
    if (descVal !== task.description) saveField('description', descVal);
    setEditingDesc(false);
  };

  const handleStatusChange = (status) => saveField('status', status);
  const handlePriorityChange = (priority) => saveField('priority', priority);
  const handleDueDateChange = (e) => saveField('dueDate', e.target.value || null);

  const toggleAssignee = (userId) => {
    const current = task.assignees?.map((a) => a._id || a) || [];
    const next = current.includes(userId)
      ? current.filter((id) => id !== userId)
      : [...current, userId];
    saveField('assignees', next);
  };

  // ── Checklist ───────────────────────────────────
  const toggleChecklist = async (idx) => {
    const updated = task.checklist.map((item, i) =>
      i === idx ? { ...item, completed: !item.completed } : item
    );
    await saveField('checklist', updated);
  };

  const addChecklistItem = async (text) => {
    const updated = [...(task.checklist || []), { text, completed: false }];
    await saveField('checklist', updated);
  };

  // ── Comments ────────────────────────────────────
  const handleCommentTyping = () => {
    const socket = getSocket();
    if (socket) socket.emit('comment:typing', { projectId: project._id, taskId: task._id });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      if (socket) socket.emit('comment:stop_typing', { projectId: project._id, taskId: task._id });
    }, 1500);
  };

  const submitComment = async () => {
    if (!newComment.trim()) return;
    setLoadingComment(true);
    try {
      await commentAPI.create(task._id, newComment.trim());
      setNewComment('');
      const socket = getSocket();
      if (socket) socket.emit('comment:stop_typing', { projectId: project._id, taskId: task._id });
    } catch {
      toast.error('Failed to post comment');
    } finally {
      setLoadingComment(false);
    }
  };

  const deleteComment = async (commentId) => {
    try {
      await commentAPI.delete(commentId);
    } catch {
      toast.error('Failed to delete comment');
    }
  };

  const handleDelete = async () => {
    try {
      await taskAPI.delete(task._id);
      toast.success('Task deleted');
      onDeleted(task._id);
    } catch {
      toast.error('Failed to delete task');
    }
  };

  // ── Column label ────────────────────────────────
  const currentCol = project.columns?.find((c) => c.id === task.status);

  const assigneeIds = task.assignees?.map((a) => a._id || a) || [];

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="task-modal">
        {/* ── Header ── */}
        <div className="task-modal-header">
          {editingTitle ? (
            <input
              className="form-input task-title-input"
              value={titleVal}
              onChange={(e) => setTitleVal(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={(e) => { if (e.key === 'Enter') handleTitleSave(); if (e.key === 'Escape') setEditingTitle(false); }}
              autoFocus
            />
          ) : (
            <h2 className="task-modal-title" onClick={() => setEditingTitle(true)} title="Click to edit">
              {task.title}
              <Edit3 size={14} className="edit-hint" />
            </h2>
          )}
          <div style={{ display: 'flex', gap: 6 }}>
            {confirmDelete ? (
              <>
                <button className="btn btn-danger btn-sm" onClick={handleDelete}>Confirm Delete</button>
                <button className="btn btn-secondary btn-sm" onClick={() => setConfirmDelete(false)}>Cancel</button>
              </>
            ) : (
              <button className="btn btn-ghost btn-icon" onClick={() => setConfirmDelete(true)} title="Delete task">
                <Trash2 size={16} color="var(--danger)" />
              </button>
            )}
            <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
          </div>
        </div>

        <div className="task-modal-body">
          {/* ── Left column ── */}
          <div className="task-modal-main">
            {/* Description */}
            <div className="task-section">
              <label className="task-section-label">Description</label>
              {editingDesc ? (
                <div>
                  <textarea
                    className="form-input"
                    rows={4}
                    value={descVal}
                    onChange={(e) => setDescVal(e.target.value)}
                    autoFocus
                    onBlur={handleDescSave}
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button className="btn btn-primary btn-sm" onMouseDown={(e) => { e.preventDefault(); handleDescSave(); }}>Save</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setDescVal(task.description || ''); setEditingDesc(false); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div
                  className={`task-desc-display ${!task.description ? 'placeholder' : ''}`}
                  onClick={() => setEditingDesc(true)}
                >
                  {task.description || 'Add a description…'}
                </div>
              )}
            </div>

            {/* Checklist */}
            <ChecklistSection checklist={task.checklist || []} onToggle={toggleChecklist} onAdd={addChecklistItem} />

            {/* Comments */}
            <div className="task-section">
              <label className="task-section-label">
                <MessageSquare size={14} /> Comments ({comments.length})
              </label>

              <div className="comments-list">
                {comments.map((c) => (
                  <CommentItem key={c._id} comment={c} currentUser={user} onDelete={() => deleteComment(c._id)} />
                ))}
                {typingUsers.length > 0 && (
                  <div className="typing-indicator">
                    <span>{typingUsers.map((u) => u.name.split(' ')[0]).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing…</span>
                    <span className="typing-dots"><span /><span /><span /></span>
                  </div>
                )}
              </div>

              <div className="comment-input-row">
                <div className="avatar avatar-sm" style={{ background: user?.avatarColor || '#6366f1', flexShrink: 0 }}>
                  {user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div style={{ flex: 1, display: 'flex', gap: 8 }}>
                  <textarea
                    ref={commentRef}
                    className="form-input comment-textarea"
                    placeholder="Write a comment…"
                    rows={2}
                    value={newComment}
                    onChange={(e) => { setNewComment(e.target.value); handleCommentTyping(); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submitComment();
                    }}
                  />
                  <button
                    className="btn btn-primary btn-icon"
                    onClick={submitComment}
                    disabled={loadingComment || !newComment.trim()}
                    title="Send (Ctrl+Enter)"
                    style={{ alignSelf: 'flex-end' }}
                  >
                    {loadingComment ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <Send size={15} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── Right sidebar ── */}
          <div className="task-modal-sidebar">
            {/* Status */}
            <div className="task-section">
              <label className="task-section-label">Status</label>
              <select
                className="form-input"
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                {(project.columns || []).map((col) => (
                  <option key={col.id} value={col.id}>{col.name}</option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div className="task-section">
              <label className="task-section-label">Priority</label>
              <select
                className="form-input"
                value={task.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
                ))}
              </select>
            </div>

            {/* Due Date */}
            <div className="task-section">
              <label className="task-section-label"><Calendar size={13} /> Due Date</label>
              <input
                type="date"
                className="form-input"
                value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
                onChange={handleDueDateChange}
              />
            </div>

            {/* Assignees */}
            <div className="task-section">
              <label className="task-section-label"><User size={13} /> Assignees</label>
              <div className="assignee-list">
                {members.map((m) => {
                  const u = m.user || m;
                  const isAssigned = assigneeIds.includes(u._id);
                  const initials = u.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
                  return (
                    <button
                      key={u._id}
                      className={`assignee-row ${isAssigned ? 'assigned' : ''}`}
                      onClick={() => toggleAssignee(u._id)}
                      title={isAssigned ? 'Unassign' : 'Assign'}
                    >
                      <div className="avatar avatar-sm" style={{ background: u.avatarColor || '#6366f1' }}>{initials}</div>
                      <span>{u.name}</span>
                      {isAssigned && <Check size={13} className="assignee-check" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meta */}
            <div className="task-section task-meta-info">
              <div><Clock size={12} /> Created {format(new Date(task.createdAt), 'MMM d, yyyy')}</div>
              {task.createdBy && <div><User size={12} /> By {task.createdBy.name}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Checklist sub-component ───────────────────────────
function ChecklistSection({ checklist, onToggle, onAdd }) {
  const [newItem, setNewItem] = useState('');
  const [adding, setAdding]   = useState(false);
  const completed = checklist.filter((c) => c.completed).length;

  const submit = () => {
    if (newItem.trim()) { onAdd(newItem.trim()); setNewItem(''); setAdding(false); }
  };

  return (
    <div className="task-section">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <label className="task-section-label" style={{ margin: 0 }}>
          <CheckSquare size={14} /> Checklist {checklist.length > 0 && `(${completed}/${checklist.length})`}
        </label>
        <button className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}>
          <Plus size={13} /> Add item
        </button>
      </div>

      {checklist.length > 0 && (
        <>
          <div className="checklist-progress-bar">
            <div className="checklist-progress-fill" style={{ width: `${(completed / checklist.length) * 100}%` }} />
          </div>
          <div className="checklist-items">
            {checklist.map((item, i) => (
              <label key={i} className="checklist-item">
                <input type="checkbox" checked={item.completed} onChange={() => onToggle(i)} />
                <span className={item.completed ? 'completed' : ''}>{item.text}</span>
              </label>
            ))}
          </div>
        </>
      )}

      {adding && (
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input
            className="form-input"
            placeholder="Add checklist item…"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') setAdding(false); }}
            autoFocus
          />
          <button className="btn btn-primary btn-sm" onClick={submit}>Add</button>
          <button className="btn btn-secondary btn-sm" onClick={() => setAdding(false)}>Cancel</button>
        </div>
      )}
    </div>
  );
}

// ── Comment item ─────────────────────────────────────
function CommentItem({ comment, currentUser, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal]         = useState(comment.content);
  const isOwn = comment.author?._id === currentUser?._id;
  const initials = comment.author?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  const saveEdit = async () => {
    if (!val.trim() || val === comment.content) { setEditing(false); return; }
    try {
      await commentAPI.update(comment._id, val.trim());
      setEditing(false);
    } catch {
      toast.error('Failed to update comment');
    }
  };

  return (
    <div className="comment-item">
      <div className="avatar avatar-sm" style={{ background: comment.author?.avatarColor || '#6366f1', flexShrink: 0 }}>
        {initials}
      </div>
      <div className="comment-content">
        <div className="comment-meta">
          <span className="comment-author">{comment.author?.name}</span>
          <span className="comment-time">{format(new Date(comment.createdAt), 'MMM d, h:mm a')}</span>
          {comment.isEdited && <span className="comment-edited">(edited)</span>}
        </div>
        {editing ? (
          <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
            <textarea
              className="form-input"
              rows={2}
              value={val}
              onChange={(e) => setVal(e.target.value)}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-sm" onClick={saveEdit}>Save</button>
              <button className="btn btn-secondary btn-sm" onClick={() => { setVal(comment.content); setEditing(false); }}>Cancel</button>
            </div>
          </div>
        ) : (
          <p className="comment-text">{comment.content}</p>
        )}
        {isOwn && !editing && (
          <div className="comment-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>
            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={onDelete}>Delete</button>
          </div>
        )}
      </div>
    </div>
  );
}
