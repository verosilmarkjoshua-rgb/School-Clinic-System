const express = require('express');
const router = express.Router();

const staffController = require('../controllers/staffController');

// STAFF LOGIN
router.post('/login', staffController.loginStaff);

// STAFF LOGOUT
router.post('/logout', staffController.logoutStaff);

module.exports = router;