
const crypto = require('crypto');
const dbPromise = require('../config/db');

// GENERATE A UNIQUE APPOINTMENT REFERENCE
function generateAppointmentReference() {
    const randomPart = crypto.randomBytes(4)
        .toString('hex')
        .toUpperCase();

    return `APT-${new Date().getFullYear()}-${randomPart}`;
}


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


// CHECK IN AN APPROVED APPOINTMENT (LEGACY FUNCTION)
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
                message: 'This appointment is already in the queue.'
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
            message: 'Appointment added to queue successfully!',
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
            message: 'Failed to add appointment to queue.'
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


// UPDATE APPOINTMENT AND AUTOMATICALLY ADD APPROVED APPOINTMENTS TO QUEUE
exports.updateAppointment = async (req, res) => {
    const db = await dbPromise;

    try {
        const { id } = req.params;

        const {
            appointment_date,
            appointment_time,
            reason,
            status
        } = req.body;

        const existingAppointment = await db.get(
            'SELECT * FROM appointments WHERE id = ?',
            [id]
        );

        if (!existingAppointment) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        const newStatus = status ?? existingAppointment.status;

        const normalizedStatus = String(newStatus).toLowerCase();

        const allowedStatuses = [
            'pending',
            'approved',
            'completed',
            'rejected',
            'cancelled'
        ];

        if (!allowedStatuses.includes(normalizedStatus)) {
            return res.status(400).json({
                message: 'Invalid appointment status.'
            });
        }

        const queueEntry = await db.get(
            `SELECT id FROM patient_queue
             WHERE appointment_id = ?`,
            [id]
        );

        if (
            queueEntry &&
            normalizedStatus !==
                String(existingAppointment.status).toLowerCase()
        ) {
            return res.status(400).json({
                message: 'Appointment status cannot be changed after entering the queue.'
            });
        }

        // Use a transaction so appointment and queue changes stay together.
        await db.exec('BEGIN IMMEDIATE');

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
                newStatus,
                id
            ]
        );

        let newQueueEntry = null;

        // AUTOMATICALLY ADD APPROVED APPOINTMENT TO QUEUE
        if (normalizedStatus === 'approved' && !queueEntry) {

            const nextQueue = await db.get(`
                SELECT COALESCE(MAX(queue_number), 0) + 1 AS nextNumber
                FROM patient_queue
            `);

            const queueNumber = nextQueue.nextNumber;

            const result = await db.run(`
                INSERT INTO patient_queue
                (
                    student_id,
                    appointment_id,
                    queue_number,
                    queue_type,
                    status
                )
                VALUES (?, ?, ?, 'appointment', 'waiting')
            `, [
                existingAppointment.student_id,
                id,
                queueNumber
            ]);

            newQueueEntry = {
                id: result.lastID,
                appointment_id: Number(id),
                queue_number: queueNumber,
                queue_type: 'appointment',
                status: 'waiting'
            };
        }

        await db.exec('COMMIT');

        // Notify connected staff after successful database changes.
        if (newQueueEntry) {
            const io = req.app.get('io');

            if (io) {
                io.emit('queueUpdated', {
                    action: 'appointment-approved',
                    queue_id: newQueueEntry.id,
                    appointment_id: Number(id),
                    queue_number: newQueueEntry.queue_number
                });
            }
        }

        res.status(200).json({
            message: newQueueEntry
                ? 'Appointment approved and added to patient queue successfully!'
                : 'Appointment updated successfully!',
            queue: newQueueEntry
        });

    } catch (error) {
        try {
            await db.exec('ROLLBACK');
        } catch (rollbackError) {
            console.error('Transaction rollback error:', rollbackError.message);
        }

        console.error('Error updating appointment:', error.message);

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
            !String(student_id).trim() ||
            !String(email).trim() ||
            !String(reason).trim()
        ) {
            return res.status(400).json({
                message: 'All appointment fields are required.'
            });
        }

        const db = await dbPromise;

        const student = await db.get(
            `SELECT id FROM students
             WHERE student_id = ? AND email = ?`,
            [
                String(student_id).trim(),
                String(email).trim()
            ]
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student ID or email is incorrect.'
            });
        }

        let result;
        let appointmentReference;

        // RETRY IF A REFERENCE COLLISION OCCURS
        for (let attempt = 0; attempt < 5; attempt++) {
            appointmentReference = generateAppointmentReference();

            try {
                result = await db.run(
                    `INSERT INTO appointments
                    (
                        student_id,
                        appointment_date,
                        appointment_time,
                        reason,
                        appointment_reference
                    )
                    VALUES (?, ?, ?, ?, ?)`,
                    [
                        student.id,
                        appointment_date,
                        appointment_time,
                        String(reason).trim(),
                        appointmentReference
                    ]
                );

                break;

            } catch (error) {
                const isReferenceCollision =
                    error.code === 'SQLITE_CONSTRAINT' &&
                    error.message.includes('appointment_reference');

                if (isReferenceCollision && attempt < 4) {
                    continue;
                }

                throw error;
            }
        }

        if (!result) {
            throw new Error(
                'Could not generate a unique appointment reference.'
            );
        }

        return res.status(201).json({
            message: 'Appointment booked successfully!',
            appointment_id: result.lastID,
            appointment_reference: appointmentReference
        });

    } catch (error) {
        console.error(
            'Student appointment booking error:',
            error.message
        );

        return res.status(500).json({
            message: 'Failed to book appointment.'
        });
    }
};


// PUBLIC STUDENT APPOINTMENT STATUS CHECKER
exports.checkStudentAppointmentStatus = async (req, res) => {
    try {
        const {
            student_id,
            email,
            appointment_reference
        } = req.body;

        if (
            !student_id ||
            !email ||
            !appointment_reference ||
            !String(student_id).trim() ||
            !String(email).trim() ||
            !String(appointment_reference).trim()
        ) {
            return res.status(400).json({
                message: 'Student ID, email, and appointment reference are required.'
            });
        }

        const db = await dbPromise;

        const appointment = await db.get(`
            SELECT
                appointments.appointment_reference,
                appointments.appointment_date,
                appointments.appointment_time,
                appointments.reason,
                appointments.status,
                students.student_id AS school_student_id,
                students.first_name,
                students.last_name
            FROM appointments
            JOIN students
                ON appointments.student_id = students.id
            WHERE students.student_id = ?
              AND students.email = ?
              AND appointments.appointment_reference = ?
        `, [
            String(student_id).trim(),
            String(email).trim(),
            String(appointment_reference).trim().toUpperCase()
        ]);

        if (!appointment) {
            return res.status(404).json({
                message: 'No appointment found. Please check your details and reference number.'
            });
        }

        return res.status(200).json({
            message: 'Appointment found successfully!',
            appointment: {
                appointment_reference: appointment.appointment_reference,
                student_id: appointment.school_student_id,
                student_name:
                    `${appointment.first_name} ${appointment.last_name}`,
                appointment_date: appointment.appointment_date,
                appointment_time: appointment.appointment_time,
                reason: appointment.reason,
                status: appointment.status
            }
        });

    } catch (error) {
        console.error(
            'Student appointment status error:',
            error.message
        );

        return res.status(500).json({
            message: 'Failed to check appointment status.'
        });
    }
};
