/**
 * SocialWave — Main Application
 * Single-page app controller. Handles routing, auth, and page coordination.
 *
 * Architecture:
 *   app.js          ← router + global state (this file)
 *   api.js          ← HTTP layer
 *   utils.js        ← formatting / DOM helpers
 *   components.js   ← reusable DOM builders
 *
 * Pages rendered:
 *   #feed           ← home feed (followed users prioritized)
 *   #profile/:user  ← public profile
 *   #me             ← own profile
 */

import { Auth, Posts, Comments, Users, AuthState } from './api.js';
import {
  showToast, openModal, closeModal,
  showSpinner, showEmpty, createAvatar, timeAgo, formatCount
} from './utils.js';
import {
  buildPostCard, buildCommentsSection, buildCommentItem, buildUserSuggestion
} from './components.js';

// ─────────────────────────────────────────────
// GLOBAL STATE
// ─────────────────────────────────────────────

let currentUser = AuthState.getUser();
let currentPage = 'feed';        // 'feed' | 'profile' | 'me'
let viewingUsername = null;      // for profile page
let feedPage = 1;
let feedLoading = false;
let feedHasMore = true;
// Track which post's comments are open: postId → commentsSection element
const openComments = new Map();

// ─────────────────────────────────────────────
// BOOT
// ─────────────────────────────────────────────

async function boot() {
  if (!AuthState.isLoggedIn()) {
    showAuthPage('login');
    return;
  }

  try {
    // Refresh user data from server on boot
    currentUser = await Auth.me();
    AuthState.setSession(AuthState.getToken(), currentUser);
  } catch {
    AuthState.clearSession();
    showAuthPage('login');
    return;
  }

  showApp();
  renderSidebarUser();
  navigateTo('feed');
  loadSuggestions();
  setupSearch();
}

document.addEventListener('DOMContentLoaded', boot);

// ─────────────────────────────────────────────
// AUTH PAGES
// ─────────────────────────────────────────────

function showAuthPage(mode) {
  document.getElementById('app-root').classList.add('hidden');
  document.getElementById('auth-root').classList.remove('hidden');
  switchAuthMode(mode);
}

function showApp() {
  document.getElementById('auth-root').classList.add('hidden');
  document.getElementById('app-root').classList.remove('hidden');
}

function switchAuthMode(mode) {
  document.getElementById('login-form-wrap').classList.toggle('hidden', mode !== 'login');
  document.getElementById('register-form-wrap').classList.toggle('hidden', mode !== 'register');
}

// Wire up auth forms
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  const errEl = document.getElementById('login-error');
  btn.disabled = true;
  btn.textContent = 'Signing in…';
  errEl.classList.remove('visible');

  try {
    const data = await Auth.login({
      username: document.getElementById('login-username').value.trim(),
      password: document.getElementById('login-password').value,
    });
    AuthState.setSession(data.token, data.user);
    currentUser = data.user;
    showApp();
    renderSidebarUser();
    navigateTo('feed');
    loadSuggestions();
    setupSearch();
    showToast('Welcome back, ' + currentUser.username + '!', 'success');
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.add('visible');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign in';
  }
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  const errEl = document.getElementById('register-error');
  btn.disabled = true;
  btn.textContent = 'Creating account…';
  errEl.classList.remove('visible');

  try {
    const data = await Auth.register({
      username: document.getElementById('reg-username').value.trim(),
      email: document.getElementById('reg-email').value.trim(),
      password: document.getElementById('reg-password').value,
      password_confirm: document.getElementById('reg-password-confirm').value,
    });
    AuthState.setSession(data.token, data.user);
    currentUser = data.user;
    showApp();
    renderSidebarUser();
    navigateTo('feed');
    loadSuggestions();
    setupSearch();
    showToast('Account created! Welcome to SocialWave 🎉', 'success');
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.add('visible');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create account';
  }
});

