const express = require('express');
const router = express.Router();

const consultationController = require('../controllers/consultationController');
const { requireClinicStaff } = require('../middleware/authMiddleware');

// CREATE CONSULTATION NOTE
router.post(
    '/',
    requireClinicStaff,
    consultationController.createNote
);

// GET ALL CONSULTATION NOTES
router.get(
    '/',
    requireClinicStaff,
    consultationController.getAllNotes
);

module.exports = router;