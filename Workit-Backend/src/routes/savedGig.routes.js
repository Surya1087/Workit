const express = require('express');
const { authenticate } = require('../middleware');
const { listSavedGigs, saveGig, unsaveGig } = require('../controllers/savedGig.controller');

const router = express.Router();
router.use(authenticate);
router.get('/', listSavedGigs);
router.post('/:gigId', saveGig);
router.delete('/:gigId', unsaveGig);

module.exports = router;
