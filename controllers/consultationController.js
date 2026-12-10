
const dbPromise = require('../config/db');

// CREATE CONSULTATION NOTE
exports.createNote = async (req, res) => {
    try {
        const { student_id, appointment_id, notes } = req.body;
        const staff_id = req.session.staff.id;

        if (!student_id || !String(student_id).trim() || !notes) {
            return res.status(400).json({
                message: 'Student ID and consultation notes are required.'
            });
        }

        const db = await dbPromise;

        // Find student using the actual school Student ID
        const student = await db.get(
            'SELECT id FROM students WHERE student_id = ?',
            [String(student_id).trim()]
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student not found. Please check the school Student ID.'
            });
        }

        // Use the internal database ID for related records
        const internalStudentId = student.id;

        if (appointment_id) {
            const appointment = await db.get(
                `SELECT id FROM appointments
                 WHERE id = ? AND student_id = ?`,
                [appointment_id, internalStudentId]
            );

            if (!appointment) {
                return res.status(404).json({
                    message: 'Appointment not found for this student.'
                });
            }
        }

        const result = await db.run(`
            INSERT INTO consultation_notes
            (student_id, staff_id, appointment_id, notes)
            VALUES (?, ?, ?, ?)
        `, [
            internalStudentId,
            staff_id,
            appointment_id || null,
            notes
        ]);

        res.status(201).json({
            message: 'Consultation note saved successfully!',
            note_id: result.lastID
        });

    } catch (error) {
        console.error('Error saving consultation note:', error.message);

        res.status(500).json({
            message: 'Failed to save consultation note.'
        });
    }
};


// GET ALL CONSULTATION NOTES
exports.getAllNotes = async (req, res) => {
    try {
        const db = await dbPromise;

        const notes = await db.all(`
            SELECT
                consultation_notes.*,
                students.first_name AS student_first_name,
                students.last_name AS student_last_name,
                clinic_staff.first_name AS staff_first_name,
                clinic_staff.last_name AS staff_last_name
            FROM consultation_notes
            JOIN students
                ON consultation_notes.student_id = students.id
            JOIN clinic_staff
                ON consultation_notes.staff_id = clinic_staff.id
            ORDER BY consultation_notes.created_at DESC
        `);

        res.status(200).json({
            message: 'Consultation notes retrieved successfully!',
            notes
        });

    } catch (error) {
        console.error('Error retrieving consultation notes:', error.message);

        res.status(500).json({
            message: 'Failed to retrieve consultation notes.'
        });
    }
};
