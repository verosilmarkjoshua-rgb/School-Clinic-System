
const express = require('express');
const router = express.Router();

const studentAuthController = require('../controllers/studentAuthController');
const { requireStudent } = require('../middleware/authMiddleware');

// STUDENT LOGIN
router.post('/login', studentAuthController.loginStudent);

// STUDENT SESSION
router.get('/session', requireStudent, studentAuthController.getStudentSession);

// STUDENT LOGOUT
router.post('/logout', requireStudent, studentAuthController.logoutStudent);

module.exports = router;
