
const express = require('express');
const router = express.Router();

const consultationController = require('../controllers/consultationController');
const { requireRole } = require('../middleware/authMiddleware');


// CREATE CONSULTATION NOTE
// DOCTOR ONLY
router.post(
    '/',
    requireRole('doctor'),
    consultationController.createNote
);


// VIEW ALL CONSULTATION NOTES
// NURSE, DOCTOR, AND PHARMACIST
router.get(
    '/',
    requireRole('nurse', 'doctor', 'pharmacist'),
    consultationController.getAllNotes
);


module.exports = router;
