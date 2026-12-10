
const dbPromise = require('../config/db');

async function updateAppointmentReference() {
    let db;

    try {
        db = await dbPromise;

        const columns = await db.all(
            `PRAGMA table_info(appointments)`
        );

        const columnExists = columns.some(
            column => column.name === 'appointment_reference'
        );

        if (!columnExists) {
            await db.exec(`
                ALTER TABLE appointments
                ADD COLUMN appointment_reference TEXT;
            `);
        }

        await db.exec(`
            CREATE UNIQUE INDEX IF NOT EXISTS
            idx_appointments_reference
            ON appointments(appointment_reference)
            WHERE appointment_reference IS NOT NULL;
        `);

        console.log('Appointment reference column updated successfully!');

    } catch (error) {
        console.error('Appointment reference update failed:', error.message);
    } finally {
        if (db) {
            await db.close();
        }
    }
}

updateAppointmentReference();