// Auth mode switches
document.getElementById('switch-to-register').addEventListener('click', () => switchAuthMode('register'));
document.getElementById('switch-to-login').addEventListener('click', () => switchAuthMode('login'));

// ─────────────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────────────

function navigateTo(page, username = null) {
  currentPage = page;
  viewingUsername = username;

  // Update nav active states
  document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });

  // Show correct page container
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  if (page === 'feed') {
    document.getElementById('page-feed').classList.add('active');
    loadFeed(true);
  } else if (page === 'profile' && username) {
    document.getElementById('page-profile').classList.add('active');
    loadProfile(username);
  } else if (page === 'me') {
    document.getElementById('page-profile').classList.add('active');
    loadProfile(currentUser.username, true);
  }
}

// Sidebar + mobile nav wire-up
document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(item => {
  item.addEventListener('click', () => {
    const page = item.dataset.page;
    if (page === 'me') navigateTo('me');
    else navigateTo(page);
  });
});

// ─────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────

function renderSidebarUser() {
  if (!currentUser) return;
  const el = document.getElementById('sidebar-user-card');
  const avatarWrap = el.querySelector('.sidebar-avatar-wrap');
  const nameEl = el.querySelector('.sidebar-username');
  const handleEl = el.querySelector('.sidebar-handle');

  avatarWrap.innerHTML = '';
  avatarWrap.appendChild(createAvatar(currentUser.avatar_url, currentUser.username, 36));
  nameEl.textContent = currentUser.username;
  handleEl.textContent = `@${currentUser.username}`;

  el.onclick = () => navigateTo('me');
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  try {
    await Auth.logout();
  } catch { /* ignore network error on logout */ }
  AuthState.clearSession();
  currentUser = null;
  openComments.clear();
  document.getElementById('feed-list').innerHTML = '';
  showAuthPage('login');
  showToast('Logged out successfully.', 'info');
});

// ─────────────────────────────────────────────
// SEARCH
// ─────────────────────────────────────────────

function setupSearch() {
  const input = document.getElementById('search-input');
  const results = document.getElementById('search-results');
  let searchTimeout;

  input.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    const q = input.value.trim();
    if (!q) { results.classList.remove('open'); return; }

    searchTimeout = setTimeout(async () => {
      try {
        const users = await Users.search(q);
        results.innerHTML = '';
        if (users.length === 0) {
          results.innerHTML = `<div style="padding:12px 14px;color:var(--text-muted);font-size:0.875rem;">No users found</div>`;
        } else {
          users.forEach(user => {
            const item = document.createElement('div');
            item.className = 'search-result-item';
            item.appendChild(createAvatar(user.avatar_url, user.username, 32));
            const name = document.createElement('span');
            name.style.fontSize = '0.875rem';
            name.style.fontWeight = '600';
            name.textContent = user.username;
            item.appendChild(name);
            item.addEventListener('click', () => {
              results.classList.remove('open');
              input.value = '';
              navigateTo('profile', user.username);
            });
            results.appendChild(item);
          });
        }
        results.classList.add('open');
      } catch { /* silently fail search */ }
    }, 300);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-bar')) results.classList.remove('open');
  });
}

// ─────────────────────────────────────────────
// FEED PAGE
// ─────────────────────────────────────────────

async function loadFeed(reset = false) {
  if (feedLoading) return;
  const list = document.getElementById('feed-list');

  if (reset) {
    feedPage = 1;
    feedHasMore = true;
    list.innerHTML = '';
    openComments.clear();
    showSpinner(list);
  }

  feedLoading = true;

  try {
    const data = await Posts.feed(feedPage);
    list.querySelector('.loading-spinner')?.remove();

    if (data.results.length === 0 && feedPage === 1) {
      showEmpty(list, '🌊', 'Your feed is empty', 'Follow people to see their posts here, or explore all posts below.');
      return;
    }

    data.results.forEach(post => {
      const card = buildPostCard(post, currentUser, {
        onLike: handleLike,
        onComment: handleCommentToggle,
        onEdit: handleEditPost,
        onDelete: handleDeletePost,
        onAuthorClick: (username) => navigateTo('profile', username),
      });
      list.appendChild(card);
    });

    feedHasMore = !!data.next;
    feedPage++;
  } catch (err) {
    showToast('Failed to load feed: ' + err.message, 'error');
  } finally {
    feedLoading = false;
  }
}

