
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const databasePath = process.env.DATABASE_PATH ||
    path.join(__dirname, '..', 'database', 'school_clinic.db');

const db = open({
    filename: databasePath,
    driver: sqlite3.Database
}).then(async (connection) => {
    try {
        await connection.exec('PRAGMA foreign_keys = ON');

        const appointmentColumns = await connection.all(
            'PRAGMA table_info(appointments)'
        );

        if (appointmentColumns.length === 0) {
            throw new Error(
                'Appointments table is missing. Initialize the database schema first.'
            );
        }

        const hasAppointmentReference = appointmentColumns.some(
            column => column.name === 'appointment_reference'
        );

        if (!hasAppointmentReference) {
            await connection.exec(`
                ALTER TABLE appointments
                ADD COLUMN appointment_reference TEXT;
            `);
        }

        await connection.exec(`
            CREATE UNIQUE INDEX IF NOT EXISTS
            idx_appointments_reference
            ON appointments(appointment_reference)
            WHERE appointment_reference IS NOT NULL;
        `);

        const queueColumns = await connection.all(
            'PRAGMA table_info(patient_queue)'
        );

        if (queueColumns.length === 0) {
            throw new Error(
                'Patient queue table is missing. Initialize the database schema first.'
            );
        }

        const hasQueueStudentId = queueColumns.some(
            column => column.name === 'student_id'
        );
        const hasQueueType = queueColumns.some(
            column => column.name === 'queue_type'
        );

        await connection.exec('BEGIN IMMEDIATE');

        try {
            if (!hasQueueStudentId) {
                await connection.exec(`
                    ALTER TABLE patient_queue
                    ADD COLUMN student_id INTEGER
                        REFERENCES students(id) ON DELETE CASCADE;
                `);
            }

            if (!hasQueueType) {
                await connection.exec(`
                    ALTER TABLE patient_queue
                    ADD COLUMN queue_type TEXT NOT NULL DEFAULT 'appointment'
                        CHECK (queue_type IN ('appointment', 'walk-in'));
                `);
            }

            await connection.exec(`
                UPDATE patient_queue
                SET student_id = (
                    SELECT appointments.student_id
                    FROM appointments
                    WHERE appointments.id = patient_queue.appointment_id
                )
                WHERE student_id IS NULL
                    AND appointment_id IS NOT NULL;

                UPDATE patient_queue
                SET queue_type = CASE
                    WHEN appointment_id IS NULL THEN 'walk-in'
                    ELSE 'appointment'
                END
                WHERE queue_type IS NULL;
            `);

            await connection.exec('COMMIT');
        } catch (error) {
            await connection.exec('ROLLBACK');
            throw error;
        }

        return connection;
    } catch (error) {
        await connection.close();
        throw error;
    }
});

module.exports = db;
