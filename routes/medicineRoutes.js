
const express = require('express');
const router = express.Router();

const medicineController = require('../controllers/medicineController');
const { requireRole } = require('../middleware/authMiddleware');

// RECORD DISPENSED MEDICINE - NURSE ONLY
router.post(
    '/',
    requireRole('nurse'),
    medicineController.dispenseMedicine
);

// VIEW ALL DISPENSING RECORDS - NURSE AND PHYSICIAN
router.get(
    '/',
    requireRole('nurse', 'physician'),
    medicineController.getAllDispensing
);

module.exports = router;
