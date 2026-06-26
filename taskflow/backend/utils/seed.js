/**
 * Seed script — populates the database with sample data for development
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/taskflow';

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
      Comment.deleteMany({}),
      Activity.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    console.log('🗑  Cleared existing data');

    // Create users
    const users = await User.create([
      { name: 'Alice Johnson', email: 'alice@taskflow.io', password: 'password123', avatarColor: '#6366f1' },
      { name: 'Bob Chen',      email: 'bob@taskflow.io',   password: 'password123', avatarColor: '#10b981' },
      { name: 'Carol Smith',   email: 'carol@taskflow.io', password: 'password123', avatarColor: '#f59e0b' },
      { name: 'Dev User',      email: 'dev@taskflow.io',   password: 'password123', avatarColor: '#3b82f6' },
    ]);
    console.log(`👤 Created ${users.length} users`);

    const [alice, bob, carol, dev] = users;

    // Create projects
    const project1 = new Project({
      name: 'TaskFlow Website Redesign',
      description: 'Redesign the marketing website with a modern, clean aesthetic.',
      color: '#6366f1',
      owner: alice._id,
      members: [
        { user: alice._id, role: 'owner' },
        { user: bob._id,   role: 'admin' },
        { user: carol._id, role: 'member' },
        { user: dev._id,   role: 'member' },
      ],
    });
    project1.generateInviteCode();
    await project1.save();

    const project2 = new Project({
      name: 'Mobile App MVP',
      description: 'Build the initial iOS and Android app for TaskFlow.',
      color: '#10b981',
      owner: bob._id,
      members: [
        { user: bob._id,   role: 'owner' },
        { user: alice._id, role: 'admin' },
        { user: dev._id,   role: 'member' },
      ],
    });
    project2.generateInviteCode();
    await project2.save();

    console.log(`📁 Created 2 projects`);

    // Create tasks for project 1
    const tasks1 = await Task.create([
      {
        title: 'Audit current website performance',
        description: 'Run Lighthouse and identify key bottlenecks.',
        project: project1._id, status: 'done', order: 0, priority: 'high',
        createdBy: alice._id, assignees: [alice._id],
      },
      {
        title: 'Design new landing page wireframes',
        description: 'Create low-fidelity wireframes for all key pages.',
        project: project1._id, status: 'done', order: 1, priority: 'high',
        createdBy: alice._id, assignees: [bob._id],
      },
      {
        title: 'Implement new hero section',
        description: 'Build the animated hero with Tailwind CSS.',
        project: project1._id, status: 'in-progress', order: 0, priority: 'high',
        createdBy: bob._id, assignees: [bob._id, carol._id],
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Write new marketing copy',
        description: 'Craft compelling copy for the homepage and features page.',
        project: project1._id, status: 'in-progress', order: 1, priority: 'medium',
        createdBy: alice._id, assignees: [carol._id],
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'SEO meta tags update',
        description: 'Update all meta descriptions, OG tags, and structured data.',
        project: project1._id, status: 'todo', order: 0, priority: 'medium',
        createdBy: alice._id, assignees: [],
      },
      {
        title: 'Cross-browser QA testing',
        description: 'Test on Chrome, Firefox, Safari, and Edge.',
        project: project1._id, status: 'todo', order: 1, priority: 'low',
        createdBy: carol._id, assignees: [dev._id],
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Deploy to production',
        description: 'Deploy redesigned site to Vercel and update DNS.',
        project: project1._id, status: 'todo', order: 2, priority: 'urgent',
        createdBy: alice._id, assignees: [alice._id, bob._id],
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    ]);

    // Create tasks for project 2
    const tasks2 = await Task.create([
      {
        title: 'Set up React Native project',
        description: 'Initialise Expo project with TypeScript and ESLint.',
        project: project2._id, status: 'done', order: 0, priority: 'high',
        createdBy: bob._id, assignees: [dev._id],
      },
      {
        title: 'Implement auth screens',
        description: 'Login, register, and forgot-password flows.',
        project: project2._id, status: 'in-progress', order: 0, priority: 'high',
        createdBy: bob._id, assignees: [alice._id, dev._id],
        dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Build task board screen',
        description: 'Kanban-style board with drag-and-drop support.',
        project: project2._id, status: 'todo', order: 0, priority: 'high',
        createdBy: bob._id, assignees: [bob._id],
      },
      {
        title: 'Integrate push notifications',
        description: 'Use Expo Notifications to deliver real-time alerts.',
        project: project2._id, status: 'todo', order: 1, priority: 'medium',
        createdBy: alice._id, assignees: [],
        dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      },
    ]);

    console.log(`✅ Created ${tasks1.length + tasks2.length} tasks`);

    // Add sample comments
    await Comment.create([
      {
        task: tasks1[2]._id, project: project1._id, author: alice._id,
        content: 'Great progress on the hero section! The animation looks smooth.',
      },
      {
        task: tasks1[2]._id, project: project1._id, author: bob._id,
        content: 'Thanks! Still tweaking the mobile breakpoints. Should be done by tomorrow.',
      },
      {
        task: tasks1[3]._id, project: project1._id, author: carol._id,
        content: 'First draft of the copy is ready for review in the shared doc.',
      },
      {
        task: tasks2[1]._id, project: project2._id, author: dev._id,
        content: 'Auth screens are 80% done. Just need to wire up the forgot-password API.',
      },
    ]);
    console.log('💬 Created sample comments');

    // Add activity logs
    await Activity.create([
      {
        project: project1._id, user: alice._id, action: 'created_project',
        description: 'Alice Johnson created the project "TaskFlow Website Redesign"',
      },
      {
        project: project1._id, task: tasks1[0]._id, user: alice._id,
        action: 'moved_task',
        description: 'Alice Johnson moved "Audit current website performance" to "Done"',
        metadata: { from: 'in-progress', to: 'done' },
      },
      {
        project: project1._id, task: tasks1[2]._id, user: bob._id,
        action: 'commented',
        description: 'Bob Chen commented on "Implement new hero section"',
      },
    ]);
    console.log('📋 Created activity logs');

    console.log('\n🎉 Seed complete! Login credentials:');
    console.log('  alice@taskflow.io  / password123');
    console.log('  bob@taskflow.io    / password123');
    console.log('  carol@taskflow.io  / password123');
    console.log('  dev@taskflow.io    / password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
};

seed();
