
const dbPromise = require('../config/db');

async function updateQueue() {
    try {
        const db = await dbPromise;

        await db.exec(`
            PRAGMA foreign_keys = OFF;

            CREATE TABLE patient_queue_new (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                appointment_id INTEGER,
                queue_number INTEGER NOT NULL,
                queue_type TEXT NOT NULL
                    CHECK (queue_type IN ('appointment', 'walk-in')),
                status TEXT DEFAULT 'waiting',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (student_id)
                    REFERENCES students(id) ON DELETE CASCADE,

                FOREIGN KEY (appointment_id)
                    REFERENCES appointments(id) ON DELETE CASCADE
            );

            INSERT INTO patient_queue_new
            (id, student_id, appointment_id, queue_number,
             queue_type, status, created_at)
            SELECT
                pq.id,
                a.student_id,
                pq.appointment_id,
                pq.queue_number,
                'appointment',
                pq.status,
                pq.created_at
            FROM patient_queue pq
            JOIN appointments a
                ON pq.appointment_id = a.id;

            DROP TABLE patient_queue;

            ALTER TABLE patient_queue_new
            RENAME TO patient_queue;

            PRAGMA foreign_keys = ON;
        `);

        console.log('Patient queue updated successfully!');
        await db.close();

    } catch (error) {
        console.error('Queue update failed:', error.message);
    }
}

updateQueue();
