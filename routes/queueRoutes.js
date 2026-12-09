
const express = require('express');
const router = express.Router();

const queueController = require('../controllers/queueController');

// GET ALL PATIENTS
router.get('/', queueController.getAllQueue);

// GET CURRENT QUEUE STATUS
router.get('/current', queueController.getCurrentStatus);

// ADD WALK-IN PATIENT
router.post('/walk-in', queueController.addWalkIn);

// UPDATE PATIENT QUEUE STATUS
router.put('/:id/status', queueController.updateQueueStatus);

module.exports = router;
