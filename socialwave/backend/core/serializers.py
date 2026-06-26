"""
SocialWave Serializers

Converts model instances <-> JSON for the REST API.
Each serializer has clear read/write field separation.
"""

from django.contrib.auth import authenticate
from rest_framework import serializers
from .models import User, Post, Comment, Like, Follow


# ─────────────────────────────────────────────
# USER SERIALIZERS
# ─────────────────────────────────────────────

class UserMiniSerializer(serializers.ModelSerializer):
    """Lightweight user representation for embedding in other objects."""
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'avatar_url']

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar and request:
            return request.build_absolute_uri(obj.avatar.url)
        return None


class UserSerializer(serializers.ModelSerializer):
    """Full user profile for profile page views."""
    avatar_url = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'bio',
            'avatar_url', 'followers_count', 'following_count',
            'date_joined', 'is_following'
        ]
        read_only_fields = ['id', 'date_joined', 'followers_count', 'following_count']

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar and request:
            return request.build_absolute_uri(obj.avatar.url)
        return None

    def get_is_following(self, obj):
        """Return whether the authenticated user follows this profile."""
        request = self.context.get('request')
        if request and request.user.is_authenticated and request.user != obj:
            return Follow.objects.filter(follower=request.user, followed=obj).exists()
        return False


class RegisterSerializer(serializers.ModelSerializer):
    """Handles new user registration with password write-only."""
    password = serializers.CharField(write_only=True, min_length=6)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm']

    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'Passwords do not match.'})
        return data

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def validate_email(self, value):
        if value and User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password']
        )
        return user


class LoginSerializer(serializers.Serializer):
    """Validates login credentials."""
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(username=data['username'], password=data['password'])
        if not user:
            raise serializers.ValidationError('Invalid username or password.')
        if not user.is_active:
            raise serializers.ValidationError('This account has been deactivated.')
        data['user'] = user
        return data


class UpdateProfileSerializer(serializers.ModelSerializer):
    """Handles partial profile updates — avatar, bio, email."""
    avatar = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = ['bio', 'email', 'avatar']

    def update(self, instance, validated_data):
        # Only update fields that were actually sent
        instance.bio = validated_data.get('bio', instance.bio)
        instance.email = validated_data.get('email', instance.email)
        if 'avatar' in validated_data:
            instance.avatar = validated_data['avatar']
        instance.save()
        return instance


# ─────────────────────────────────────────────
# POST SERIALIZERS
# ─────────────────────────────────────────────

class CommentSerializer(serializers.ModelSerializer):
    """Comment with embedded author info."""
    author = UserMiniSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'author', 'content', 'created_at']
        read_only_fields = ['id', 'author', 'created_at']

    def validate_content(self, value):
        if not value.strip():
            raise serializers.ValidationError('Comment cannot be empty.')
        return value.strip()


class PostSerializer(serializers.ModelSerializer):
    """Full post representation with author, likes, and comment count."""
    author = UserMiniSerializer(read_only=True)
    image_url = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id', 'author', 'content', 'image_url',
            'likes_count', 'is_liked', 'comments_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'author', 'likes_count', 'created_at', 'updated_at']

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Like.objects.filter(user=request.user, post=obj).exists()
        return False

    def get_comments_count(self, obj):
        return obj.comments.count()

    def validate_content(self, value):
        if not value.strip():
            raise serializers.ValidationError('Post content cannot be empty.')
        return value.strip()
