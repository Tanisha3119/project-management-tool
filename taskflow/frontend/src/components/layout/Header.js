import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Bell, Check, Trash2, X } from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';
import { formatDistanceToNow } from 'date-fns';
import './Header.css';

export default function Header({ onMenuClick }) {
  const { notifications, unreadCount, markRead, markAllRead, removeNotification } = useNotifications();
  const [showPanel, setShowPanel] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  // Close panel on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setShowPanel(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleNotifClick = (n) => {
    if (!n.isRead) markRead(n._id);
    if (n.link) {
      navigate(n.link);
      setShowPanel(false);
    }
  };

  return (
    <header className="app-header">
      <button className="btn btn-ghost btn-icon" onClick={onMenuClick} title="Toggle sidebar">
        <Menu size={20} />
      </button>

      <div className="header-right">
        {/* Notifications */}
        <div className="notif-wrapper" ref={panelRef}>
          <button
            className="btn btn-ghost btn-icon notif-btn"
            onClick={() => setShowPanel((v) => !v)}
            title="Notifications"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showPanel && (
            <div className="notif-panel">
              <div className="notif-header">
                <span className="font-semibold">Notifications</span>
                {unreadCount > 0 && (
                  <button className="btn btn-ghost btn-sm" onClick={markAllRead}>
                    <Check size={13} /> Mark all read
                  </button>
                )}
              </div>

              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="empty-state" style={{ padding: '32px 16px' }}>
                    <Bell size={28} />
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  notifications.slice(0, 15).map((n) => (
                    <div
                      key={n._id}
                      className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                      onClick={() => handleNotifClick(n)}
                    >
                      <div className="notif-dot-wrap">
                        {!n.isRead && <span className="notif-dot" />}
                      </div>
                      <div className="notif-body">
                        <p className="notif-title">{n.title}</p>
                        <p className="notif-msg">{n.message}</p>
                        <span className="notif-time">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <button
                        className="btn btn-ghost btn-icon notif-del"
                        onClick={(e) => { e.stopPropagation(); removeNotification(n._id); }}
                        title="Dismiss"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
