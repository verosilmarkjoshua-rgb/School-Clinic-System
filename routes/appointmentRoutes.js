
const express = require('express');
const router = express.Router();

const appointmentController = require('../controllers/appointmentController');
const { requireClinicStaff, requireRole } = require('../middleware/authMiddleware');

// PUBLIC STUDENT APPOINTMENT BOOKING
router.post(
    '/student-booking',
    appointmentController.bookStudentAppointment
);

// PUBLIC STUDENT APPOINTMENT STATUS CHECKER
router.post(
    '/student-status',
    appointmentController.checkStudentAppointmentStatus
);

// VIEW ALL APPOINTMENTS - NURSE AND PHYSICIAN
router.get(
    '/',
    requireClinicStaff,
    appointmentController.getAllAppointments
);

// CREATE APPOINTMENT - NURSE ONLY
router.post(
    '/',
    requireRole('nurse'),
    appointmentController.createAppointment
);

// UPDATE APPOINTMENT - NURSE ONLY
router.put(
    '/:id',
    requireRole('nurse'),
    appointmentController.updateAppointment
);

// DELETE APPOINTMENT - NURSE ONLY
router.delete(
    '/:id',
    requireRole('nurse'),
    appointmentController.deleteAppointment
);

module.exports = router;
