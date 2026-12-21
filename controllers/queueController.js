
const dbPromise = require('../config/db');

// GET ACTIVE PATIENTS IN THE QUEUE
// COMPLETED PATIENTS ARE HIDDEN, NOT DELETED
exports.getAllQueue = async (req, res) => {
    try {
        const db = await dbPromise;

        const queue = await db.all(`
            SELECT
                patient_queue.*,
                students.first_name,
                students.last_name,
                students.student_id AS school_student_id
            FROM patient_queue
            JOIN students
                ON patient_queue.student_id = students.id
            WHERE LOWER(patient_queue.status) != 'completed'
            ORDER BY patient_queue.queue_number ASC
        `);

        res.status(200).json({
            message: 'Active patient queue retrieved successfully!',
            queue
        });

    } catch (error) {
        console.error('Error retrieving queue:', error.message);

        res.status(500).json({
            message: 'Failed to retrieve patient queue.'
        });
    }
};


// GET QUEUE INFORMATION FOR THE LOGGED-IN STUDENT
// INCLUDES COMPLETED ENTRIES FOR STUDENT HISTORY
exports.getStudentQueue = async (req, res) => {
    try {
        const db = await dbPromise;

        const studentId = req.session.student.id;

        const queue = await db.all(`
            SELECT
                patient_queue.id,
                patient_queue.queue_number,
                patient_queue.queue_type,
                patient_queue.status,
                patient_queue.created_at,
                patient_queue.appointment_id
            FROM patient_queue
            WHERE patient_queue.student_id = ?
            ORDER BY patient_queue.queue_number ASC
        `, [studentId]);

        const queueWithPosition = await Promise.all(
            queue.map(async (entry) => {
                let position = null;

                if (entry.status === 'waiting') {
                    const result = await db.get(`
                        SELECT COUNT(*) AS patientsAhead
                        FROM patient_queue
                        WHERE status = 'waiting'
                          AND queue_number < ?
                    `, [entry.queue_number]);

                    position = result.patientsAhead + 1;
                }

                return {
                    ...entry,
                    position
                };
            })
        );

        return res.status(200).json({
            message: 'Your queue information was retrieved successfully!',
            queue: queueWithPosition
        });

    } catch (error) {
        console.error('Student queue retrieval error:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve your queue information.'
        });
    }
};


// ADD PATIENT TO WALK-IN QUEUE
exports.addWalkIn = async (req, res) => {
    try {
        const { student_id } = req.body;

        if (!student_id || !String(student_id).trim()) {
            return res.status(400).json({
                message: 'Student ID is required.'
            });
        }

        const db = await dbPromise;

        const student = await db.get(
            `SELECT id FROM students WHERE student_id = ?`,
            [String(student_id).trim()]
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student not found. Please check the Student ID.'
            });
        }

        const nextQueue = await db.get(`
            SELECT COALESCE(MAX(queue_number), 0) + 1 AS nextNumber
            FROM patient_queue
        `);

        const queueNumber = nextQueue.nextNumber;

        const result = await db.run(`
            INSERT INTO patient_queue
                (student_id, queue_number, queue_type, status)
            VALUES (?, ?, 'walk-in', 'waiting')
        `, [
            student.id,
            queueNumber
        ]);

        const io = req.app.get('io');

        if (io) {
            io.emit('queueUpdated', {
                action: 'walk-in-added',
                queue_id: result.lastID,
                queue_number: queueNumber
            });
        }

        return res.status(201).json({
            message: 'Walk-in patient added successfully!',
            queue_number: queueNumber
        });

    } catch (error) {
        console.error('Error adding walk-in:', error.message);

        return res.status(500).json({
            message: 'Failed to add walk-in patient.'
        });
    }
};


// GET CURRENT PATIENT IN QUEUE
exports.getCurrentStatus = async (req, res) => {
    try {
        const db = await dbPromise;

        const currentPatient = await db.get(`
            SELECT
                patient_queue.id,
                patient_queue.queue_number,
                patient_queue.queue_type,
                patient_queue.status,
                students.first_name,
                students.last_name
            FROM patient_queue
            JOIN students
                ON patient_queue.student_id = students.id
            WHERE patient_queue.status = 'waiting'
            ORDER BY patient_queue.queue_number ASC
            LIMIT 1
        `);

        return res.status(200).json({
            message: 'Current patient queue status retrieved successfully!',
            currentPatient: currentPatient || null
        });

    } catch (error) {
        console.error('Error retrieving current status:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve current queue status.'
        });
    }
};


// UPDATE PATIENT QUEUE STATUS
// WHEN COMPLETED, AUTOMATICALLY COMPLETE THE LINKED APPOINTMENT
exports.updateQueueStatus = async (req, res) => {
    const db = await dbPromise;

    let transactionStarted = false;

    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'waiting',
            'serving',
            'completed'
        ];

        const normalizedStatus = String(status || '').toLowerCase();

        if (!allowedStatuses.includes(normalizedStatus)) {
            return res.status(400).json({
                message: 'Invalid queue status.'
            });
        }

        const queueEntry = await db.get(
            `SELECT * FROM patient_queue WHERE id = ?`,
            [id]
        );

        if (!queueEntry) {
            return res.status(404).json({
                message: 'Queue patient not found.'
            });
        }

        await db.exec('BEGIN IMMEDIATE');
        transactionStarted = true;

        // UPDATE QUEUE STATUS
        await db.run(
            `UPDATE patient_queue
             SET status = ?
             WHERE id = ?`,
            [normalizedStatus, id]
        );

        // AUTOMATICALLY COMPLETE LINKED APPOINTMENT
        if (
            normalizedStatus === 'completed' &&
            queueEntry.appointment_id
        ) {
            await db.run(
                `UPDATE appointments
                 SET status = 'completed'
                 WHERE id = ?`,
                [queueEntry.appointment_id]
            );
        }

        await db.exec('COMMIT');
        transactionStarted = false;

        // NOTIFY ALL CONNECTED STAFF
        const io = req.app.get('io');

        if (io) {
            io.emit('queueUpdated', {
                action: 'status-updated',
                queue_id: Number(id),
                appointment_id: queueEntry.appointment_id || null,
                status: normalizedStatus
            });

            if (
                normalizedStatus === 'completed' &&
                queueEntry.appointment_id
            ) {
                io.emit('appointmentUpdated', {
                    action: 'completed',
                    appointment_id: queueEntry.appointment_id
                });
            }
        }

        return res.status(200).json({
            message: normalizedStatus === 'completed'
                ? 'Patient completed successfully! The patient has been removed from the active queue and the linked appointment has been completed.'
                : 'Patient queue status updated successfully!',
            status: normalizedStatus
        });

    } catch (error) {

        if (transactionStarted) {
            try {
                await db.exec('ROLLBACK');
            } catch (rollbackError) {
                console.error(
                    'Transaction rollback error:',
                    rollbackError.message
                );
            }
        }

        console.error('Error updating queue status:', error.message);

        return res.status(500).json({
            message: 'Failed to update patient queue status.'
        });
    }
};
