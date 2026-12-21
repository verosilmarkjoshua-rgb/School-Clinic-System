
const express = require('express');
const router = express.Router();

const queueController = require('../controllers/queueController');

const {
    requireRole,
    requireStudent
} = require('../middleware/authMiddleware');


// ==========================================
// STUDENT QUEUE ROUTES
// ==========================================

// STUDENT: VIEW OWN QUEUE INFORMATION
router.get(
    '/student',
    requireStudent,
    queueController.getStudentQueue
);


// ==========================================
// STAFF QUEUE ROUTES
// ==========================================

// VIEW ALL PATIENTS IN THE QUEUE
// NURSE, DOCTOR, PHARMACIST
router.get(
    '/',
    requireRole('nurse', 'doctor', 'pharmacist'),
    queueController.getAllQueue
);


// VIEW CURRENT QUEUE STATUS
// NURSE, DOCTOR, PHARMACIST
router.get(
    '/current',
    requireRole('nurse', 'doctor', 'pharmacist'),
    queueController.getCurrentStatus
);


// ADD WALK-IN PATIENT
// NURSE ONLY
router.post(
    '/walk-in',
    requireRole('nurse'),
    queueController.addWalkIn
);


// UPDATE PATIENT QUEUE STATUS
// NURSE ONLY
router.put(
    '/:id/status',
    requireRole('nurse'),
    queueController.updateQueueStatus
);


module.exports = router;
