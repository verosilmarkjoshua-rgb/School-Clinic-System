
const dbPromise = require('../config/db');
const bcrypt = require('bcrypt');

async function createStaffAccount(db, prefix, role, optional = false) {
    const firstName = process.env[`${prefix}_FIRST_NAME`];
    const lastName = process.env[`${prefix}_LAST_NAME`];
    const email = process.env[`${prefix}_EMAIL`];
    const password = process.env[`${prefix}_PASSWORD`];

    if (
        optional &&
        !firstName &&
        !lastName &&
        !email &&
        !password
    ) {
        console.warn(
            `${role} account configuration is missing; skipping automatic account creation.`
        );
        return;
    }

    if (!firstName || !lastName || !email || !password) {
        throw new Error(
            `Missing environment variables for ${role} account.`
        );
    }

    const existingStaff = await db.get(
        'SELECT id FROM clinic_staff WHERE email = ?',
        [email]
    );

    if (existingStaff) {
        console.log(`${role} account already exists.`);
        return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.run(`
        INSERT INTO clinic_staff
        (first_name, last_name, email, password, role)
        VALUES (?, ?, ?, ?, ?)
    `, [
        firstName,
        lastName,
        email,
        hashedPassword,
        role
    ]);

    console.log(`${role} account created successfully!`);
}

async function initializeDatabase() {
    const db = await dbPromise;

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

    await createStaffAccount(db, 'STAFF', 'nurse');
    await createStaffAccount(db, 'PHYSICIAN', 'physician', true);

    console.log('Database initialized successfully!');
}

module.exports = initializeDatabase;
