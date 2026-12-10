
const dbPromise = require('../config/db');

async function initializeDatabase() {
    let db;

    try {
        db = await dbPromise;

        await db.exec(`
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id TEXT UNIQUE NOT NULL,
                first_name TEXT NOT NULL,
                last_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                course TEXT,
                year_level INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS clinic_staff (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                first_name TEXT NOT NULL,
                last_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'nurse',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS appointments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
                appointment_date DATE NOT NULL,
                appointment_time TIME NOT NULL,
                reason TEXT NOT NULL,
                status TEXT DEFAULT 'pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                appointment_reference TEXT
            );

            CREATE UNIQUE INDEX IF NOT EXISTS
            idx_appointments_reference
            ON appointments(appointment_reference)
            WHERE appointment_reference IS NOT NULL;

            CREATE TABLE IF NOT EXISTS patient_queue (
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

            CREATE TABLE IF NOT EXISTS consultation_notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                staff_id INTEGER NOT NULL,
                appointment_id INTEGER,
                notes TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (student_id)
                    REFERENCES students(id) ON DELETE CASCADE,

                FOREIGN KEY (staff_id)
                    REFERENCES clinic_staff(id) ON DELETE CASCADE,

                FOREIGN KEY (appointment_id)
                    REFERENCES appointments(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS medicine_dispensing (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                staff_id INTEGER NOT NULL,
                medicine_name TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                dosage TEXT,
                instructions TEXT,
                dispensed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (student_id)
                    REFERENCES students(id) ON DELETE CASCADE,

                FOREIGN KEY (staff_id)
                    REFERENCES clinic_staff(id) ON DELETE CASCADE
            );
        `);

        console.log('Database initialized successfully!');

    } catch (error) {
        console.error('Database initialization failed:', error.message);
        process.exitCode = 1;
    } finally {
        if (db) {
            await db.close();
        }
    }
}

initializeDatabase();
