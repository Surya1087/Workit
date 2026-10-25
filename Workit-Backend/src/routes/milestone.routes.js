const express = require('express');
const { authenticate } = require('../middleware');
const { getMilestones, createMilestone, updateMilestone } = require('../controllers/milestone.controller');

const router = express.Router();
router.get('/gigs/:gigId/milestones', authenticate, getMilestones);
router.post('/gigs/:gigId/milestones', authenticate, createMilestone);
router.patch('/milestones/:milestoneId', authenticate, updateMilestone);

module.exports = router;
