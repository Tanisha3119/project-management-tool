const express = require('express');
const { body } = require('express-validator');
const {
  getProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  joinProject,
  getActivity,
  removeMember,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { requireProjectMember, requireProjectAdmin } = require('../middleware/projectAccess');

const router = express.Router();

const projectValidation = [
  body('name').trim().notEmpty().withMessage('Project name is required').isLength({ max: 100 }),
  body('description').optional().isLength({ max: 500 }),
];

// All routes require authentication
router.use(protect);

router.get('/', getProjects);
router.post('/', projectValidation, createProject);
router.post('/join', joinProject);

// Routes that need project membership check
router.get('/:projectId', requireProjectMember, getProject);
router.put('/:projectId', requireProjectAdmin, projectValidation, updateProject);
router.delete('/:projectId', requireProjectAdmin, deleteProject);
router.get('/:projectId/activity', requireProjectMember, getActivity);
router.delete('/:projectId/members/:userId', requireProjectAdmin, removeMember);

module.exports = router;
