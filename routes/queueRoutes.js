
const express = require('express');
const router = express.Router();

const queueController = require('../controllers/queueController');
const { requireClinicStaff, requireRole } = require('../middleware/authMiddleware');

// GET ALL PATIENTS - NURSE AND PHYSICIAN
router.get(
    '/',
    requireClinicStaff,
    queueController.getAllQueue
);

// GET CURRENT QUEUE STATUS - NURSE AND PHYSICIAN
router.get(
    '/current',
    requireClinicStaff,
    queueController.getCurrentStatus
);

// ADD WALK-IN PATIENT - NURSE ONLY
router.post(
    '/walk-in',
    requireRole('nurse'),
    queueController.addWalkIn
);

// UPDATE QUEUE STATUS - NURSE AND PHYSICIAN
router.put(
    '/:id/status',
    requireRole('nurse', 'physician'),
    queueController.updateQueueStatus
);

module.exports = router;
