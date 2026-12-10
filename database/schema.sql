
-- STUDENTS TABLE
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

-- CLINIC STAFF TABLE
CREATE TABLE IF NOT EXISTS clinic_staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'nurse',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- APPOINTMENTS TABLE
CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    appointment_reference TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- PATIENT QUEUE TABLE
CREATE TABLE IF NOT EXISTS patient_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL
        REFERENCES students(id) ON DELETE CASCADE,
    appointment_id INTEGER REFERENCES appointments(id) ON DELETE CASCADE,
    queue_number INTEGER NOT NULL,
    queue_type TEXT NOT NULL
        CHECK (queue_type IN ('appointment', 'walk-in')),
    status TEXT DEFAULT 'waiting',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);


-- CONSULTATION NOTES TABLE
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

-- MEDICINE DISPENSING TABLE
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

