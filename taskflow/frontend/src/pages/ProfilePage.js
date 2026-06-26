import React, { useState } from 'react';
import { User, Lock, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { userAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import './ProfilePage.css';

const AVATAR_COLORS = [
  '#6366f1','#8b5cf6','#ec4899','#ef4444',
  '#f59e0b','#10b981','#3b82f6','#06b6d4',
  '#84cc16','#f97316',
];

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name:        user?.name || '',
    bio:         user?.bio  || '',
    avatarColor: user?.avatarColor || '#6366f1',
  });
  const [pwForm, setPwForm]     = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw]           = useState(false);

  const initials = profileForm.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) { toast.error('Name is required'); return; }
    setSavingProfile(true);
    try {
      const res = await userAPI.updateProfile({
        name:        profileForm.name,
        bio:         profileForm.bio,
        avatarColor: profileForm.avatarColor,
      });
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (pwForm.newPassword !== pwForm.confirm) { toast.error('Passwords do not match'); return; }
    setSavingPw(true);
    try {
      await userAPI.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword:     pwForm.newPassword,
      });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="profile-page">
      <h1 style={{ marginBottom: 24 }}>My Profile</h1>

      <div className="profile-grid">
        {/* ── Profile card ── */}
        <div className="card profile-card">
          <div className="profile-avatar-section">
            <div className="avatar avatar-xl" style={{ background: profileForm.avatarColor }}>
              {initials}
            </div>
            <div>
              <h2>{user?.name}</h2>
              <p style={{ margin: 0, fontSize: '0.875rem' }}>{user?.email}</p>
            </div>
          </div>

          <div className="divider" />

          <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={16} /> Profile Info
            </h3>

            <div className="form-group">
              <label className="form-label">Display Name</label>
              <input
                className="form-input"
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Tell your team about yourself…"
                value={profileForm.bio}
                onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Avatar Color</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c} type="button"
                    onClick={() => setProfileForm((p) => ({ ...p, avatarColor: c }))}
                    style={{
                      width: 32, height: 32, borderRadius: '50%',
                      background: c, border: 'none', cursor: 'pointer',
                      outline: profileForm.avatarColor === c ? `3px solid ${c}` : '3px solid transparent',
                      outlineOffset: 2, transition: 'outline 0.15s',
                    }}
                  />
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <Save size={14} />}
              Save Profile
            </button>
          </form>
        </div>

        {/* ── Password card ── */}
        <div className="card">
          <form onSubmit={handlePasswordSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={16} /> Change Password
            </h3>

            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter current password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Min. 6 characters"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Re-enter new password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingPw}>
              {savingPw ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <Lock size={14} />}
              Change Password
            </button>
          </form>

          {/* Account info */}
          <div className="divider" />
          <div style={{ fontSize: '0.8rem', color: 'var(--text-3)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div>Email: <span style={{ color: 'var(--text-2)' }}>{user?.email}</span></div>
            <div>Member since: <span style={{ color: 'var(--text-2)' }}>
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '—'}
            </span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
