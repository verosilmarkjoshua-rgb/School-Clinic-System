const express = require('express');
const router = express.Router();

const staffController = require('../controllers/staffController');

// STAFF LOGIN
router.post('/login', staffController.loginStaff);

module.exports = router;