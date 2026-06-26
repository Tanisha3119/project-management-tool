import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderKanban, Users, CheckSquare, ArrowRight, Hash } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import CreateProjectModal from '../components/board/CreateProjectModal';
import JoinProjectModal  from '../components/board/JoinProjectModal';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [showCreate, setShowCreate]   = useState(false);
  const [showJoin, setShowJoin]       = useState(false);

  useEffect(() => {
    projectAPI.getAll()
      .then((res) => setProjects(res.data.projects))
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoading(false));
  }, []);

  const handleCreated = (project) => {
    setProjects((prev) => [project, ...prev]);
    setShowCreate(false);
  };

  const handleJoined = (project) => {
    setProjects((prev) => [project, ...prev]);
    setShowJoin(false);
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="dashboard">
      {/* Hero greeting */}
      <div className="dashboard-hero">
        <div className="avatar avatar-lg" style={{ background: user?.avatarColor }}>{initials}</div>
        <div>
          <h1>{greeting()}, {user?.name?.split(' ')[0]}!</h1>
          <p>Here's what's happening across your projects.</p>
        </div>
      </div>

      {/* Quick stats */}
      <div className="stat-row">
        <div className="stat-card">
          <FolderKanban size={20} color="var(--primary)" />
          <div>
            <div className="stat-num">{projects.length}</div>
            <div className="stat-label">Active Projects</div>
          </div>
        </div>
        <div className="stat-card">
          <CheckSquare size={20} color="var(--success)" />
          <div>
            <div className="stat-num">{projects.reduce((s, p) => s + (p.taskCount || 0), 0)}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
        </div>
        <div className="stat-card">
          <Users size={20} color="var(--warning)" />
          <div>
            <div className="stat-num">
              {new Set(projects.flatMap((p) => p.members?.map((m) => m.user?._id || m.user) || [])).size}
            </div>
            <div className="stat-label">Collaborators</div>
          </div>
        </div>
      </div>

      {/* Projects section */}
      <div className="section-header">
        <h2>Your Projects</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowJoin(true)}>
            <Hash size={15} /> Join Project
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            <Plus size={15} /> New Project
          </button>
        </div>
      </div>

      {loading ? (
        <div className="page-loader" style={{ minHeight: 200 }}>
          <div className="spinner" style={{ width: 36, height: 36 }} />
        </div>
      ) : projects.length === 0 ? (
        <div className="empty-state card">
          <FolderKanban size={40} />
          <h3>No projects yet</h3>
          <p>Create your first project or join one with an invite code.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={15} /> Create Project
            </button>
            <button className="btn btn-secondary" onClick={() => setShowJoin(true)}>
              <Hash size={15} /> Join Project
            </button>
          </div>
        </div>
      ) : (
        <div className="project-grid">
          {projects.map((project) => (
            <ProjectCard key={project._id} project={project} />
          ))}
          {/* Add new card */}
          <button className="project-card project-card-new" onClick={() => setShowCreate(true)}>
            <Plus size={28} />
            <span>New Project</span>
          </button>
        </div>
      )}

      {showCreate && (
        <CreateProjectModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />
      )}
      {showJoin && (
        <JoinProjectModal onClose={() => setShowJoin(false)} onJoined={handleJoined} />
      )}
    </div>
  );
}

function ProjectCard({ project }) {
  const memberCount = project.members?.length || 0;
  const initials    = project.name.slice(0, 2).toUpperCase();

  return (
    <Link to={`/projects/${project._id}`} className="project-card" style={{ '--proj-color': project.color }}>
      <div className="project-card-top">
        <div className="project-icon" style={{ background: project.color }}>{initials}</div>
        <span className="project-task-count">{project.taskCount || 0} tasks</span>
      </div>
      <h3 className="project-name">{project.name}</h3>
      {project.description && (
        <p className="project-desc">{project.description}</p>
      )}
      <div className="project-card-footer">
        <div className="member-avatars">
          {project.members?.slice(0, 4).map((m) => {
            const u   = m.user;
            const ini = u?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
            return (
              <div key={u?._id || Math.random()} className="avatar avatar-sm" style={{ background: u?.avatarColor || '#6366f1' }} title={u?.name}>
                {ini}
              </div>
            );
          })}
          {memberCount > 4 && <div className="avatar avatar-sm" style={{ background: 'var(--bg-hover)' }}>+{memberCount - 4}</div>}
        </div>
        <ArrowRight size={15} color="var(--text-3)" />
      </div>
      <div className="project-color-bar" style={{ background: project.color }} />
    </Link>
  );
}
