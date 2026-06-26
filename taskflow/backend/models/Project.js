const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    color: {
      type: String,
      default: '#6366f1', // Default indigo color
    },
    // The user who created the project
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // All members including the owner
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        role: {
          type: String,
          enum: ['owner', 'admin', 'member'],
          default: 'member',
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Kanban columns (ordered)
    columns: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        color: { type: String, default: '#64748b' },
        order: { type: Number, default: 0 },
      },
    ],
    // Invite code for joining the project
    inviteCode: {
      type: String,
      unique: true,
      sparse: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Auto-generate default columns for new projects
projectSchema.pre('save', function (next) {
  if (this.isNew && this.columns.length === 0) {
    this.columns = [
      { id: 'todo', name: 'To Do', color: '#64748b', order: 0 },
      { id: 'in-progress', name: 'In Progress', color: '#f59e0b', order: 1 },
      { id: 'done', name: 'Done', color: '#10b981', order: 2 },
    ];
  }
  next();
});

// Generate a random invite code
projectSchema.methods.generateInviteCode = function () {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  this.inviteCode = code;
  return code;
};

// Check if a user is a member
projectSchema.methods.isMember = function (userId) {
  return this.members.some((m) => m.user.toString() === userId.toString());
};

// Check if a user is an admin or owner
projectSchema.methods.isAdmin = function (userId) {
  return this.members.some(
    (m) =>
      m.user.toString() === userId.toString() &&
      ['owner', 'admin'].includes(m.role)
  );
};

module.exports = mongoose.model('Project', projectSchema);
