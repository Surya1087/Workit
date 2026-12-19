const express = require('express');
const { getUserById } = require('../controllers/user.controller');

const { authenticate } = require('../middleware');
const router = express.Router();

router.get('/:id', authenticate, getUserById);

module.exports = router;
