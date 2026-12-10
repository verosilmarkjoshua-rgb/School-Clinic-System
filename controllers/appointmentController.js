
const dbPromise = require('../config/db');

// GET ALL APPOINTMENTS
exports.getAllAppointments = async (req, res) => {
    try {
        const db = await dbPromise;

        const appointments = await db.all(`
            SELECT
                appointments.*,
                students.first_name,
                students.last_name
            FROM appointments
            JOIN students ON appointments.student_id = students.id
            ORDER BY appointments.appointment_date ASC
        `);

        res.status(200).json({
            message: 'Appointments retrieved successfully!',
            appointments
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Failed to retrieve appointments.'
        });
    }
};

// CREATE APPOINTMENT
exports.createAppointment = async (req, res) => {
    try {
        const { student_id, appointment_date, appointment_time, reason } = req.body;

        if (!student_id || !appointment_date || !appointment_time || !reason) {
            return res.status(400).json({
                message: 'All appointment fields are required.'
            });
        }

        const db = await dbPromise;

        const result = await db.run(
            `INSERT INTO appointments
            (student_id, appointment_date, appointment_time, reason)
            VALUES (?, ?, ?, ?)`,
            [student_id, appointment_date, appointment_time, reason]
        );

        res.status(201).json({
            message: 'Appointment created successfully!',
            id: result.lastID
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Failed to create appointment.'
        });
    }
};

// UPDATE APPOINTMENT

exports.updateAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const { appointment_date, appointment_time, reason, status } = req.body;

        const db = await dbPromise;

        const existingAppointment = await db.get(
            'SELECT * FROM appointments WHERE id = ?',
            [id]
        );

        if (!existingAppointment) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        const result = await db.run(
            `UPDATE appointments
            SET appointment_date = ?,
                appointment_time = ?,
                reason = ?,
                status = ?
            WHERE id = ?`,
            [
                appointment_date ?? existingAppointment.appointment_date,
                appointment_time ?? existingAppointment.appointment_time,
                reason ?? existingAppointment.reason,
                status ?? existingAppointment.status,
                id
            ]
        );

        res.status(200).json({
            message: 'Appointment updated successfully!'
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Failed to update appointment.'
        });
    }
};


// DELETE APPOINTMENT
exports.deleteAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const db = await dbPromise;

        const result = await db.run(
            'DELETE FROM appointments WHERE id = ?',
            [id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        res.status(200).json({
            message: 'Appointment deleted successfully!'
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Failed to delete appointment.'
        });
    }
};
