"""
SocialWave API URL Routes
All endpoints live under /api/ prefix (set in root urls.py).
"""

from django.urls import path
from . import views

urlpatterns = [
    # ── Auth ──────────────────────────────────────────────
    path('auth/register/', views.register, name='register'),
    path('auth/login/', views.login, name='login'),
    path('auth/logout/', views.logout, name='logout'),
    path('auth/me/', views.me, name='me'),

    # ── Feed ──────────────────────────────────────────────
    path('feed/', views.feed, name='feed'),

    # ── Posts ─────────────────────────────────────────────
    path('posts/', views.posts_list_create, name='posts-list-create'),
    path('posts/<int:post_id>/', views.post_detail, name='post-detail'),
    path('posts/<int:post_id>/like/', views.toggle_like, name='toggle-like'),
    path('posts/<int:post_id>/comments/', views.comments_list_create, name='comments'),

    # ── Comments ──────────────────────────────────────────
    path('comments/<int:comment_id>/', views.comment_delete, name='comment-delete'),

    # ── Users ─────────────────────────────────────────────
    path('users/', views.users_search, name='users-search'),
    path('users/<str:username>/', views.user_profile, name='user-profile'),
    path('users/<str:username>/posts/', views.user_posts, name='user-posts'),
    path('users/<str:username>/follow/', views.toggle_follow, name='toggle-follow'),
    path('users/<str:username>/followers/', views.user_followers, name='user-followers'),
    path('users/<str:username>/following/', views.user_following, name='user-following'),
]
