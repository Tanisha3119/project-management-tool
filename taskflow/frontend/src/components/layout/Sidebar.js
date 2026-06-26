import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Plus, ChevronLeft, ChevronRight, LogOut, User, Zap } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { projectAPI } from '../../services/api';
import CreateProjectModal from '../board/CreateProjectModal';
import './Sidebar.css';

export default function Sidebar({ isOpen, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    projectAPI.getAll()
      .then((res) => setProjects(res.data.projects))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleProjectCreated = (project) => {
    setProjects((prev) => [project, ...prev]);
    navigate(`/projects/${project._id}`);
  };

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  return (
    <>
      <aside className={`sidebar ${isOpen ? 'open' : 'collapsed'}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon"><Zap size={20} fill="currentColor" /></div>
          {isOpen && <span className="logo-text">TaskFlow</span>}
          <button className="sidebar-toggle btn btn-ghost btn-icon" onClick={onToggle} title="Toggle sidebar">
            {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} title="Dashboard">
            <LayoutDashboard size={18} />
            {isOpen && <span>Dashboard</span>}
          </NavLink>

          {/* Projects section */}
          {isOpen && (
            <div className="sidebar-section-header">
              <span>Projects</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCreateModal(true)} title="New project">
                <Plus size={15} />
              </button>
            </div>
          )}

          {!isOpen && (
            <button className="sidebar-link btn-ghost" onClick={() => setShowCreateModal(true)} title="New project">
              <FolderKanban size={18} />
            </button>
          )}

          <div className="sidebar-projects">
            {projects.map((p) => (
              <NavLink
                key={p._id}
                to={`/projects/${p._id}`}
                className={({ isActive }) => `sidebar-link sidebar-project ${isActive ? 'active' : ''}`}
                title={p.name}
              >
                <span className="project-dot" style={{ background: p.color }} />
                {isOpen && <span className="truncate">{p.name}</span>}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Bottom user area */}
        <div className="sidebar-footer">
          <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} title="Profile">
            <div className="avatar avatar-sm" style={{ background: user?.avatarColor }}>
              {initials}
            </div>
            {isOpen && (
              <div className="sidebar-user-info">
                <span className="font-medium truncate">{user?.name}</span>
                <span className="text-xs text-muted truncate">{user?.email}</span>
              </div>
            )}
          </NavLink>
          <button className="btn btn-ghost btn-icon sidebar-logout" onClick={handleLogout} title="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {showCreateModal && (
        <CreateProjectModal
          onClose={() => setShowCreateModal(false)}
          onCreated={handleProjectCreated}
        />
      )}
    </>
  );
}
