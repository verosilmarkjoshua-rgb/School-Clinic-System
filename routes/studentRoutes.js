
const express = require('express');
const router = express.Router();

const studentController = require('../controllers/studentController');
const { requireClinicStaff } = require('../middleware/authMiddleware');

// PUBLIC STUDENT REGISTRATION
router.post('/', studentController.createStudent);

// STAFF-ONLY STUDENT MANAGEMENT
router.get('/', requireClinicStaff, studentController.getAllStudents);
router.put('/:id', requireClinicStaff, studentController.updateStudent);
router.delete('/:id', requireClinicStaff, studentController.deleteStudent);

module.exports = router;
