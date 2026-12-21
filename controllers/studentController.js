
const dbPromise = require('../config/db');
const bcrypt = require('bcrypt');

// GET ALL STUDENTS
exports.getAllStudents = async (req, res) => {
    try {
        const db = await dbPromise;

        const students = await db.all(`
            SELECT id, student_id, first_name, last_name,
                   email, course, year_level, created_at
            FROM students
        `);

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

// STUDENT REGISTRATION
exports.createStudent = async (req, res) => {
    try {
        const {
            student_id,
            first_name,
            last_name,
            email,
            course,
            year_level,
            password
        } = req.body;

        if (
            !student_id?.trim() ||
            !first_name?.trim() ||
            !last_name?.trim() ||
            !email?.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Student ID, name, email, and password are required.'
            });
        }

        const studentId = student_id.trim();
        const studentEmail = email.trim().toLowerCase();

        const studentIdPattern = /^[0-9]{2}-[A-Za-z]{2}-[0-9]{4}$/;

        if (!studentIdPattern.test(studentId)) {
            return res.status(400).json({
                message: 'Invalid Student ID format. Example: 23-LN-5177.'
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(studentEmail)) {
            return res.status(400).json({
                message: 'Please enter a valid email address.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters long.'
            });
        }

        const db = await dbPromise;

        const existingStudent = await db.get(
            `SELECT id FROM students
             WHERE student_id = ? OR email = ?`,
            [studentId, studentEmail]
        );

        if (existingStudent) {
            return res.status(409).json({
                message: 'Student ID or email is already registered.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await db.run(
            `INSERT INTO students
            (student_id, first_name, last_name, email,
             course, year_level, password)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                studentId,
                first_name.trim(),
                last_name.trim(),
                studentEmail,
                course?.trim() || null,
                year_level ? Number(year_level) : null,
                hashedPassword
            ]
        );

        res.status(201).json({
            message: 'Student account created successfully!',
            id: result.lastID
        });

    } catch (error) {
        console.error(error.message);

        if (error.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({
                message: 'Student ID or email is already registered.'
            });
        }

        res.status(500).json({
            message: 'Failed to register student.'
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
            [
                student_id,
                first_name,
                last_name,
                email,
                course,
                year_level,
                id
            ]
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
