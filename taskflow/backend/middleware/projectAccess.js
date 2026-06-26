const Project = require('../models/Project');

/**
 * Middleware: Check if user is a member of the project
 */
const requireProjectMember = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.body.project;
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    if (!project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    req.project = project;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware: Check if user is admin/owner of the project
 */
const requireProjectAdmin = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.body.project;
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    if (!project.isAdmin(req.user._id)) {
      return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    }

    req.project = project;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireProjectMember, requireProjectAdmin };
