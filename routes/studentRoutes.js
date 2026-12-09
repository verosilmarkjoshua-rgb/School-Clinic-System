const express = require('express');
const router = express.Router();

const studentController = require('../controllers/studentController');

// Get all students
router.get('/', studentController.getAllStudents);

// Create a new student
router.post('/', studentController.createStudent);

// Update student information
router.put('/:id', studentController.updateStudent);

// Delete a student
router.delete('/:id', studentController.deleteStudent);

module.exports = router;