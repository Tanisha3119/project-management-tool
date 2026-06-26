"""
SocialWave Data Models

Schema design:
  User        - extends AbstractUser with profile fields
  Post        - text + optional image, authored by User
  Comment     - belongs to Post and User
  Like        - junction table for Post <-> User likes
  Follow      - junction table for follower <-> followed relationships
"""

from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone


class User(AbstractUser):
    """Extended user model with social profile fields."""
    bio = models.TextField(max_length=500, blank=True, default='')
    avatar = models.ImageField(
        upload_to='avatars/',
        null=True,
        blank=True,
        default=None
    )
    # Cached counts — updated via signals for fast reads
    followers_count = models.PositiveIntegerField(default=0)
    following_count = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'users'

    def __str__(self):
        return self.username

    @property
    def avatar_url(self):
        """Return avatar URL or None — let frontend handle fallback."""
        if self.avatar:
            return self.avatar.url
        return None


class Post(models.Model):
    """A user's post — text required, image optional."""
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='posts'
    )
    content = models.TextField(max_length=2000)
    image = models.ImageField(
        upload_to='posts/',
        null=True,
        blank=True,
        default=None
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    likes_count = models.PositiveIntegerField(default=0)  # Cached

    class Meta:
        db_table = 'posts'
        ordering = ['-created_at']  # Latest first by default

    def __str__(self):
        return f'{self.author.username}: {self.content[:50]}'


class Comment(models.Model):
    """A comment on a post. Simple flat structure (no nesting)."""
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='comments'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='comments'
    )
    content = models.TextField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'comments'
        ordering = ['created_at']  # Oldest first — read top to bottom

    def __str__(self):
        return f'{self.author.username} on post {self.post_id}: {self.content[:30]}'


class Like(models.Model):
    """
    Junction table for Post <-> User likes.
    unique_together enforces one like per user per post.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='likes'
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='liked_by'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'likes'
        unique_together = ('user', 'post')

    def __str__(self):
        return f'{self.user.username} likes post {self.post_id}'


class Follow(models.Model):
    """
    Directed follow relationship: follower follows followed.
    E.g. Alice follows Bob: follower=Alice, followed=Bob
    """
    follower = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='following_set'  # people THIS user follows
    )
    followed = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='followers_set'  # people who follow THIS user
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'follows'
        unique_together = ('follower', 'followed')

    def __str__(self):
        return f'{self.follower.username} → {self.followed.username}'
