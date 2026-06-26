const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const { createNotification } = require('../services/notificationService');
const { getIO } = require('../socket');

/**
 * GET /api/comments/task/:taskId
 * Get all comments for a task
 */
const getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ task: req.params.taskId })
      .populate('author', 'name email avatarColor avatar')
      .sort({ createdAt: 1 });

    res.json({ comments });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/comments
 * Add a comment to a task
 */
const createComment = async (req, res, next) => {
  try {
    const { taskId, content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content is required.' });
    }

    const task = await Task.findById(taskId).populate('assignees');
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const comment = await Comment.create({
      task: taskId,
      project: task.project,
      author: req.user._id,
      content: content.trim(),
    });

    await comment.populate('author', 'name email avatarColor avatar');

    // Log activity
    await Activity.create({
      project: task.project,
      task: taskId,
      user: req.user._id,
      action: 'commented',
      description: `${req.user.name} commented on "${task.title}"`,
    });

    // Notify task assignees (excluding commenter)
    const notifyUsers = new Set();
    task.assignees.forEach((a) => {
      if (a._id.toString() !== req.user._id.toString()) {
        notifyUsers.add(a._id.toString());
      }
    });
    if (task.createdBy?.toString() !== req.user._id.toString()) {
      notifyUsers.add(task.createdBy?.toString());
    }

    for (const userId of notifyUsers) {
      if (userId) {
        await createNotification({
          recipient: userId,
          sender: req.user._id,
          type: 'task_commented',
          title: 'New Comment',
          message: `${req.user.name} commented on "${task.title}"`,
          link: `/projects/${task.project}/tasks/${taskId}`,
          project: task.project,
          task: taskId,
        });
      }
    }

    // Broadcast to project room (real-time)
    const io = getIO();
    io.to(`project:${task.project}`).emit('comment:created', {
      comment,
      taskId,
    });

    res.status(201).json({ comment });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/comments/:commentId
 * Edit a comment
 */
const updateComment = async (req, res, next) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content is required.' });
    }

    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Only author can edit
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only edit your own comments.' });
    }

    comment.content = content.trim();
    comment.isEdited = true;
    comment.editedAt = new Date();
    await comment.save();

    await comment.populate('author', 'name email avatarColor avatar');

    const io = getIO();
    io.to(`project:${comment.project}`).emit('comment:updated', { comment });

    res.json({ comment });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/comments/:commentId
 * Delete a comment
 */
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Only author can delete their comment
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only delete your own comments.' });
    }

    const projectId = comment.project;
    const taskId = comment.task;
    await comment.deleteOne();

    const io = getIO();
    io.to(`project:${projectId}`).emit('comment:deleted', { commentId: req.params.commentId, taskId });

    res.json({ message: 'Comment deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getComments, createComment, updateComment, deleteComment };
