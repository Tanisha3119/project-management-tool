"""
SocialWave Demo Data Seeder
Run: python manage.py shell < seed_data.py
Creates 3 demo users with posts, follows, likes, and comments.
"""

import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'socialwave_project.settings')
django.setup()

from core.models import User, Post, Comment, Like, Follow
from rest_framework.authtoken.models import Token

print("Seeding demo data...")

# Clear existing data (dev only)
User.objects.filter(username__in=['alice', 'bob', 'charlie']).delete()

# Create users
alice = User.objects.create_user('alice', 'alice@example.com', 'password123')
alice.bio = 'Full-stack dev • Coffee addict • Open source contributor'
alice.save()

bob = User.objects.create_user('bob', 'bob@example.com', 'password123')
bob.bio = 'Designer & illustrator. Making the web beautiful.'
bob.save()

charlie = User.objects.create_user('charlie', 'charlie@example.com', 'password123')
charlie.bio = 'ML engineer. Turning data into insights.'
charlie.save()

# Create tokens
for user in [alice, bob, charlie]:
    Token.objects.get_or_create(user=user)
    print(f'Token for {user.username}: {user.auth_token.key}')

# Create posts
p1 = Post.objects.create(author=alice, content='Just shipped a new feature — dark mode toggle that actually remembers your preference! 🌙')
p2 = Post.objects.create(author=alice, content='Hot take: README files are the most underrated part of any open source project.')
p3 = Post.objects.create(author=bob, content='Working on a new brand identity project. Can not share yet but the palette is 🔥')
p4 = Post.objects.create(author=bob, content='Design tip: whitespace is not empty space. It is breathing room for your content.')
p5 = Post.objects.create(author=charlie, content='Just trained a new model that hit 94% accuracy on the validation set. Sleep deprived but happy 🤖')

# Follows: alice follows bob and charlie, bob follows alice
Follow.objects.create(follower=alice, followed=bob)
Follow.objects.create(follower=alice, followed=charlie)
Follow.objects.create(follower=bob, followed=alice)

# Update cached counts
alice.following_count = 2; alice.save()
bob.following_count = 1; bob.followers_count = 1; bob.save()
charlie.followers_count = 1; charlie.save()
alice.followers_count = 1; alice.save()

# Likes
Like.objects.create(user=bob, post=p1)
Like.objects.create(user=charlie, post=p1)
Like.objects.create(user=alice, post=p3)
Like.objects.create(user=charlie, post=p4)

Post.objects.filter(id=p1.id).update(likes_count=2)
Post.objects.filter(id=p3.id).update(likes_count=1)
Post.objects.filter(id=p4.id).update(likes_count=1)

# Comments
Comment.objects.create(author=bob, post=p1, content='Nice! What did you use to persist it — localStorage?')
Comment.objects.create(author=alice, post=p1, content='Yep, localStorage with a prefers-color-scheme fallback!')
Comment.objects.create(author=charlie, post=p3, content='Anxiously waiting for the reveal 👀')

print('\n✅ Demo data seeded successfully!')
print('\nDemo accounts (password: password123):')
print('  alice / password123')
print('  bob   / password123')
print('  charlie / password123')
