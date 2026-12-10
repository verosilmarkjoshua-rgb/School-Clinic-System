
const dbPromise = require('../config/db');

// GET ALL STUDENTS
exports.getAllStudents = async (req, res) => {
    try {
        const db = await dbPromise;
        const students = await db.all('SELECT * FROM students');

        res.status(200).json({
            message: 'Students retrieved successfully!',
            students
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Failed to retrieve students.'
        });
    }
};

// CREATE STUDENT
exports.createStudent = async (req, res) => {
    try {
        const {
            student_id,
            first_name,
            last_name,
            email,
            course,
            year_level
        } = req.body;

        if (!student_id || !first_name || !last_name || !email) {
            return res.status(400).json({
                message: 'Student ID, first name, last name, and email are required.'
            });
        }

        const db = await dbPromise;

        const result = await db.run(
            `INSERT INTO students
            (student_id, first_name, last_name, email, course, year_level)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [student_id, first_name, last_name, email, course, year_level]
        );

        res.status(201).json({
            message: 'Student created successfully!',
            id: result.lastID
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Failed to create student.'
        });
    }
};

// UPDATE STUDENT
exports.updateStudent = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            student_id,
            first_name,
            last_name,
            email,
            course,
            year_level
        } = req.body;

        const db = await dbPromise;

        const result = await db.run(
            `UPDATE students
            SET student_id = ?, first_name = ?, last_name = ?,
                email = ?, course = ?, year_level = ?
            WHERE id = ?`,
            [student_id, first_name, last_name, email, course, year_level, id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: 'Student not found.'
            });
        }

        res.status(200).json({
            message: 'Student updated successfully!'
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Failed to update student.'
        });
    }
};

// DELETE STUDENT
exports.deleteStudent = async (req, res) => {
    try {
        const { id } = req.params;
        const db = await dbPromise;

        const result = await db.run(
            'DELETE FROM students WHERE id = ?',
            [id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: 'Student not found.'
            });
        }

        res.status(200).json({
            message: 'Student deleted successfully!'
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Failed to delete student.'
        });
    }
};
