
const dbPromise = require('../config/db');
const bcrypt = require('bcrypt');

// ==========================================
// CREATE STAFF ACCOUNT
// ==========================================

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
    `, [firstName, lastName, email, hashedPassword, role]);

    console.log(`${role} account created successfully!`);
}

// ==========================================
// ADD COLUMN IF MISSING
// ==========================================

async function addColumnIfMissing(
    db,
    tableName,
    columnName,
    columnDefinition
) {
    const columns = await db.all(
        `PRAGMA table_info(${tableName})`
    );

    const columnExists = columns.some(
        column => column.name === columnName
    );

    if (!columnExists) {
        await db.exec(`
            ALTER TABLE ${tableName}
            ADD COLUMN ${columnName} ${columnDefinition}
        `);

        console.log(
            `${tableName}.${columnName} column added successfully.`
        );
    }
}

// ==========================================
// INITIALIZE DATABASE
// ==========================================

async function initializeDatabase() {
    const db = await dbPromise;

    await db.exec(`
        PRAGMA foreign_keys = ON;

        -- ======================================
        -- STUDENTS
        -- ======================================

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

        -- ======================================
        -- CLINIC STAFF
        -- ======================================

        CREATE TABLE IF NOT EXISTS clinic_staff (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'nurse',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- ======================================
        -- APPOINTMENTS
        -- ======================================

        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            student_id INTEGER
                REFERENCES students(id) ON DELETE CASCADE,

            appointment_date DATE NOT NULL,
            appointment_time TIME NOT NULL,
            reason TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            appointment_reference TEXT,

            doctor_id INTEGER
                REFERENCES clinic_staff(id) ON DELETE SET NULL,

            created_by_staff_id INTEGER
                REFERENCES clinic_staff(id) ON DELETE SET NULL
        );

        -- ======================================
        -- DOCTOR AVAILABILITY
        -- ======================================

        CREATE TABLE IF NOT EXISTS doctor_availability (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            doctor_id INTEGER NOT NULL,

            day_of_week INTEGER NOT NULL
                CHECK (day_of_week BETWEEN 0 AND 6),

            start_time TIME NOT NULL,
            end_time TIME NOT NULL,

            is_available INTEGER NOT NULL DEFAULT 1
                CHECK (is_available IN (0, 1)),

            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

            FOREIGN KEY (doctor_id)
                REFERENCES clinic_staff(id) ON DELETE CASCADE,

            CHECK (start_time < end_time),

            UNIQUE (doctor_id, day_of_week, start_time, end_time)
        );

        -- ======================================
        -- PATIENT QUEUE
        -- ======================================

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

        -- ======================================
        -- CONSULTATION NOTES
        -- ======================================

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

        -- ======================================
        -- MEDICINE DISPENSING
        -- ======================================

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

    // ==========================================
    // DATABASE MIGRATIONS
    // RUN BEFORE CREATING INDEXES
    // ==========================================

    // Migrate existing students table.
    await addColumnIfMissing(
        db,
        'students',
        'password',
        'TEXT'
    );

    // Migrate existing appointments table.
    await addColumnIfMissing(
        db,
        'appointments',
        'doctor_id',
        'INTEGER REFERENCES clinic_staff(id) ON DELETE SET NULL'
    );

    await addColumnIfMissing(
        db,
        'appointments',
        'created_by_staff_id',
        'INTEGER REFERENCES clinic_staff(id) ON DELETE SET NULL'
    );

    console.log('Database column migrations checked.');

    // ==========================================
    // APPOINTMENT INDEXES
    // SAFE TO CREATE AFTER MIGRATIONS
    // ==========================================

    await db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS
        idx_appointments_reference
        ON appointments(appointment_reference)
        WHERE appointment_reference IS NOT NULL;

        CREATE INDEX IF NOT EXISTS
        idx_appointments_date
        ON appointments(appointment_date);

        CREATE INDEX IF NOT EXISTS
        idx_appointments_student
        ON appointments(student_id);

        CREATE INDEX IF NOT EXISTS
        idx_appointments_doctor_date
        ON appointments(doctor_id, appointment_date);

        -- Recreate the unique index so completed appointments
        -- do not block a new appointment at the same time.

        DROP INDEX IF EXISTS idx_appointments_doctor_time;

        CREATE UNIQUE INDEX
        idx_appointments_doctor_time
        ON appointments(
            doctor_id,
            appointment_date,
            appointment_time
        )
        WHERE doctor_id IS NOT NULL
          AND LOWER(COALESCE(status, 'pending'))
              NOT IN ('cancelled', 'rejected', 'completed');

        -- Doctor availability indexes.

        CREATE INDEX IF NOT EXISTS
        idx_doctor_availability_doctor
        ON doctor_availability(doctor_id);

        CREATE INDEX IF NOT EXISTS
        idx_doctor_availability_day
        ON doctor_availability(day_of_week);
    `);

    console.log('Appointment and availability indexes checked.');

    // ==========================================
    // RENAME PHYSICIAN ROLE TO DOCTOR
    // ==========================================

    await db.run(`
        UPDATE clinic_staff
        SET role = 'doctor'
        WHERE LOWER(role) = 'physician'
    `);

    console.log('Doctor role migration checked.');

    // ==========================================
    // CREATE STAFF ACCOUNTS
    // ==========================================

    await createStaffAccount(
        db,
        'STAFF',
        'nurse'
    );

    await createStaffAccount(
        db,
        'PHYSICIAN',
        'doctor',
        true
    );

    await createStaffAccount(
        db,
        'PHARMACIST',
        'pharmacist',
        true
    );

    console.log('Database initialized successfully!');
}

module.exports = initializeDatabase;
