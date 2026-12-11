
const dbPromise = require('../config/db');

// GET ALL PATIENTS IN THE QUEUE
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
            ORDER BY patient_queue.queue_number ASC
        `);

        res.status(200).json({
            message: 'Patient queue retrieved successfully!',
            queue
        });

    } catch (error) {
        console.error('Error retrieving queue:', error.message);

        res.status(500).json({
            message: 'Failed to retrieve patient queue.'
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

        res.status(201).json({
            message: 'Walk-in patient added successfully!',
            queue_number: queueNumber
        });

    } catch (error) {
        console.error('Error adding walk-in:', error.message);

        res.status(500).json({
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

        res.status(200).json({
            message: 'Current patient queue status retrieved successfully!',
            currentPatient: currentPatient || null
        });

    } catch (error) {
        console.error('Error retrieving current status:', error.message);

        res.status(500).json({
            message: 'Failed to retrieve current queue status.'
        });
    }
};


// UPDATE PATIENT QUEUE STATUS
exports.updateQueueStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'waiting',
            'serving',
            'completed'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid queue status.'
            });
        }

        const db = await dbPromise;

        const result = await db.run(
            `UPDATE patient_queue
             SET status = ?
             WHERE id = ?`,
            [status, id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: 'Queue patient not found.'
            });
        }

        const io = req.app.get('io');

        if (io) {
            io.emit('queueUpdated', {
                action: 'status-updated',
                queue_id: Number(id),
                status
            });
        }

        res.status(200).json({
            message: 'Patient queue status updated successfully!'
        });

    } catch (error) {
        console.error('Error updating queue status:', error.message);

        res.status(500).json({
            message: 'Failed to update patient queue status.'
        });
    }
};
