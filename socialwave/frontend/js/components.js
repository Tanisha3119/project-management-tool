/**
 * SocialWave UI Components
 * Reusable post card, comment, and user card builders.
 * Each function returns a DOM element ready to be mounted.
 */

import { timeAgo, createAvatar, formatCount } from './utils.js';

/**
 * Build a full post card DOM element.
 *
 * @param {object}   post        - Post data from API
 * @param {object}   currentUser - Logged-in user (or null)
 * @param {object}   handlers    - { onLike, onComment, onEdit, onDelete, onAuthorClick }
 */
function buildPostCard(post, currentUser, handlers = {}) {
  const card = document.createElement('article');
  card.className = 'post-card';
  card.dataset.postId = post.id;

  const isOwner = currentUser && post.author.id === currentUser.id;
  const isLiked = post.is_liked;

  // Avatar column
  const avatarCol = document.createElement('div');
  const avatar = createAvatar(post.author.avatar_url, post.author.username, 44);
  avatar.style.cursor = 'pointer';
  avatar.addEventListener('click', (e) => {
    e.stopPropagation();
    handlers.onAuthorClick?.(post.author.username);
  });
  avatarCol.appendChild(avatar);

  // Post body
  const body = document.createElement('div');
  body.className = 'post-body';

  // Header row
  const header = document.createElement('div');
  header.className = 'post-header';

  const authorWrap = document.createElement('div');
  authorWrap.className = 'post-author';

  const authorName = document.createElement('span');
  authorName.className = 'post-author-name';
  authorName.textContent = post.author.username;
  authorName.addEventListener('click', (e) => {
    e.stopPropagation();
    handlers.onAuthorClick?.(post.author.username);
  });

  const timeEl = document.createElement('span');
  timeEl.className = 'post-time';
  timeEl.textContent = timeAgo(post.created_at);
  timeEl.title = new Date(post.created_at).toLocaleString();

  authorWrap.appendChild(authorName);
  authorWrap.appendChild(timeEl);

  // Context menu (edit/delete) — only for owner
  const menuWrap = document.createElement('div');
  menuWrap.className = 'post-menu';

  if (isOwner) {
    const menuBtn = document.createElement('button');
    menuBtn.className = 'post-menu-btn';
    menuBtn.innerHTML = '···';
    menuBtn.setAttribute('aria-label', 'Post options');

    const dropdown = document.createElement('div');
    dropdown.className = 'dropdown-menu';

    const editItem = document.createElement('button');
    editItem.className = 'dropdown-item';
    editItem.innerHTML = '✏️  Edit post';
    editItem.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.remove('open');
      handlers.onEdit?.(post);
    });

    const deleteItem = document.createElement('button');
    deleteItem.className = 'dropdown-item danger';
    deleteItem.innerHTML = '🗑️  Delete post';
    deleteItem.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.remove('open');
      handlers.onDelete?.(post.id, card);
    });

    dropdown.appendChild(editItem);
    dropdown.appendChild(deleteItem);

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => dropdown.classList.remove('open'), { once: false });

    menuWrap.appendChild(menuBtn);
    menuWrap.appendChild(dropdown);
  }

  header.appendChild(authorWrap);
  header.appendChild(menuWrap);

  // Content
  const content = document.createElement('p');
  content.className = 'post-content';
  content.textContent = post.content;

  // Optional image
  let imageEl = null;
  if (post.image_url) {
    imageEl = document.createElement('img');
    imageEl.className = 'post-image';
    imageEl.src = post.image_url;
    imageEl.alt = 'Post image';
    imageEl.loading = 'lazy';
  }

  // Action bar
  const actions = document.createElement('div');
  actions.className = 'post-actions';

  // Like button
  const likeBtn = document.createElement('button');
  likeBtn.className = `action-btn like-btn ${isLiked ? 'liked' : ''}`;
  likeBtn.dataset.postId = post.id;
  likeBtn.innerHTML = `
    <span class="like-icon">${isLiked ? '❤️' : '🤍'}</span>
    <span class="action-count like-count">${formatCount(post.likes_count)}</span>
  `;
  likeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handlers.onLike?.(post.id, likeBtn);
  });

  // Comment button
  const commentBtn = document.createElement('button');
  commentBtn.className = 'action-btn comment-btn';
  commentBtn.innerHTML = `
    <span>💬</span>
    <span class="action-count comment-count">${formatCount(post.comments_count)}</span>
  `;
  commentBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handlers.onComment?.(post.id, card);
  });

  actions.appendChild(likeBtn);
  actions.appendChild(commentBtn);

  // Assemble body
  body.appendChild(header);
  body.appendChild(content);
  if (imageEl) body.appendChild(imageEl);
  body.appendChild(actions);

  // Assemble card
  card.appendChild(avatarCol);
  card.appendChild(body);

  return card;
}

