
const express = require('express');
const router = express.Router();

const statisticsController = require('../controllers/statisticsController');
const { requireRole } = require('../middleware/authMiddleware');

// VIEW MONTHLY STATISTICS - NURSE AND PHYSICIAN
router.get(
    '/monthly',
    requireRole('nurse', 'physician'),
    statisticsController.getMonthlyStatistics
);

module.exports = router;
