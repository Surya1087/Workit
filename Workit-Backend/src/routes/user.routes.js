const express = require('express');
const { authenticate } = require('../middleware');
const { getUserById, getMyProfile, updateMyProfile } = require('../controllers/user.controller');

const router = express.Router();

router.get('/me/profile', authenticate, getMyProfile);
router.patch('/me/profile', authenticate, updateMyProfile);
router.get('/:id', getUserById);

module.exports = router;
