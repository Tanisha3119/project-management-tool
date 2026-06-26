"""
SocialWave API Views

All REST endpoints are implemented here as class-based or function-based views.
Each view has clear permission checks and error handling.

Endpoints summary:
  POST   /api/auth/register/       - Create account
  POST   /api/auth/login/          - Get auth token
  POST   /api/auth/logout/         - Invalidate token
  GET    /api/auth/me/             - Get current user
  PUT    /api/auth/me/             - Update profile

  GET    /api/feed/                - Home feed (followed users first)
  GET    /api/posts/               - All posts
  POST   /api/posts/               - Create post
  GET    /api/posts/<id>/          - Get single post
  PUT    /api/posts/<id>/          - Edit post
  DELETE /api/posts/<id>/          - Delete post
  POST   /api/posts/<id>/like/     - Toggle like
  GET    /api/posts/<id>/comments/ - List comments
  POST   /api/posts/<id>/comments/ - Add comment
  DELETE /api/comments/<id>/       - Delete comment

  GET    /api/users/               - Search users
  GET    /api/users/<username>/    - Get profile
  GET    /api/users/<username>/posts/    - User's posts
  POST   /api/users/<username>/follow/  - Toggle follow
"""

from django.db.models import Q, Case, When, IntegerField
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework.pagination import PageNumberPagination

from .models import User, Post, Comment, Like, Follow
from .serializers import (
    UserSerializer, UserMiniSerializer, RegisterSerializer,
    LoginSerializer, UpdateProfileSerializer,
    PostSerializer, CommentSerializer
)


# ─────────────────────────────────────────────
# PAGINATION
# ─────────────────────────────────────────────

class PostPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50


