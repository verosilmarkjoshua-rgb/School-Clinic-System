
const express = require('express');
const router = express.Router();

const consultationController = require('../controllers/consultationController');
const { requireRole } = require('../middleware/authMiddleware');

// CREATE CONSULTATION NOTE - NURSE AND PHYSICIAN
router.post(
    '/',
    requireRole('nurse', 'physician'),
    consultationController.createNote
);

// VIEW ALL CONSULTATION NOTES - NURSE AND PHYSICIAN
router.get(
    '/',
    requireRole('nurse', 'physician'),
    consultationController.getAllNotes
);

module.exports = router;
