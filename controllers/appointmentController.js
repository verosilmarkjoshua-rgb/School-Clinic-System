
const dbPromise = require('../config/db');

// GET ALL APPOINTMENTS
exports.getAllAppointments = async (req, res) => {
    try {
        const db = await dbPromise;

        const appointments = await db.all(`
            SELECT
                appointments.*,
                students.student_id AS school_student_id,
                students.first_name,
                students.last_name
            FROM appointments
            JOIN students
                ON appointments.student_id = students.id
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


// CHECK IN AN APPROVED APPOINTMENT
exports.checkInAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const db = await dbPromise;

        const appointment = await db.get(`
            SELECT
                appointments.*,
                students.first_name,
                students.last_name,
                students.student_id AS school_student_id
            FROM appointments
            JOIN students
                ON appointments.student_id = students.id
            WHERE appointments.id = ?
        `, [id]);

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        if (
            String(appointment.status).toLowerCase() !== 'approved'
        ) {
            return res.status(400).json({
                message: 'Only approved appointments can be checked in.'
            });
        }

        const existingQueueEntry = await db.get(
            `SELECT id FROM patient_queue
             WHERE appointment_id = ?`,
            [id]
        );

        if (existingQueueEntry) {
            return res.status(409).json({
                message: 'This appointment has already been checked in.'
            });
        }

        const queueResult = await db.get(`
            SELECT COALESCE(MAX(queue_number), 0) + 1 AS nextNumber
            FROM patient_queue
        `);

        const nextQueueNumber = queueResult.nextNumber;

        const result = await db.run(
            `INSERT INTO patient_queue
            (
                student_id,
                appointment_id,
                queue_number,
                queue_type,
                status
            )
            VALUES (?, ?, ?, 'appointment', 'waiting')`,
            [
                appointment.student_id,
                id,
                nextQueueNumber
            ]
        );

        // NOTIFY CONNECTED STAFF THAT THE QUEUE HAS CHANGED
        const io = req.app.get('io');

        if (io) {
            io.emit('queueUpdated', {
                action: 'appointment-checked-in',
                queue_id: result.lastID,
                appointment_id: Number(id),
                queue_number: nextQueueNumber
            });
        }

        res.status(201).json({
            message: 'Appointment checked in successfully!',
            queue: {
                id: result.lastID,
                appointment_id: Number(id),
                student_id: appointment.school_student_id,
                student_name:
                    `${appointment.first_name} ${appointment.last_name}`,
                queue_number: nextQueueNumber,
                queue_type: 'appointment',
                status: 'waiting'
            }
        });

    } catch (error) {
        console.error('Appointment check-in error:', error.message);

        res.status(500).json({
            message: 'Failed to check in appointment.'
        });
    }
};


// CREATE APPOINTMENT (CLINIC STAFF)
exports.createAppointment = async (req, res) => {
    try {
        const {
            student_id,
            appointment_date,
            appointment_time,
            reason
        } = req.body;

        if (!student_id || !appointment_date ||
            !appointment_time || !reason) {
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

        const {
            appointment_date,
            appointment_time,
            reason,
            status
        } = req.body;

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

        // CHECK WHETHER THIS APPOINTMENT IS ALREADY CHECKED IN
        const queueEntry = await db.get(
            `SELECT id FROM patient_queue
             WHERE appointment_id = ?`,
            [id]
        );

        // PREVENT STATUS CHANGES AFTER CHECK-IN
        if (
            queueEntry &&
            status !== undefined &&
            String(status).toLowerCase() !==
                String(existingAppointment.status).toLowerCase()
        ) {
            return res.status(400).json({
                message: 'Appointment status cannot be changed after check-in.'
            });
        }

        await db.run(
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


// PUBLIC STUDENT APPOINTMENT BOOKING
exports.bookStudentAppointment = async (req, res) => {
    try {
        const {
            student_id,
            email,
            appointment_date,
            appointment_time,
            reason
        } = req.body;

        if (
            !student_id ||
            !email ||
            !appointment_date ||
            !appointment_time ||
            !reason ||
            !student_id.trim() ||
            !email.trim() ||
            !reason.trim()
        ) {
            return res.status(400).json({
                message: 'All appointment fields are required.'
            });
        }

        const db = await dbPromise;

        const student = await db.get(
            `SELECT id FROM students
             WHERE student_id = ? AND email = ?`,
            [student_id.trim(), email.trim()]
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student ID or email is incorrect.'
            });
        }

        const result = await db.run(
            `INSERT INTO appointments
             (student_id, appointment_date, appointment_time, reason)
             VALUES (?, ?, ?, ?)`,
            [
                student.id,
                appointment_date,
                appointment_time,
                reason.trim()
            ]
        );

        res.status(201).json({
            message: 'Appointment booked successfully!',
            appointment_id: result.lastID
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Failed to book appointment.'
        });
    }
};
