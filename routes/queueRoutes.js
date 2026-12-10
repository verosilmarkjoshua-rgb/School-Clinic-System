
const express = require('express');
const router = express.Router();

const queueController = require('../controllers/queueController');
const { requireClinicStaff } = require('../middleware/authMiddleware');

// GET ALL PATIENTS
router.get(
    '/',
    requireClinicStaff,
    queueController.getAllQueue
);

// GET CURRENT QUEUE STATUS
router.get(
    '/current',
    requireClinicStaff,
    queueController.getCurrentStatus
);

// ADD WALK-IN PATIENT
router.post(
    '/walk-in',
    requireClinicStaff,
    queueController.addWalkIn
);

// UPDATE PATIENT QUEUE STATUS
router.put(
    '/:id/status',
    requireClinicStaff,
    queueController.updateQueueStatus
);

module.exports = router;
