
const express = require('express');
const router = express.Router();

const medicineController = require('../controllers/medicineController');
const { requireRole } = require('../middleware/authMiddleware');


// RECORD MEDICINE DISPENSING
// PHARMACIST ONLY
router.post(
    '/',
    requireRole('pharmacist'),
    medicineController.dispenseMedicine
);


// VIEW DISPENSING HISTORY
// NURSE, DOCTOR, AND PHARMACIST
router.get(
    '/',
    requireRole('nurse', 'doctor', 'pharmacist'),
    medicineController.getAllDispensing
);


module.exports = router;