// Infinite scroll
const feedList = document.getElementById('feed-list');
const feedObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && feedHasMore && !feedLoading && currentPage === 'feed') {
    loadFeed();
  }
}, { rootMargin: '200px' });

document.getElementById('feed-end-sentinel').let_obs = feedObserver;
feedObserver.observe(document.getElementById('feed-end-sentinel'));

// ─────────────────────────────────────────────
// COMPOSE POST
// ─────────────────────────────────────────────

let composeImageFile = null;

const composeTextarea = document.getElementById('compose-content');
const charCountEl = document.getElementById('char-count');
const composeAvatarWrap = document.getElementById('compose-avatar');
const imagePreviewWrap = document.getElementById('compose-image-preview');

// Set compose avatar once user is loaded
function renderComposeAvatar() {
  if (!currentUser) return;
  composeAvatarWrap.innerHTML = '';
  composeAvatarWrap.appendChild(createAvatar(currentUser.avatar_url, currentUser.username, 44));
}

composeTextarea.addEventListener('input', () => {
  const len = composeTextarea.value.length;
  const max = 2000;
  charCountEl.textContent = `${len}/${max}`;
  charCountEl.className = 'char-count' + (len > max * 0.9 ? ' warning' : '') + (len >= max ? ' danger' : '');
});

// Image attachment
document.getElementById('attach-image-btn').addEventListener('click', () => {
  document.getElementById('compose-image-input').click();
});

document.getElementById('compose-image-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  composeImageFile = file;
  const url = URL.createObjectURL(file);
  imagePreviewWrap.innerHTML = `
    <div class="compose-image-preview">
      <img src="${url}" alt="Preview">
      <button class="compose-image-remove" id="remove-image-btn">✕</button>
    </div>
  `;
  imagePreviewWrap.querySelector('#remove-image-btn').addEventListener('click', () => {
    composeImageFile = null;
    imagePreviewWrap.innerHTML = '';
    document.getElementById('compose-image-input').value = '';
  });
});

