const express = require('express');
const { body } = require('express-validator');
const { createTask, getTask, updateTask, reorderTasks, deleteTask } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { requireProjectMember } = require('../middleware/projectAccess');
const Task = require('../models/Task');

const router = express.Router();

router.use(protect);

const taskValidation = [
  body('title').trim().notEmpty().withMessage('Task title is required').isLength({ max: 200 }),
  body('description').optional().isLength({ max: 2000 }),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
];

// POST /api/tasks - create task (project comes in body)
router.post('/', taskValidation, async (req, res, next) => {
  req.params.projectId = req.body.project;
  requireProjectMember(req, res, () => createTask(req, res, next));
});

// PUT /api/tasks/reorder - bulk reorder (no project check needed per-task, but validated by project)
router.put('/reorder', reorderTasks);

// For task-specific routes, we need to find the project first
const attachProject = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    req.params.projectId = task.project.toString();
    next();
  } catch (err) {
    next(err);
  }
};

router.get('/:taskId', attachProject, requireProjectMember, getTask);
router.put('/:taskId', attachProject, requireProjectMember, taskValidation, updateTask);
router.delete('/:taskId', attachProject, requireProjectMember, deleteTask);

module.exports = router;
