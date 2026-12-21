
const dbPromise = require('../config/db');
const bcrypt = require('bcrypt');

// ==========================================
// CREATE STAFF ACCOUNT
// ==========================================

async function createStaffAccount(db, prefix, role) {
    const firstName = process.env[`${prefix}_FIRST_NAME`];
    const lastName = process.env[`${prefix}_LAST_NAME`];
    const email = process.env[`${prefix}_EMAIL`];
    const password = process.env[`${prefix}_PASSWORD`];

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
        console.log(`${role} account already exists; leaving unchanged.`);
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
// CREATE 10 DEMO STUDENT ACCOUNTS
// ==========================================

async function createDemoStudentAccounts(db) {
    const password = process.env.STUDENT_DEFAULT_PASSWORD;

    if (!password || password.length < 8) {
        throw new Error(
            'STUDENT_DEFAULT_PASSWORD must be set in .env and contain at least 8 characters.'
        );
    }

    const students = [
        ['26-SC-0001', 'Alex', 'Santos', 'student01@schoolclinic.test', 'BS Nursing', 1],
        ['26-SC-0002', 'Jamie', 'Reyes', 'student02@schoolclinic.test', 'BS Nursing', 1],
        ['26-SC-0003', 'Taylor', 'Cruz', 'student03@schoolclinic.test', 'BS Information Technology', 2],
        ['26-SC-0004', 'Morgan', 'Garcia', 'student04@schoolclinic.test', 'BS Information Technology', 2],
        ['26-SC-0005', 'Casey', 'Mendoza', 'student05@schoolclinic.test', 'BS Education', 3],
        ['26-SC-0006', 'Riley', 'Bautista', 'student06@schoolclinic.test', 'BS Education', 3],
        ['26-SC-0007', 'Jordan', 'Flores', 'student07@schoolclinic.test', 'BS Nursing', 4],
        ['26-SC-0008', 'Avery', 'Navarro', 'student08@schoolclinic.test', 'BS Information Technology', 1],
        ['26-SC-0009', 'Cameron', 'Aquino', 'student09@schoolclinic.test', 'BS Education', 2],
        ['26-SC-0010', 'Drew', 'Castillo', 'student10@schoolclinic.test', 'BS Nursing', 3]
    ];

    const hashedPassword = await bcrypt.hash(password, 10);
    let created = 0;

    for (const student of students) {
        const [
            studentId,
            firstName,
            lastName,
            email,
            course,
            yearLevel
        ] = student;

        const existing = await db.get(
            'SELECT id FROM students WHERE student_id = ? OR email = ?',
            [studentId, email]
        );

        if (existing) {
            console.log(
                `Student ${studentId} already exists; leaving unchanged.`
            );
            continue;
        }

        await db.run(
            `INSERT INTO students
             (student_id, first_name, last_name, email, course, year_level, password)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                studentId,
                firstName,
                lastName,
                email,
                course,
                yearLevel,
                hashedPassword
            ]
        );

        created++;
    }

    console.log(
        `Demo student seeding complete: ${created} new account(s) created.`
    );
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

    // ==========================================
    // DATABASE MIGRATIONS
    // ==========================================

    await addColumnIfMissing(
        db,
        'students',
        'password',
        'TEXT'
    );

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
    // SEED 10 STUDENTS AND 3 STAFF ACCOUNTS
    // ==========================================

    await createDemoStudentAccounts(db);

    await createStaffAccount(db, 'STAFF', 'nurse');
    await createStaffAccount(db, 'PHYSICIAN', 'doctor');
    await createStaffAccount(db, 'PHARMACIST', 'pharmacist');

    console.log('Database initialized successfully!');
}

module.exports = initializeDatabase;
