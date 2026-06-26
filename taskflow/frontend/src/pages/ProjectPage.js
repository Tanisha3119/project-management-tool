import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Settings, Users, Copy, Plus, Activity, ArrowLeft, Hash,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { projectAPI } from '../services/api';
import { joinProject, leaveProject, getSocket } from '../services/socket';
import KanbanBoard from '../components/board/KanbanBoard';
import ActivityPanel from '../components/board/ActivityPanel';
import ProjectSettingsModal from '../components/board/ProjectSettingsModal';
import './ProjectPage.css';

export default function ProjectPage() {
  const { projectId } = useParams();
  const navigate      = useNavigate();

  const [project, setProject]       = useState(null);
  const [tasks, setTasks]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showActivity, setShowActivity] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab]   = useState('board'); // 'board' | 'members'

  // Fetch project data
  const fetchProject = useCallback(async () => {
    try {
      const res = await projectAPI.getOne(projectId);
      setProject(res.data.project);
      setTasks(res.data.tasks);
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) {
        toast.error('Project not found or access denied.');
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  }, [projectId, navigate]);

  useEffect(() => { fetchProject(); }, [fetchProject]);

  // Join Socket.io room for real-time updates
  useEffect(() => {
    joinProject(projectId);

    const socket = getSocket();
    if (!socket) return;

    const onTaskCreated   = ({ task })    => setTasks((p) => [...p, task]);
    const onTaskUpdated   = ({ task })    => setTasks((p) => p.map((t) => t._id === task._id ? task : t));
    const onTaskDeleted   = ({ taskId })  => setTasks((p) => p.filter((t) => t._id !== taskId));
    const onTaskReordered = ({ tasks: reordered }) =>
      setTasks((prev) => prev.map((t) => {
        const upd = reordered.find((r) => r._id === t._id);
        return upd ? { ...t, ...upd } : t;
      }));
    const onProjectUpdated = ({ project: upd }) => setProject(upd);
    const onMemberRemoved  = ({ userId }) =>
      setProject((p) => p ? { ...p, members: p.members.filter((m) => (m.user?._id || m.user) !== userId) } : p);

    socket.on('task:created',        onTaskCreated);
    socket.on('task:updated',        onTaskUpdated);
    socket.on('task:deleted',        onTaskDeleted);
    socket.on('task:reordered',      onTaskReordered);
    socket.on('project:updated',     onProjectUpdated);
    socket.on('project:member_removed', onMemberRemoved);

    return () => {
      leaveProject(projectId);
      socket.off('task:created',        onTaskCreated);
      socket.off('task:updated',        onTaskUpdated);
      socket.off('task:deleted',        onTaskDeleted);
      socket.off('task:reordered',      onTaskReordered);
      socket.off('project:updated',     onProjectUpdated);
      socket.off('project:member_removed', onMemberRemoved);
    };
  }, [projectId]);

  const copyInviteCode = () => {
    if (project?.inviteCode) {
      navigator.clipboard.writeText(project.inviteCode);
      toast.success('Invite code copied!');
    }
  };

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner" style={{ width: 40, height: 40 }} />
        <span>Loading project…</span>
      </div>
    );
  }

  if (!project) return null;

  const taskStats = {
    total: tasks.length,
    done:  tasks.filter((t) => t.status === 'done').length,
    inProgress: tasks.filter((t) => t.status === 'in-progress').length,
  };

  return (
    <div className="project-page">
      {/* ── Project Header ── */}
      <div className="project-header">
        <div className="project-header-left">
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/dashboard')} title="Back">
            <ArrowLeft size={18} />
          </button>
          <div className="project-color-badge" style={{ background: project.color }}>
            {project.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="project-page-title">{project.name}</h1>
            {project.description && (
              <p className="project-page-desc">{project.description}</p>
            )}
          </div>
        </div>

        <div className="project-header-right">
          {/* Stats */}
          <div className="project-stats">
            <span className="stat-chip">{taskStats.total} tasks</span>
            <span className="stat-chip" style={{ color: 'var(--success)' }}>{taskStats.done} done</span>
          </div>

          {/* Member avatars */}
          <div className="member-avatars-header">
            {project.members?.slice(0, 5).map((m) => {
              const u = m.user;
              const ini = u?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
              return (
                <div key={u?._id} className="avatar avatar-sm" style={{ background: u?.avatarColor || '#6366f1', border: '2px solid var(--bg)', marginLeft: -6 }} title={u?.name}>
                  {ini}
                </div>
              );
            })}
          </div>

          {/* Invite code */}
          <button className="btn btn-secondary btn-sm" onClick={copyInviteCode} title="Copy invite code">
            <Hash size={14} /> {project.inviteCode}
            <Copy size={13} />
          </button>

          <button className="btn btn-ghost btn-icon" onClick={() => setShowActivity((v) => !v)} title="Activity log">
            <Activity size={18} />
          </button>
          <button className="btn btn-ghost btn-icon" onClick={() => setShowSettings(true)} title="Settings">
            <Settings size={18} />
          </button>
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="project-tabs">
        <button
          className={`project-tab ${activeTab === 'board' ? 'active' : ''}`}
          onClick={() => setActiveTab('board')}
        >Board</button>
        <button
          className={`project-tab ${activeTab === 'members' ? 'active' : ''}`}
          onClick={() => setActiveTab('members')}
        >
          <Users size={14} /> Members ({project.members?.length || 0})
        </button>
      </div>

      {/* ── Content ── */}
      <div className="project-content">
        {activeTab === 'board' && (
          <KanbanBoard
            project={project}
            tasks={tasks}
            members={project.members}
            onTasksChange={setTasks}
          />
        )}

        {activeTab === 'members' && (
          <MembersTab project={project} onProjectUpdated={setProject} />
        )}
      </div>

      {/* ── Activity side panel ── */}
      {showActivity && (
        <ActivityPanel projectId={projectId} onClose={() => setShowActivity(false)} />
      )}

      {/* ── Settings modal ── */}
      {showSettings && (
        <ProjectSettingsModal
          project={project}
          onClose={() => setShowSettings(false)}
          onUpdated={(upd) => setProject(upd)}
        />
      )}
    </div>
  );
}

// ── Members tab ────────────────────────────────────────────────
function MembersTab({ project, onProjectUpdated }) {
  const removeMember = async (userId) => {
    if (!window.confirm('Remove this member from the project?')) return;
    try {
      await projectAPI.removeMember(project._id, userId);
      onProjectUpdated({
        ...project,
        members: project.members.filter((m) => (m.user?._id || m.user) !== userId),
      });
      toast.success('Member removed');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove member');
    }
  };

  return (
    <div className="members-tab">
      <h3 style={{ marginBottom: 16 }}>Project Members</h3>
      <div className="members-list">
        {project.members?.map((m) => {
          const u = m.user;
          if (!u) return null;
          const initials = u.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
          return (
            <div key={u._id} className="member-row">
              <div className="avatar avatar-md" style={{ background: u.avatarColor || '#6366f1' }}>{initials}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{u.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>{u.email}</div>
              </div>
              <span className={`badge ${m.role === 'owner' ? 'badge-purple' : m.role === 'admin' ? 'badge-yellow' : 'badge-gray'}`}>
                {m.role}
              </span>
              {m.role !== 'owner' && (
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => removeMember(u._id)}
                >
                  Remove
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
