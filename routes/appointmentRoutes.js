
const express = require('express');
const router = express.Router();

const appointmentController = require('../controllers/appointmentController');

const {
    requireRole,
    requireStudent
} = require('../middleware/authMiddleware');

// ==========================================
// STUDENT ROUTES
// ==========================================

router.post(
    '/student-booking',
    appointmentController.bookStudentAppointment
);

router.post(
    '/student-status',
    appointmentController.checkStudentAppointmentStatus
);

router.get(
    '/student-history',
    requireStudent,
    appointmentController.getStudentAppointmentHistory
);

// ==========================================
// STAFF: APPOINTMENT ROUTES
// ==========================================

// Get all active appointments
router.get(
    '/',
    requireRole('nurse', 'doctor', 'pharmacist'),
    appointmentController.getAllAppointments
);

// Get appointments for the monthly calendar
router.get(
    '/calendar',
    requireRole('nurse', 'doctor'),
    appointmentController.getCalendarAppointments
);

// Get available doctors
router.get(
    '/doctors',
    requireRole('nurse', 'doctor'),
    appointmentController.getDoctors
);

// Create appointment
router.post(
    '/',
    requireRole('nurse'),
    appointmentController.createAppointment
);

// Update appointment, assign doctor, or reschedule
router.put(
    '/:id',
    requireRole('nurse'),
    appointmentController.updateAppointment
);

// Delete appointment
router.delete(
    '/:id',
    requireRole('nurse'),
    appointmentController.deleteAppointment
);

// Check in approved appointment
router.post(
    '/:id/check-in',
    requireRole('nurse'),
    appointmentController.checkInAppointment
);

// ==========================================
// DOCTOR: WEEKLY AVAILABILITY ROUTES
// ==========================================

// Get own weekly availability
router.get(
    '/doctor/availability',
    requireRole('doctor'),
    appointmentController.getDoctorAvailability
);

// Add weekly availability
router.post(
    '/doctor/availability',
    requireRole('doctor'),
    appointmentController.createDoctorAvailability
);

// Delete own availability
router.delete(
    '/doctor/availability/:id',
    requireRole('doctor'),
    appointmentController.deleteDoctorAvailability
);

module.exports = router;
