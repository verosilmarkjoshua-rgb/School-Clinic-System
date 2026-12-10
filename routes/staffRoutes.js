
const express = require('express');
const router = express.Router();

const staffController = require('../controllers/staffController');
const { requireClinicStaff } = require('../middleware/authMiddleware');

// STAFF LOGIN
router.post('/login', staffController.loginStaff);

// GET LOGGED-IN STAFF SESSION
router.get(
    '/session',
    requireClinicStaff,
    staffController.getStaffSession
);

// STAFF LOGOUT
router.post('/logout', staffController.logoutStaff);

module.exports = router;