# ─────────────────────────────────────────────
# AUTH ENDPOINTS
# ─────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    """
    Register a new user account.
    Returns the user object + auth token on success.
    """
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': UserSerializer(user, context={'request': request}).data
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    """
    Authenticate and return an auth token.
    Token persists until logout — store in localStorage on frontend.
    """
    serializer = LoginSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.validated_data['user']
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': UserSerializer(user, context={'request': request}).data
        })
    return Response(serializer.errors, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout(request):
    """Delete the auth token — effectively logs user out."""
    request.user.auth_token.delete()
    return Response({'detail': 'Logged out successfully.'})


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def me(request):
    """
    GET: Return current user's profile.
    PUT: Update bio, email, or avatar.
    """
    if request.method == 'GET':
        serializer = UserSerializer(request.user, context={'request': request})
        return Response(serializer.data)

    # PUT — partial update
    serializer = UpdateProfileSerializer(
        request.user, data=request.data, partial=True
    )
    if serializer.is_valid():
        user = serializer.save()
        return Response(UserSerializer(user, context={'request': request}).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────
# FEED ENDPOINT
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def feed(request):
    """
    Home feed: posts from followed users appear first,
    then posts from everyone else, all ordered by recency.
    """
    # Get IDs of users the current user follows
    followed_ids = Follow.objects.filter(
        follower=request.user
    ).values_list('followed_id', flat=True)

    # Annotate posts: 1 if from a followed user, 0 otherwise
    posts = Post.objects.select_related('author').annotate(
        priority=Case(
            When(author_id__in=followed_ids, then=1),
            default=0,
            output_field=IntegerField()
        )
    ).order_by('-priority', '-created_at')

    paginator = PostPagination()
    page = paginator.paginate_queryset(posts, request)
    serializer = PostSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


# ─────────────────────────────────────────────
# POST ENDPOINTS
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def posts_list_create(request):
    """
    GET:  Return all posts (paginated, latest first).
    POST: Create a new post with optional image.
    """
    if request.method == 'GET':
        posts = Post.objects.select_related('author').all()
        paginator = PostPagination()
        page = paginator.paginate_queryset(posts, request)
        serializer = PostSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    # POST
    serializer = PostSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        post = serializer.save(author=request.user)
        return Response(
            PostSerializer(post, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def post_detail(request, post_id):
    """
    GET:    Return a single post.
    PUT:    Edit post (author only).
    DELETE: Delete post (author only).
    """
    post = get_object_or_404(Post, id=post_id)

    if request.method == 'GET':
        serializer = PostSerializer(post, context={'request': request})
        return Response(serializer.data)

    # Ownership check for mutation
    if post.author != request.user:
        return Response(
            {'detail': 'You can only edit your own posts.'},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == 'PUT':
        serializer = PostSerializer(
            post, data=request.data, partial=True, context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # DELETE
    post.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_like(request, post_id):
    """
    Toggle like on a post. Returns new like state and count.
    Uses get_or_create + delete to ensure atomicity.
    """
    post = get_object_or_404(Post, id=post_id)

    like, created = Like.objects.get_or_create(user=request.user, post=post)

    if created:
        # Just liked — increment cached count
        Post.objects.filter(id=post_id).update(likes_count=post.likes_count + 1)
        return Response({'liked': True, 'likes_count': post.likes_count + 1})
    else:
        # Already liked — unlike
        like.delete()
        new_count = max(0, post.likes_count - 1)
        Post.objects.filter(id=post_id).update(likes_count=new_count)
        return Response({'liked': False, 'likes_count': new_count})


# ─────────────────────────────────────────────
# COMMENT ENDPOINTS
# ─────────────────────────────────────────────

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def comments_list_create(request, post_id):
    """
    GET:  Return all comments for a post.
    POST: Add a comment to a post.
    """
    post = get_object_or_404(Post, id=post_id)

    if request.method == 'GET':
        comments = post.comments.select_related('author').all()
        serializer = CommentSerializer(comments, many=True, context={'request': request})
        return Response(serializer.data)

    # POST
    serializer = CommentSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        comment = serializer.save(author=request.user, post=post)
        return Response(
            CommentSerializer(comment, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def comment_delete(request, comment_id):
    """Delete a comment. Only the author or post author can delete."""
    comment = get_object_or_404(Comment, id=comment_id)

    if comment.author != request.user and comment.post.author != request.user:
        return Response(
            {'detail': 'You cannot delete this comment.'},
            status=status.HTTP_403_FORBIDDEN
        )
    comment.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ─────────────────────────────────────────────
# USER / PROFILE ENDPOINTS
# ─────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([AllowAny])
def users_search(request):
    """
    Search users by username query param.
    GET /api/users/?q=john
    """
    q = request.GET.get('q', '').strip()
    if not q:
        return Response([])

    users = User.objects.filter(
        Q(username__icontains=q)
    ).exclude(id=request.user.id if request.user.is_authenticated else None)[:20]

    serializer = UserMiniSerializer(users, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def user_profile(request, username):
    """Return full profile for a given username."""
    user = get_object_or_404(User, username__iexact=username)
    serializer = UserSerializer(user, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def user_posts(request, username):
    """Return all posts by a user (paginated)."""
    user = get_object_or_404(User, username__iexact=username)
    posts = user.posts.select_related('author').all()
    paginator = PostPagination()
    page = paginator.paginate_queryset(posts, request)
    serializer = PostSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_follow(request, username):
    """
    Toggle follow/unfollow for a user.
    Can't follow yourself — returns 400.
    """
    target = get_object_or_404(User, username__iexact=username)

    if target == request.user:
        return Response(
            {'detail': 'You cannot follow yourself.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    follow, created = Follow.objects.get_or_create(
        follower=request.user, followed=target
    )

    if created:
        # Increment cached counts on both users
        User.objects.filter(id=request.user.id).update(
            following_count=request.user.following_count + 1
        )
        User.objects.filter(id=target.id).update(
            followers_count=target.followers_count + 1
        )
        return Response({'following': True, 'followers_count': target.followers_count + 1})
    else:
        # Unfollow
        follow.delete()
        new_followers = max(0, target.followers_count - 1)
        new_following = max(0, request.user.following_count - 1)
        User.objects.filter(id=request.user.id).update(following_count=new_following)
        User.objects.filter(id=target.id).update(followers_count=new_followers)
        return Response({'following': False, 'followers_count': new_followers})


@api_view(['GET'])
@permission_classes([AllowAny])
def user_followers(request, username):
    """Return list of followers for a user."""
    user = get_object_or_404(User, username__iexact=username)
    follower_ids = Follow.objects.filter(followed=user).values_list('follower_id', flat=True)
    followers = User.objects.filter(id__in=follower_ids)
    serializer = UserMiniSerializer(followers, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def user_following(request, username):
    """Return list of users that this user follows."""
    user = get_object_or_404(User, username__iexact=username)
    following_ids = Follow.objects.filter(follower=user).values_list('followed_id', flat=True)
    following = User.objects.filter(id__in=following_ids)
    serializer = UserMiniSerializer(following, many=True, context={'request': request})
    return Response(serializer.data)
