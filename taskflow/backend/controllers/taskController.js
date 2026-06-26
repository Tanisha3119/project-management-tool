const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const { createNotification } = require('../services/notificationService');
const { getIO } = require('../socket');

/**
 * POST /api/tasks
 * Create a new task
 */
const createTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, project, status, assignees, dueDate, priority, labels } = req.body;

    // Get the max order in this column
    const maxOrderTask = await Task.findOne({ project, status }).sort({ order: -1 });
    const order = maxOrderTask ? maxOrderTask.order + 1 : 0;

    const task = await Task.create({
      title,
      description,
      project,
      status: status || 'todo',
      assignees: assignees || [],
      dueDate: dueDate || null,
      priority: priority || 'medium',
      labels: labels || [],
      createdBy: req.user._id,
      order,
    });

    await task.populate('assignees', 'name email avatarColor avatar');
    await task.populate('createdBy', 'name email avatarColor avatar');

    // Log activity
    await Activity.create({
      project,
      task: task._id,
      user: req.user._id,
      action: 'created_task',
      description: `${req.user.name} created task "${task.title}"`,
    });

    // Notify assigned users
    if (assignees && assignees.length > 0) {
      for (const assigneeId of assignees) {
        if (assigneeId.toString() !== req.user._id.toString()) {
          await createNotification({
            recipient: assigneeId,
            sender: req.user._id,
            type: 'task_assigned',
            title: 'Task Assigned',
            message: `${req.user.name} assigned you to "${task.title}"`,
            link: `/projects/${project}/tasks/${task._id}`,
            project,
            task: task._id,
          });
        }
      }
    }

    // Broadcast to project room
    const io = getIO();
    io.to(`project:${project}`).emit('task:created', { task });

    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tasks/:taskId
 * Get a single task with comments
 */
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId)
      .populate('assignees', 'name email avatarColor avatar')
      .populate('createdBy', 'name email avatarColor avatar');

    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Verify user has access
    if (!req.project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/tasks/:taskId
 * Update a task
 */
const updateTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const oldStatus = task.status;
    const { title, description, status, assignees, dueDate, priority, labels, checklist } = req.body;

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (labels !== undefined) task.labels = labels;
    if (checklist !== undefined) task.checklist = checklist;

    // Handle status change (moved to different column)
    if (status !== undefined && status !== oldStatus) {
      task.status = status;

      await Activity.create({
        project: task.project,
        task: task._id,
        user: req.user._id,
        action: 'moved_task',
        description: `${req.user.name} moved "${task.title}" to "${status}"`,
        metadata: { from: oldStatus, to: status },
      });
    }

    // Handle assignee changes
    if (assignees !== undefined) {
      const newAssignees = assignees.map((a) => a.toString());
      const oldAssignees = task.assignees.map((a) => a.toString());

      // Notify newly added assignees
      for (const assigneeId of newAssignees) {
        if (!oldAssignees.includes(assigneeId) && assigneeId !== req.user._id.toString()) {
          await createNotification({
            recipient: assigneeId,
            sender: req.user._id,
            type: 'task_assigned',
            title: 'Task Assigned',
            message: `${req.user.name} assigned you to "${task.title}"`,
            link: `/projects/${task.project}/tasks/${task._id}`,
            project: task.project,
            task: task._id,
          });
        }
      }

      task.assignees = assignees;
    }

    await task.save();
    await task.populate('assignees', 'name email avatarColor avatar');
    await task.populate('createdBy', 'name email avatarColor avatar');

    // Log general update
    if (status === undefined || status === oldStatus) {
      await Activity.create({
        project: task.project,
        task: task._id,
        user: req.user._id,
        action: 'updated_task',
        description: `${req.user.name} updated "${task.title}"`,
      });
    }

    // Broadcast to project room
    const io = getIO();
    io.to(`project:${task.project}`).emit('task:updated', { task });

    res.json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/tasks/reorder
 * Reorder tasks (drag-and-drop)
 */
const reorderTasks = async (req, res, next) => {
  try {
    const { tasks, projectId } = req.body;
    // tasks = [{ _id, status, order }, ...]

    if (!tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ error: 'tasks array is required.' });
    }

    // Bulk update all tasks
    const bulkOps = tasks.map(({ _id, status, order }) => ({
      updateOne: {
        filter: { _id },
        update: { $set: { status, order } },
      },
    }));

    await Task.bulkWrite(bulkOps);

    // Broadcast the reorder to all project members
    const io = getIO();
    io.to(`project:${projectId}`).emit('task:reordered', { tasks });

    res.json({ message: 'Tasks reordered successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/tasks/:taskId
 * Delete (archive) a task
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    task.isArchived = true;
    await task.save();

    await Activity.create({
      project: task.project,
      task: task._id,
      user: req.user._id,
      action: 'deleted_task',
      description: `${req.user.name} deleted task "${task.title}"`,
    });

    const io = getIO();
    io.to(`project:${task.project}`).emit('task:deleted', { taskId: task._id });

    res.json({ message: 'Task deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createTask, getTask, updateTask, reorderTasks, deleteTask };
