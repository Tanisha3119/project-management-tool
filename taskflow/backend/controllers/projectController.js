const { validationResult } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const User = require('../models/User');
const { createNotification } = require('../services/notificationService');
const { getIO } = require('../socket');

/**
 * GET /api/projects
 * Get all projects for the current user
 */
const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({
      'members.user': req.user._id,
      isArchived: false,
    })
      .populate('owner', 'name email avatarColor avatar')
      .populate('members.user', 'name email avatarColor avatar')
      .sort({ updatedAt: -1 });

    // Add task count for each project
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCount = await Task.countDocuments({ project: project._id, isArchived: false });
        return { ...project.toObject(), taskCount };
      })
    );

    res.json({ projects: projectsWithCounts });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/projects
 * Create a new project
 */
const createProject = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, color } = req.body;

    const project = new Project({
      name,
      description,
      color: color || '#6366f1',
      owner: req.user._id,
      members: [{ user: req.user._id, role: 'owner' }],
    });

    // Generate an invite code
    project.generateInviteCode();
    await project.save();

    await project.populate('owner', 'name email avatarColor avatar');
    await project.populate('members.user', 'name email avatarColor avatar');

    // Log activity
    await Activity.create({
      project: project._id,
      user: req.user._id,
      action: 'created_project',
      description: `${req.user.name} created the project "${project.name}"`,
    });

    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/projects/:projectId
 * Get a single project with tasks
 */
const getProject = async (req, res, next) => {
  try {
    const project = req.project;
    await project.populate('owner', 'name email avatarColor avatar');
    await project.populate('members.user', 'name email avatarColor avatar');

    // Fetch all non-archived tasks for this project
    const tasks = await Task.find({ project: project._id, isArchived: false })
      .populate('assignees', 'name email avatarColor avatar')
      .populate('createdBy', 'name email avatarColor avatar')
      .sort({ order: 1 });

    res.json({ project, tasks });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/projects/:projectId
 * Update a project
 */
const updateProject = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, color, columns } = req.body;
    const project = req.project;

    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (color !== undefined) project.color = color;
    if (columns !== undefined) project.columns = columns;

    await project.save();
    await project.populate('owner', 'name email avatarColor avatar');
    await project.populate('members.user', 'name email avatarColor avatar');

    // Log activity
    await Activity.create({
      project: project._id,
      user: req.user._id,
      action: 'updated_project',
      description: `${req.user.name} updated the project settings`,
    });

    // Broadcast to project room
    const io = getIO();
    io.to(`project:${project._id}`).emit('project:updated', { project });

    res.json({ project });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/projects/:projectId
 * Delete a project (owner only)
 */
const deleteProject = async (req, res, next) => {
  try {
    const project = req.project;

    // Only owner can delete
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the project owner can delete the project.' });
    }

    // Delete associated tasks and activities
    await Task.deleteMany({ project: project._id });
    await Activity.deleteMany({ project: project._id });
    await project.deleteOne();

    res.json({ message: 'Project deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/projects/join
 * Join a project via invite code
 */
const joinProject = async (req, res, next) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) {
      return res.status(400).json({ error: 'Invite code is required.' });
    }

    const project = await Project.findOne({ inviteCode: inviteCode.toUpperCase() });
    if (!project) {
      return res.status(404).json({ error: 'Invalid invite code.' });
    }

    // Check if already a member
    if (project.isMember(req.user._id)) {
      return res.status(409).json({ error: 'You are already a member of this project.' });
    }

    project.members.push({ user: req.user._id, role: 'member' });
    await project.save();

    await project.populate('owner', 'name email avatarColor avatar');
    await project.populate('members.user', 'name email avatarColor avatar');

    // Log activity
    await Activity.create({
      project: project._id,
      user: req.user._id,
      action: 'added_member',
      description: `${req.user.name} joined the project`,
    });

    // Notify project owner
    await createNotification({
      recipient: project.owner,
      sender: req.user._id,
      type: 'project_invite',
      title: 'New Member Joined',
      message: `${req.user.name} joined your project "${project.name}"`,
      link: `/projects/${project._id}`,
      project: project._id,
    });

    res.json({ project, message: `You joined "${project.name}" successfully.` });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/projects/:projectId/activity
 * Get project activity log
 */
const getActivity = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const activities = await Activity.find({ project: req.params.projectId })
      .populate('user', 'name email avatarColor avatar')
      .populate('task', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Activity.countDocuments({ project: req.params.projectId });

    res.json({
      activities,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/projects/:projectId/members/:userId
 * Remove a member from project
 */
const removeMember = async (req, res, next) => {
  try {
    const project = req.project;
    const { userId } = req.params;

    // Can't remove the owner
    if (project.owner.toString() === userId) {
      return res.status(400).json({ error: 'Cannot remove the project owner.' });
    }

    project.members = project.members.filter(
      (m) => m.user.toString() !== userId
    );
    await project.save();

    // Log activity
    const removedUser = await User.findById(userId);
    await Activity.create({
      project: project._id,
      user: req.user._id,
      action: 'removed_member',
      description: `${req.user.name} removed ${removedUser?.name || 'a member'} from the project`,
    });

    const io = getIO();
    io.to(`project:${project._id}`).emit('project:member_removed', { userId });

    res.json({ message: 'Member removed successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  joinProject,
  getActivity,
  removeMember,
};