document.getElementById('post-submit-btn').addEventListener('click', async () => {
  const content = composeTextarea.value.trim();
  if (!content) { showToast('Post cannot be empty.', 'error'); return; }

  const btn = document.getElementById('post-submit-btn');
  btn.disabled = true;
  btn.textContent = 'Posting…';

  try {
    const formData = new FormData();
    formData.append('content', content);
    if (composeImageFile) formData.append('image', composeImageFile);

    const post = await Posts.create(formData);
    composeTextarea.value = '';
    charCountEl.textContent = '0/2000';
    composeImageFile = null;
    imagePreviewWrap.innerHTML = '';
    document.getElementById('compose-image-input').value = '';

    // Prepend the new post to the feed
    const card = buildPostCard(post, currentUser, {
      onLike: handleLike,
      onComment: handleCommentToggle,
      onEdit: handleEditPost,
      onDelete: handleDeletePost,
      onAuthorClick: (username) => navigateTo('profile', username),
    });

    const list = document.getElementById('feed-list');
    const emptyState = list.querySelector('.empty-state');
    if (emptyState) list.innerHTML = '';
    list.insertBefore(card, list.firstChild);

    showToast('Post published!', 'success');
  } catch (err) {
    showToast('Failed to post: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Post';
  }
});

// ─────────────────────────────────────────────
// LIKES
// ─────────────────────────────────────────────

async function handleLike(postId, likeBtn) {
  if (!currentUser) { showToast('Sign in to like posts.', 'info'); return; }
  try {
    const result = await Posts.like(postId);
    likeBtn.classList.toggle('liked', result.liked);
    likeBtn.querySelector('.like-icon').textContent = result.liked ? '❤️' : '🤍';
    likeBtn.querySelector('.like-count').textContent = formatCount(result.likes_count);

    // Update is_liked state on the post data (for re-renders)
    if (currentPage === 'profile') {
      // Also update in profile post list if open
    }
  } catch (err) {
    showToast('Could not like post: ' + err.message, 'error');
  }
}

// ─────────────────────────────────────────────
// COMMENTS
// ─────────────────────────────────────────────

async function handleCommentToggle(postId, card) {
  if (!currentUser) { showToast('Sign in to comment.', 'info'); return; }

  // If comments are already open, close them
  if (openComments.has(postId)) {
    const existing = openComments.get(postId);
    existing.classList.remove('open');
    setTimeout(() => existing.remove(), 200);
    openComments.delete(postId);
    return;
  }

  try {
    const comments = await Comments.list(postId);
    const section = buildCommentsSection(postId, comments, currentUser, {
      onAddComment: handleAddComment,
      onDeleteComment: handleDeleteComment,
      onAuthorClick: (username) => navigateTo('profile', username),
    });

    card.after(section);
    requestAnimationFrame(() => section.classList.add('open'));
    openComments.set(postId, section);
    section.querySelector('.comment-input')?.focus();
  } catch (err) {
    showToast('Could not load comments: ' + err.message, 'error');
  }
}

async function handleAddComment(postId, content, inputEl, section) {
  try {
    inputEl.disabled = true;
    const comment = await Comments.create(postId, content);

    const list = section.querySelector('.comment-list');
    // Remove "no comments" placeholder if present
    const placeholder = list.querySelector('p');
    if (placeholder) list.innerHTML = '';

    const item = buildCommentItem(comment, currentUser, {
      onDeleteComment: handleDeleteComment,
      onAuthorClick: (username) => navigateTo('profile', username),
    });
    list.appendChild(item);

    inputEl.value = '';
    section.querySelector('button.btn-primary').disabled = true;

    // Update comment count in the card
    const card = section.previousElementSibling;
    const countEl = card?.querySelector('.comment-count');
    if (countEl) {
      const cur = parseInt(countEl.textContent) || 0;
      countEl.textContent = formatCount(cur + 1);
    }
    showToast('Comment posted!', 'success');
  } catch (err) {
    showToast('Failed to post comment: ' + err.message, 'error');
  } finally {
    inputEl.disabled = false;
    inputEl.focus();
  }
}

async function handleDeleteComment(commentId, itemEl) {
  try {
    await Comments.delete(commentId);
    itemEl.remove();
    showToast('Comment deleted.', 'info');
  } catch (err) {
    showToast('Could not delete comment: ' + err.message, 'error');
  }
}

// ─────────────────────────────────────────────
// EDIT / DELETE POST
// ─────────────────────────────────────────────

function handleEditPost(post) {
  const modal = document.getElementById('edit-post-modal');
  const textarea = document.getElementById('edit-post-content');
  textarea.value = post.content;

  modal.dataset.postId = post.id;
  openModal(modal);
  textarea.focus();
}

document.getElementById('edit-post-save').addEventListener('click', async () => {
  const modal = document.getElementById('edit-post-modal');
  const postId = modal.dataset.postId;
  const content = document.getElementById('edit-post-content').value.trim();

  if (!content) { showToast('Content cannot be empty.', 'error'); return; }

  const btn = document.getElementById('edit-post-save');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    const formData = new FormData();
    formData.append('content', content);
    await Posts.update(postId, formData);

    // Update in DOM
    const card = document.querySelector(`.post-card[data-post-id="${postId}"]`);
    if (card) card.querySelector('.post-content').textContent = content;

    closeModal(modal);
    showToast('Post updated.', 'success');
  } catch (err) {
    showToast('Failed to update: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save changes';
  }
});

document.getElementById('edit-post-cancel').addEventListener('click', () => {
  closeModal(document.getElementById('edit-post-modal'));
});

async function handleDeletePost(postId, cardEl) {
  if (!confirm('Delete this post? This cannot be undone.')) return;
  try {
    await Posts.delete(postId);
    // Remove any open comments section too
    if (openComments.has(postId)) {
      openComments.get(postId).remove();
      openComments.delete(postId);
    }
    cardEl.style.transition = 'opacity 0.25s';
    cardEl.style.opacity = '0';
    setTimeout(() => cardEl.remove(), 250);
    showToast('Post deleted.', 'info');
  } catch (err) {
    showToast('Could not delete post: ' + err.message, 'error');
  }
}

// ─────────────────────────────────────────────
// PROFILE PAGE
// ─────────────────────────────────────────────

let profilePostPage = 1;
let profilePostsLoading = false;
let profilePostsHasMore = true;
let profileUsername = null;

async function loadProfile(username, isOwnProfile = false) {
  profileUsername = username;
  profilePostPage = 1;
  profilePostsHasMore = true;

  const container = document.getElementById('profile-content');
  showSpinner(container);

  try {
    const user = await Users.profile(username);
    renderProfileHeader(user, isOwnProfile || (currentUser && user.id === currentUser.id));

    const postsList = document.getElementById('profile-posts-list');
    postsList.innerHTML = '';
    await loadProfilePosts(username, true);
  } catch (err) {
    showToast('Could not load profile: ' + err.message, 'error');
  }
}

function renderProfileHeader(user, isOwnProfile) {
  const header = document.getElementById('profile-header');
  header.innerHTML = '';

  // Top row: avatar + action
  const top = document.createElement('div');
  top.className = 'profile-top';

  const avatarWrap = document.createElement('div');
  avatarWrap.className = 'profile-avatar-wrap';
  const avatarEl = createAvatar(user.avatar_url, user.username, 80);
  avatarEl.className = (user.avatar_url ? 'avatar' : 'avatar-placeholder') + ' profile-avatar';
  avatarWrap.appendChild(avatarEl);

  const actionArea = document.createElement('div');

  if (isOwnProfile) {
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-ghost';
    editBtn.textContent = '✏️ Edit Profile';
    editBtn.addEventListener('click', () => openEditProfileModal(user));
    actionArea.appendChild(editBtn);
  } else if (currentUser) {
    const followBtn = document.createElement('button');
    followBtn.className = `btn ${user.is_following ? 'btn-ghost' : 'btn-primary'}`;
    followBtn.textContent = user.is_following ? 'Following' : 'Follow';
    followBtn.addEventListener('click', async () => {
      try {
        const result = await Users.follow(user.username);
        followBtn.textContent = result.following ? 'Following' : 'Follow';
        followBtn.className = `btn ${result.following ? 'btn-ghost' : 'btn-primary'}`;
        followersCountEl.textContent = formatCount(result.followers_count);
        showToast(result.following ? `Following ${user.username}` : `Unfollowed ${user.username}`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
    actionArea.appendChild(followBtn);
  }

  top.appendChild(avatarWrap);
  top.appendChild(actionArea);

  // User info
  const name = document.createElement('h2');
  name.className = 'profile-name';
  name.textContent = user.username;

  const handle = document.createElement('p');
  handle.className = 'profile-handle';
  handle.textContent = `@${user.username}`;

  const bio = document.createElement('p');
  bio.className = 'profile-bio';
  bio.textContent = user.bio || (isOwnProfile ? 'No bio yet. Edit your profile to add one.' : '');

  // Stats
  const stats = document.createElement('div');
  stats.className = 'profile-stats';

  const followersCountEl = document.createElement('span');
  followersCountEl.textContent = formatCount(user.followers_count);

  const makeStatItem = (valueEl, label, onClick) => {
    const item = document.createElement('div');
    item.className = 'stat-item';
    const val = document.createElement('span');
    val.className = 'stat-value';
    val.appendChild(valueEl instanceof Element ? valueEl : (() => { const s = document.createElement('span'); s.textContent = valueEl; return s; })());
    const lbl = document.createElement('span');
    lbl.className = 'stat-label';
    lbl.textContent = label;
    item.appendChild(val);
    item.appendChild(lbl);
    if (onClick) item.addEventListener('click', onClick);
    return item;
  };

  // posts count (just the number)
  const postsCountEl = document.createElement('span');
  postsCountEl.id = 'profile-posts-count';
  postsCountEl.textContent = '…';

  stats.appendChild(makeStatItem(postsCountEl, 'Posts'));
  stats.appendChild(makeStatItem(followersCountEl, 'Followers', () => openFollowersModal(user.username, 'followers')));
  stats.appendChild(makeStatItem(formatCount(user.following_count), 'Following', () => openFollowersModal(user.username, 'following')));

  header.appendChild(top);
  header.appendChild(name);
  header.appendChild(handle);
  if (bio.textContent) header.appendChild(bio);
  header.appendChild(stats);

  document.getElementById('profile-content').querySelector('.loading-spinner')?.remove();
}

async function loadProfilePosts(username, reset = false) {
  if (profilePostsLoading) return;
  const list = document.getElementById('profile-posts-list');

  if (reset) {
    profilePostPage = 1;
    profilePostsHasMore = true;
    list.innerHTML = '';
    showSpinner(list);
  }

  profilePostsLoading = true;

  try {
    const data = await Users.posts(username, profilePostPage);
    list.querySelector('.loading-spinner')?.remove();

    // Update posts count
    const countEl = document.getElementById('profile-posts-count');
    if (countEl) countEl.textContent = formatCount(data.count);

    if (data.results.length === 0 && profilePostPage === 1) {
      showEmpty(list, '📝', 'No posts yet', username === currentUser?.username ? 'Create your first post!' : '');
      return;
    }

    data.results.forEach(post => {
      const card = buildPostCard(post, currentUser, {
        onLike: handleLike,
        onComment: handleCommentToggle,
        onEdit: handleEditPost,
        onDelete: handleDeletePost,
        onAuthorClick: (uname) => navigateTo('profile', uname),
      });
      list.appendChild(card);
    });

    profilePostsHasMore = !!data.next;
    profilePostPage++;
  } catch (err) {
    showToast('Could not load posts: ' + err.message, 'error');
  } finally {
    profilePostsLoading = false;
  }
}

// Back button on profile page
document.getElementById('profile-back-btn').addEventListener('click', () => navigateTo('feed'));

// Infinite scroll for profile posts
const profileObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && profilePostsHasMore && !profilePostsLoading && currentPage === 'profile') {
    loadProfilePosts(profileUsername);
  }
}, { rootMargin: '200px' });
profileObserver.observe(document.getElementById('profile-end-sentinel'));

// ─────────────────────────────────────────────
// EDIT PROFILE MODAL
// ─────────────────────────────────────────────

let avatarFile = null;

function openEditProfileModal(user) {
  document.getElementById('edit-bio').value = user.bio || '';
  document.getElementById('edit-email').value = user.email || '';
  const preview = document.getElementById('avatar-preview');
  preview.innerHTML = '';
  preview.appendChild(createAvatar(user.avatar_url, user.username, 64));
  openModal(document.getElementById('edit-profile-modal'));
}

document.getElementById('edit-avatar-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  avatarFile = file;
  const img = document.createElement('img');
  img.src = URL.createObjectURL(file);
  img.width = 64;
  img.height = 64;
  img.style.cssText = 'width:64px;height:64px;border-radius:50%;object-fit:cover;';
  const preview = document.getElementById('avatar-preview');
  preview.innerHTML = '';
  preview.appendChild(img);
});

document.getElementById('avatar-upload-btn').addEventListener('click', () => {
  document.getElementById('edit-avatar-input').click();
});

document.getElementById('save-profile-btn').addEventListener('click', async () => {
  const btn = document.getElementById('save-profile-btn');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const formData = new FormData();
  formData.append('bio', document.getElementById('edit-bio').value.trim());
  formData.append('email', document.getElementById('edit-email').value.trim());
  if (avatarFile) formData.append('avatar', avatarFile);

  try {
    const updated = await Auth.updateProfile(formData);
    currentUser = updated;
    AuthState.setSession(AuthState.getToken(), updated);
    avatarFile = null;

    closeModal(document.getElementById('edit-profile-modal'));
    renderSidebarUser();
    renderComposeAvatar();
    loadProfile(currentUser.username, true);
    showToast('Profile updated!', 'success');
  } catch (err) {
    showToast('Update failed: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save changes';
  }
});

document.getElementById('cancel-profile-btn').addEventListener('click', () => {
  closeModal(document.getElementById('edit-profile-modal'));
});

// ─────────────────────────────────────────────
// FOLLOWERS / FOLLOWING MODAL
// ─────────────────────────────────────────────

async function openFollowersModal(username, mode) {
  const modal = document.getElementById('followers-modal');
  const title = document.getElementById('followers-modal-title');
  const list = document.getElementById('followers-list');

  title.textContent = mode === 'followers' ? 'Followers' : 'Following';
  list.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
  openModal(modal);

  try {
    const users = mode === 'followers'
      ? await Users.followers(username)
      : await Users.following(username);

    list.innerHTML = '';

    if (users.length === 0) {
      showEmpty(list, '👥', mode === 'followers' ? 'No followers yet' : 'Not following anyone yet');
      return;
    }

    users.forEach(user => {
      const item = document.createElement('div');
      item.className = 'user-list-item';

      const info = document.createElement('div');
      info.className = 'user-list-info';
      info.appendChild(createAvatar(user.avatar_url, user.username, 40));

      const text = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'user-list-name';
      name.textContent = user.username;
      text.appendChild(name);
      info.appendChild(text);

      info.addEventListener('click', () => {
        closeModal(modal);
        navigateTo('profile', user.username);
      });

      item.appendChild(info);
      list.appendChild(item);
    });
  } catch (err) {
    showToast('Could not load users: ' + err.message, 'error');
  }
}

document.getElementById('close-followers-modal').addEventListener('click', () => {
  closeModal(document.getElementById('followers-modal'));
});

// ─────────────────────────────────────────────
// RIGHT SIDEBAR SUGGESTIONS
// ─────────────────────────────────────────────

async function loadSuggestions() {
  const container = document.getElementById('suggestions-list');
  if (!container) return;

  try {
    // Search for a very common letter to get a variety of users
    const users = await Users.search('a');
    container.innerHTML = '';

    const filtered = users.filter(u => u.username !== currentUser?.username).slice(0, 5);
    if (filtered.length === 0) {
      container.innerHTML = `<p style="color:var(--text-muted);font-size:0.8125rem;">No suggestions right now.</p>`;
      return;
    }

    filtered.forEach(user => {
      const suggestion = buildUserSuggestion(
        user,
        async (username, btn) => {
          try {
            const result = await Users.follow(username);
            btn.textContent = result.following ? 'Following' : 'Follow';
            btn.className = `btn btn-sm ${result.following ? 'btn-ghost' : 'btn-primary'}`;
            showToast(result.following ? `Following ${username}` : `Unfollowed ${username}`, 'success');
          } catch (err) {
            showToast(err.message, 'error');
          }
        },
        (username) => navigateTo('profile', username)
      );
      container.appendChild(suggestion);
    });
  } catch { /* suggestions are non-critical, silently fail */ }
}

// ─────────────────────────────────────────────
// COMPOSE AVATAR (rendered after login)
// ─────────────────────────────────────────────

// Called on boot after currentUser is set
setTimeout(() => {
  if (currentUser) renderComposeAvatar();
}, 100);
