/**
 * SocialWave Utilities
 * Shared helpers for DOM manipulation, formatting, and UI components.
 */

// ─────────────────────────────────────────────
// TIME FORMATTING
// ─────────────────────────────────────────────

/**
 * Returns a relative time string like "2h ago", "just now", "3d ago".
 * Falls back to locale date string for posts older than 7 days.
 */
function timeAgo(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─────────────────────────────────────────────
// AVATAR HELPERS
// ─────────────────────────────────────────────

/**
 * Creates an avatar element — img if URL exists, initials placeholder otherwise.
 * @param {string|null} avatarUrl
 * @param {string} username
 * @param {number} size  - pixel size
 */
function createAvatar(avatarUrl, username, size = 40) {
  if (avatarUrl) {
    const img = document.createElement('img');
    img.src = avatarUrl;
    img.alt = username;
    img.className = 'avatar';
    img.width = size;
    img.height = size;
    img.style.width = `${size}px`;
    img.style.height = `${size}px`;
    return img;
  }

  const div = document.createElement('div');
  div.className = 'avatar-placeholder';
  div.style.width = `${size}px`;
  div.style.height = `${size}px`;
  div.style.fontSize = `${Math.floor(size * 0.38)}px`;
  div.textContent = username ? username[0].toUpperCase() : '?';
  return div;
}

// ─────────────────────────────────────────────
// TOAST NOTIFICATIONS
// ─────────────────────────────────────────────

let toastContainer = null;

function getToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'error'|'info'} type
 * @param {number} duration  milliseconds
 */
function showToast(message, type = 'info', duration = 3000) {
  const container = getToastContainer();
  const toast = document.createElement('div');
  const icons = { success: '✓', error: '✕', info: 'ℹ' };

  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  // Force reflow then animate in
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('show'));
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

// ─────────────────────────────────────────────
// MODAL HELPERS
// ─────────────────────────────────────────────

function openModal(overlayEl) {
  overlayEl.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(overlayEl) {
  overlayEl.classList.remove('open');
  document.body.style.overflow = '';
}

// Close modal on backdrop click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    closeModal(e.target);
  }
});

// ─────────────────────────────────────────────
// NUMBER FORMATTING
// ─────────────────────────────────────────────

/** Format large numbers: 1200 → "1.2K", 1000000 → "1M" */
function formatCount(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

// ─────────────────────────────────────────────
// DOM HELPERS
// ─────────────────────────────────────────────

/** Create element with classes and optional inner HTML */
function el(tag, classes = '', html = '') {
  const elem = document.createElement(tag);
  if (classes) elem.className = classes;
  if (html) elem.innerHTML = html;
  return elem;
}

/** Safely set text (prevents XSS) */
function setText(elem, text) {
  elem.textContent = text;
}

/** Show loading spinner inside a container */
function showSpinner(container) {
  container.innerHTML = `
    <div class="loading-spinner">
      <div class="spinner"></div>
    </div>
  `;
}

/** Show empty state inside a container */
function showEmpty(container, icon, title, text = '') {
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">${icon}</div>
      <div class="empty-state-title">${title}</div>
      ${text ? `<div class="empty-state-text">${text}</div>` : ''}
    </div>
  `;
}

export {
  timeAgo, createAvatar, showToast,
  openModal, closeModal,
  formatCount, el, setText,
  showSpinner, showEmpty
};
