
const express = require('express');
const router = express.Router();

const statisticsController = require('../controllers/statisticsController');
const { requireClinicStaff } = require('../middleware/authMiddleware');

// GET MONTHLY CLINIC VISIT STATISTICS
router.get(
    '/monthly',
    requireClinicStaff,
    statisticsController.getMonthlyStatistics
);

module.exports = router;
