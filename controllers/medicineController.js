
const dbPromise = require('../config/db');

// RECORD DISPENSED MEDICINE
exports.dispenseMedicine = async (req, res) => {
    try {
        const {
            student_id,
            medicine_name,
            quantity,
            dosage,
            instructions
        } = req.body;

        const staff_id = req.session.staff.id;

        if (
            !student_id ||
            !String(student_id).trim() ||
            !medicine_name ||
            !String(medicine_name).trim() ||
            quantity === undefined ||
            quantity === null ||
            quantity === ''
        ) {
            return res.status(400).json({
                message: 'Student ID, medicine name, and quantity are required.'
            });
        }

        if (
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) <= 0
        ) {
            return res.status(400).json({
                message: 'Quantity must be a positive whole number.'
            });
        }

        const db = await dbPromise;

        // FIND STUDENT USING ACTUAL SCHOOL ID
        const student = await db.get(
            'SELECT id FROM students WHERE student_id = ?',
            [String(student_id).trim()]
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student not found. Please check the school Student ID.'
            });
        }

        // RECORD DISPENSING
        const result = await db.run(`
            INSERT INTO medicine_dispensing
            (
                student_id,
                staff_id,
                medicine_name,
                quantity,
                dosage,
                instructions
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            student.id,
            staff_id,
            String(medicine_name).trim(),
            Number(quantity),
            dosage ? String(dosage).trim() : null,
            instructions ? String(instructions).trim() : null
        ]);

        return res.status(201).json({
            message: 'Medicine dispensing recorded successfully!',
            record_id: result.lastID,
            dispensed_by: req.session.staff.role
        });

    } catch (error) {
        console.error('Medicine dispensing error:', error.message);

        return res.status(500).json({
            message: 'Failed to record medicine dispensing.'
        });
    }
};


// GET ALL DISPENSING RECORDS
exports.getAllDispensing = async (req, res) => {
    try {
        const db = await dbPromise;

        const records = await db.all(`
            SELECT
                medicine_dispensing.*,
                students.first_name AS student_first_name,
                students.last_name AS student_last_name,
                clinic_staff.first_name AS staff_first_name,
                clinic_staff.last_name AS staff_last_name,
                clinic_staff.role AS staff_role
            FROM medicine_dispensing
            JOIN students
                ON medicine_dispensing.student_id = students.id
            JOIN clinic_staff
                ON medicine_dispensing.staff_id = clinic_staff.id
            ORDER BY medicine_dispensing.dispensed_at DESC
        `);

        return res.status(200).json({
            message: 'Medicine dispensing records retrieved successfully!',
            records
        });

    } catch (error) {
        console.error('Medicine retrieval error:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve medicine dispensing records.'
        });
    }
};
