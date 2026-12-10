
const express = require('express');
const router = express.Router();

const appointmentController = require('../controllers/appointmentController');
const { requireClinicStaff } = require('../middleware/authMiddleware');

// PUBLIC STUDENT APPOINTMENT BOOKING
router.post(
    '/student-booking',
    appointmentController.bookStudentAppointment
);

// GET ALL APPOINTMENTS
router.get(
    '/',
    requireClinicStaff,
    appointmentController.getAllAppointments
);

// CREATE A NEW APPOINTMENT
router.post(
    '/',
    requireClinicStaff,
    appointmentController.createAppointment
);

// UPDATE AN APPOINTMENT
router.put(
    '/:id',
    requireClinicStaff,
    appointmentController.updateAppointment
);

// DELETE AN APPOINTMENT
router.delete(
    '/:id',
    requireClinicStaff,
    appointmentController.deleteAppointment
);

module.exports = router;