/**
 * Build the inline comments section (shown/hidden on toggle).
 * Appended right after the post card in the feed.
 */
function buildCommentsSection(postId, comments, currentUser, handlers = {}) {
  const section = document.createElement('div');
  section.className = 'comments-section';
  section.dataset.postId = postId;

  // Compose area
  const compose = document.createElement('div');
  compose.className = 'comment-compose';

  const composeAvatar = createAvatar(
    currentUser?.avatar_url || null,
    currentUser?.username || 'U',
    32
  );

  const inputWrap = document.createElement('div');
  inputWrap.className = 'comment-input-wrap';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'comment-input';
  input.placeholder = 'Add a comment…';
  input.maxLength = 500;

  const sendBtn = document.createElement('button');
  sendBtn.className = 'btn btn-primary btn-sm';
  sendBtn.textContent = 'Post';
  sendBtn.disabled = true;

  input.addEventListener('input', () => {
    sendBtn.disabled = !input.value.trim();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && input.value.trim()) {
      e.preventDefault();
      handlers.onAddComment?.(postId, input.value.trim(), input, section);
    }
  });

  sendBtn.addEventListener('click', () => {
    if (input.value.trim()) {
      handlers.onAddComment?.(postId, input.value.trim(), input, section);
    }
  });

  inputWrap.appendChild(input);
  inputWrap.appendChild(sendBtn);
  compose.appendChild(composeAvatar);
  compose.appendChild(inputWrap);

  // Comment list
  const list = document.createElement('div');
  list.className = 'comment-list';

  if (comments.length === 0) {
    list.innerHTML = `<p style="padding:12px 0; color:var(--text-muted); font-size:0.875rem;">No comments yet. Be the first!</p>`;
  } else {
    comments.forEach(comment => {
      list.appendChild(buildCommentItem(comment, currentUser, handlers));
    });
  }

  section.appendChild(compose);
  section.appendChild(list);

  return section;
}

/** Build a single comment item element. */
function buildCommentItem(comment, currentUser, handlers = {}) {
  const item = document.createElement('div');
  item.className = 'comment-item';
  item.dataset.commentId = comment.id;

  const avatar = createAvatar(comment.author.avatar_url, comment.author.username, 32);

  const body = document.createElement('div');
  body.className = 'comment-body';

  const header = document.createElement('div');
  header.className = 'comment-header';

  const authorEl = document.createElement('span');
  authorEl.className = 'comment-author';
  authorEl.textContent = comment.author.username;
  authorEl.addEventListener('click', () => handlers.onAuthorClick?.(comment.author.username));

  const meta = document.createElement('div');
  meta.style.display = 'flex';
  meta.style.alignItems = 'center';
  meta.style.gap = '8px';

  const timeEl = document.createElement('span');
  timeEl.className = 'comment-meta';
  timeEl.textContent = timeAgo(comment.created_at);

  meta.appendChild(timeEl);

  // Delete button — for comment author or post owner
  const isCommentOwner = currentUser && comment.author.id === currentUser.id;
  if (isCommentOwner) {
    const delBtn = document.createElement('button');
    delBtn.className = 'comment-delete';
    delBtn.textContent = '✕';
    delBtn.title = 'Delete comment';
    delBtn.addEventListener('click', () => {
      handlers.onDeleteComment?.(comment.id, item);
    });
    meta.appendChild(delBtn);
  }

  header.appendChild(authorEl);
  header.appendChild(meta);

  const contentEl = document.createElement('p');
  contentEl.className = 'comment-content';
  contentEl.textContent = comment.content;

  body.appendChild(header);
  body.appendChild(contentEl);

  item.appendChild(avatar);
  item.appendChild(body);

  return item;
}

/**
 * Build a compact user suggestion card for the right sidebar.
 */
function buildUserSuggestion(user, onFollow, onProfileClick) {
  const item = document.createElement('div');
  item.className = 'suggestion-item';

  const info = document.createElement('div');
  info.className = 'suggestion-info';
  info.appendChild(createAvatar(user.avatar_url, user.username, 36));

  const text = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'suggestion-name';
  name.textContent = user.username;
  const handle = document.createElement('div');
  handle.className = 'suggestion-handle';
  handle.textContent = `${formatCount(user.followers_count || 0)} followers`;
  text.appendChild(name);
  text.appendChild(handle);
  info.appendChild(text);

  info.addEventListener('click', () => onProfileClick?.(user.username));

  const followBtn = document.createElement('button');
  followBtn.className = 'btn btn-ghost btn-sm';
  followBtn.textContent = 'Follow';
  followBtn.addEventListener('click', () => onFollow?.(user.username, followBtn));

  item.appendChild(info);
  item.appendChild(followBtn);

  return item;
}

export { buildPostCard, buildCommentsSection, buildCommentItem, buildUserSuggestion };
