const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Action type
    action: {
      type: String,
      enum: [
        'created_project',
        'updated_project',
        'added_member',
        'removed_member',
        'created_task',
        'updated_task',
        'moved_task',
        'deleted_task',
        'commented',
        'assigned_task',
        'completed_task',
        'archived_task',
      ],
      required: true,
    },
    // Human-readable description
    description: {
      type: String,
      required: true,
    },
    // Extra metadata (e.g., old/new status for moves)
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Index for fast project activity feed queries
activitySchema.index({ project: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
