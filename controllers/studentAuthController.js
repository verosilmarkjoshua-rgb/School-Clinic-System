
const dbPromise = require('../config/db');
const bcrypt = require('bcrypt');

// STUDENT LOGIN
exports.loginStudent = async (req, res) => {
    try {
        const { student_id, password } = req.body;

        if (!student_id?.trim() || !password) {
            return res.status(400).json({
                message: 'Student ID and password are required.'
            });
        }

        const db = await dbPromise;

        const student = await db.get(
            `SELECT id, student_id, first_name, last_name,
                    email, course, year_level, password
             FROM students
             WHERE student_id = ?`,
            [student_id.trim()]
        );

        if (!student || !student.password) {
            return res.status(401).json({
                message: 'Invalid Student ID or password.'
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            student.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid Student ID or password.'
            });
        }

        // PREVENT SESSION FIXATION
        req.session.regenerate((error) => {
            if (error) {
                console.error('Student session error:', error.message);

                return res.status(500).json({
                    message: 'Student login failed.'
                });
            }

            req.session.student = {
                id: student.id,
                student_id: student.student_id,
                first_name: student.first_name,
                last_name: student.last_name,
                email: student.email,
                course: student.course,
                year_level: student.year_level
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error('Session save error:', saveError.message);

                    return res.status(500).json({
                        message: 'Student login failed.'
                    });
                }

                res.status(200).json({
                    message: 'Student login successful!',
                    student: req.session.student
                });
            });
        });

    } catch (error) {
        console.error('Student login error:', error.message);

        res.status(500).json({
            message: 'Student login failed.'
        });
    }
};

// STUDENT LOGOUT
exports.logoutStudent = (req, res) => {
    if (!req.session || !req.session.student) {
        return res.status(401).json({
            message: 'No student session found.'
        });
    }

    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: 'Student logout failed.'
            });
        }

        res.clearCookie('connect.sid');

        res.status(200).json({
            message: 'Student logout successful!'
        });
    });
};

// GET LOGGED-IN STUDENT INFORMATION
exports.getStudentSession = (req, res) => {
    if (!req.session || !req.session.student) {
        return res.status(401).json({
            message: 'Please log in as a student first.'
        });
    }

    res.status(200).json({
        student: req.session.student
    });
};
