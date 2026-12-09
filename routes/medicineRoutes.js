const express = require('express');
const router = express.Router();

const medicineController = require('../controllers/medicineController');
const { requireClinicStaff } = require('../middleware/authMiddleware');

// RECORD DISPENSED MEDICINE
router.post(
    '/',
    requireClinicStaff,
    medicineController.dispenseMedicine
);

// GET ALL DISPENSING RECORDS
router.get(
    '/',
    requireClinicStaff,
    medicineController.getAllDispensing
);

module.exports = router;