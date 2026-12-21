
const crypto = require('crypto');
const dbPromise = require('../config/db');

// ==========================================
// GENERAL HELPERS
// ==========================================

function generateAppointmentReference() {
    const randomPart = crypto.randomBytes(4)
        .toString('hex')
        .toUpperCase();

    return `APT-${new Date().getFullYear()}-${randomPart}`;
}

function getStaffId(req) {
    return req.session?.staff?.id || null;
}

function getStaffRole(req) {
    const role = String(req.session?.staff?.role || '')
        .trim()
        .toLowerCase();

    return role === 'physician' ? 'doctor' : role;
}

// TIMEZONE-SAFE DATE VALIDATION
function isValidDate(date) {
    if (
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const [year, month, day] = date.split('-').map(Number);

    const parsedDate = new Date(
        Date.UTC(year, month - 1, day)
    );

    return (
        parsedDate.getUTCFullYear() === year &&
        parsedDate.getUTCMonth() === month - 1 &&
        parsedDate.getUTCDate() === day
    );
}

function isValidTime(time) {
    return typeof time === 'string' &&
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time);
}

function getDayOfWeek(date) {
    const [year, month, day] = date.split('-').map(Number);

    return new Date(
        Date.UTC(year, month - 1, day)
    ).getUTCDay();
}

function normalizeTime(time) {
    return String(time).slice(0, 5);
}

async function getDoctor(db, doctorId) {
    if (!doctorId) {
        return null;
    }

    return db.get(`
        SELECT id, first_name, last_name
        FROM clinic_staff
        WHERE id = ?
          AND LOWER(role) IN ('doctor', 'physician')
    `, [doctorId]);
}

// ==========================================
// CHECK DOCTOR AVAILABILITY
// ==========================================

async function validateDoctorAppointment(
    db,
    doctorId,
    appointmentDate,
    appointmentTime,
    excludeAppointmentId = null
) {
    if (!doctorId) {
        return {
            valid: true
        };
    }

    if (
        !isValidDate(appointmentDate) ||
        !isValidTime(appointmentTime)
    ) {
        return {
            valid: false,
            message: 'Invalid appointment date or time.'
        };
    }

    const doctor = await getDoctor(db, doctorId);

    if (!doctor) {
        return {
            valid: false,
            message: 'Selected doctor was not found.'
        };
    }

    const dayOfWeek = getDayOfWeek(appointmentDate);
    const requestedTime = normalizeTime(appointmentTime);

    const availability = await db.all(`
        SELECT *
        FROM doctor_availability
        WHERE doctor_id = ?
          AND day_of_week = ?
          AND is_available = 1
    `, [doctorId, dayOfWeek]);

    const isWithinAvailability = availability.some(slot => {
        const start = normalizeTime(slot.start_time);
        const end = normalizeTime(slot.end_time);

        return requestedTime >= start && requestedTime < end;
    });

    if (!isWithinAvailability) {
        return {
            valid: false,
            message: 'The selected doctor is not available at this date and time.'
        };
    }

    const conflict = await db.get(`
        SELECT id
        FROM appointments
        WHERE doctor_id = ?
          AND appointment_date = ?
          AND appointment_time = ?
          AND LOWER(COALESCE(status, 'pending'))
              NOT IN ('cancelled', 'rejected', 'completed')
          AND (? IS NULL OR id != ?)
    `, [
        doctorId,
        appointmentDate,
        requestedTime,
        excludeAppointmentId,
        excludeAppointmentId
    ]);

    if (conflict) {
        return {
            valid: false,
            message: 'The doctor already has an appointment at this date and time.'
        };
    }

    return {
        valid: true
    };
}

// ==========================================
// GET ACTIVE APPOINTMENTS
// ==========================================

exports.getAllAppointments = async (req, res) => {
    try {
        const db = await dbPromise;
        const staffRole = getStaffRole(req);
        const staffId = getStaffId(req);

        let query = `
            SELECT
                appointments.*,
                students.student_id AS school_student_id,
                students.first_name,
                students.last_name,
                doctor.first_name AS doctor_first_name,
                doctor.last_name AS doctor_last_name
            FROM appointments
            JOIN students
                ON appointments.student_id = students.id
            LEFT JOIN clinic_staff AS doctor
                ON appointments.doctor_id = doctor.id
            WHERE LOWER(COALESCE(appointments.status, '')) != 'completed'
              AND NOT EXISTS (
                  SELECT 1
                  FROM patient_queue
                  WHERE patient_queue.appointment_id = appointments.id
                    AND LOWER(patient_queue.status) = 'completed'
              )
        `;

        const params = [];

        if (staffRole === 'doctor') {
            if (!staffId) {
                return res.status(401).json({
                    message: 'Doctor session not found.'
                });
            }

            query += ' AND appointments.doctor_id = ?';
            params.push(staffId);
        }

        query += `
            ORDER BY
                appointments.appointment_date ASC,
                appointments.appointment_time ASC
        `;

        const appointments = await db.all(query, params);

        return res.status(200).json({
            message: 'Active appointments retrieved successfully!',
            appointments
        });

    } catch (error) {
        console.error('Get appointments error:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve appointments.'
        });
    }
};

// ==========================================
// GET MONTHLY CALENDAR APPOINTMENTS
// ==========================================

exports.getCalendarAppointments = async (req, res) => {
    try {
        const { year, month, doctor_id } = req.query;

        const numericYear = Number(year);
        const numericMonth = Number(month);

        if (
            !Number.isInteger(numericYear) ||
            numericYear < 2000 ||
            numericYear > 9999 ||
            !Number.isInteger(numericMonth) ||
            numericMonth < 1 ||
            numericMonth > 12
        ) {
            return res.status(400).json({
                message: 'A valid year and month are required.'
            });
        }

        const startDate =
            `${numericYear}-${String(numericMonth).padStart(2, '0')}-01`;

        const nextMonth = new Date(
            Date.UTC(numericYear, numericMonth, 1)
        );

        const endDate = [
            nextMonth.getUTCFullYear(),
            String(nextMonth.getUTCMonth() + 1).padStart(2, '0'),
            '01'
        ].join('-');

        const db = await dbPromise;
        const staffRole = getStaffRole(req);
        const staffId = getStaffId(req);

        let query = `
            SELECT
                appointments.*,
                students.student_id AS school_student_id,
                students.first_name,
                students.last_name,
                doctor.first_name AS doctor_first_name,
                doctor.last_name AS doctor_last_name
            FROM appointments
            JOIN students
                ON appointments.student_id = students.id
            LEFT JOIN clinic_staff AS doctor
                ON appointments.doctor_id = doctor.id
            WHERE appointments.appointment_date >= ?
              AND appointments.appointment_date < ?
        `;

        const params = [startDate, endDate];

        if (staffRole === 'doctor') {
            if (!staffId) {
                return res.status(401).json({
                    message: 'Doctor session not found.'
                });
            }

            query += ' AND appointments.doctor_id = ?';
            params.push(staffId);

        } else if (doctor_id) {
            query += ' AND appointments.doctor_id = ?';
            params.push(doctor_id);
        }

        query += `
            ORDER BY
                appointments.appointment_date ASC,
                appointments.appointment_time ASC
        `;

        const appointments = await db.all(query, params);

        return res.status(200).json({
            message: 'Calendar appointments retrieved successfully!',
            year: numericYear,
            month: numericMonth,
            appointments
        });

    } catch (error) {
        console.error('Calendar appointments error:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve calendar appointments.'
        });
    }
};

// ==========================================
// GET DOCTORS
// ==========================================

exports.getDoctors = async (req, res) => {
    try {
        const db = await dbPromise;

        const doctors = await db.all(`
            SELECT
                id,
                first_name,
                last_name,
                email
            FROM clinic_staff
            WHERE LOWER(role) IN ('doctor', 'physician')
            ORDER BY first_name ASC, last_name ASC
        `);

        return res.status(200).json({
            message: 'Doctors retrieved successfully!',
            doctors
        });

    } catch (error) {
        console.error('Get doctors error:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve doctors.'
        });
    }
};

// ==========================================
// CHECK IN APPROVED APPOINTMENT
// ==========================================

exports.checkInAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const db = await dbPromise;

        const appointment = await db.get(`
            SELECT *
            FROM appointments
            WHERE id = ?
        `, [id]);

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        if (String(appointment.status).toLowerCase() !== 'approved') {
            return res.status(400).json({
                message: 'Only approved appointments can be checked in.'
            });
        }

        const existingQueueEntry = await db.get(
            'SELECT id FROM patient_queue WHERE appointment_id = ?',
            [id]
        );

        if (existingQueueEntry) {
            return res.status(409).json({
                message: 'This appointment is already in the queue.'
            });
        }

        const queueResult = await db.get(`
            SELECT COALESCE(MAX(queue_number), 0) + 1 AS nextNumber
            FROM patient_queue
        `);

        const nextQueueNumber = queueResult.nextNumber;

        const result = await db.run(`
            INSERT INTO patient_queue
            (
                student_id,
                appointment_id,
                queue_number,
                queue_type,
                status
            )
            VALUES (?, ?, ?, 'appointment', 'waiting')
        `, [
            appointment.student_id,
            id,
            nextQueueNumber
        ]);

        const io = req.app.get('io');

        if (io) {
            io.emit('queueUpdated', {
                action: 'appointment-checked-in',
                queue_id: result.lastID,
                appointment_id: Number(id),
                queue_number: nextQueueNumber
            });
        }

        return res.status(201).json({
            message: 'Appointment added to queue successfully!',
            queue: {
                id: result.lastID,
                appointment_id: Number(id),
                queue_number: nextQueueNumber,
                queue_type: 'appointment',
                status: 'waiting'
            }
        });

    } catch (error) {
        console.error('Appointment check-in error:', error.message);

        return res.status(500).json({
            message: 'Failed to add appointment to queue.'
        });
    }
};

// ==========================================
// CREATE APPOINTMENT
// NURSE ONLY
// ==========================================

exports.createAppointment = async (req, res) => {
    try {
        const {
            student_id,
            appointment_date,
            appointment_time,
            reason,
            doctor_id
        } = req.body;

        if (
            !student_id ||
            !appointment_date ||
            !appointment_time ||
            !reason
        ) {
            return res.status(400).json({
                message: 'All appointment fields are required.'
            });
        }

        if (
            !isValidDate(appointment_date) ||
            !isValidTime(appointment_time)
        ) {
            return res.status(400).json({
                message: 'Invalid appointment date or time.'
            });
        }

        const db = await dbPromise;

        const student = await db.get(
            'SELECT id FROM students WHERE id = ?',
            [student_id]
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student not found.'
            });
        }

        if (doctor_id) {
            const validation = await validateDoctorAppointment(
                db,
                doctor_id,
                appointment_date,
                appointment_time
            );

            if (!validation.valid) {
                return res.status(409).json({
                    message: validation.message
                });
            }
        }

        const result = await db.run(`
            INSERT INTO appointments
            (
                student_id,
                appointment_date,
                appointment_time,
                reason,
                doctor_id,
                created_by_staff_id
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            student.id,
            appointment_date,
            normalizeTime(appointment_time),
            String(reason).trim(),
            doctor_id || null,
            getStaffId(req)
        ]);

        const io = req.app.get('io');

        if (io) {
            io.emit('appointmentUpdated', {
                action: 'created',
                appointment_id: result.lastID
            });
        }

        return res.status(201).json({
            message: 'Appointment created successfully!',
            id: result.lastID
        });

    } catch (error) {
        console.error('Create appointment error:', error.message);

        if (error.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({
                message: 'The doctor already has an appointment at this date and time.'
            });
        }

        return res.status(500).json({
            message: 'Failed to create appointment.'
        });
    }
};

// ==========================================
// UPDATE APPOINTMENT
// ==========================================

exports.updateAppointment = async (req, res) => {
    const db = await dbPromise;
    let transactionStarted = false;

    try {
        const { id } = req.params;

        const {
            appointment_date,
            appointment_time,
            reason,
            status,
            doctor_id
        } = req.body;

        const existingAppointment = await db.get(
            'SELECT * FROM appointments WHERE id = ?',
            [id]
        );

        if (!existingAppointment) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        const newStatus = status ?? existingAppointment.status;
        const normalizedStatus = String(newStatus).toLowerCase();

        const allowedStatuses = [
            'pending',
            'approved',
            'completed',
            'rejected',
            'cancelled'
        ];

        if (!allowedStatuses.includes(normalizedStatus)) {
            return res.status(400).json({
                message: 'Invalid appointment status.'
            });
        }

        const newDate =
            appointment_date ?? existingAppointment.appointment_date;

        const newTime =
            appointment_time ?? existingAppointment.appointment_time;

        const newDoctorId =
            doctor_id !== undefined
                ? (doctor_id || null)
                : existingAppointment.doctor_id;

        if (
            !isValidDate(newDate) ||
            !isValidTime(newTime)
        ) {
            return res.status(400).json({
                message: 'Invalid appointment date or time.'
            });
        }

        const queueEntry = await db.get(
            'SELECT id FROM patient_queue WHERE appointment_id = ?',
            [id]
        );

        if (
            queueEntry &&
            normalizedStatus !==
            String(existingAppointment.status).toLowerCase()
        ) {
            return res.status(400).json({
                message: 'Appointment status cannot be changed after entering the queue.'
            });
        }

        if (
            queueEntry &&
            (
                newDate !== existingAppointment.appointment_date ||
                normalizeTime(newTime) !==
                    normalizeTime(existingAppointment.appointment_time) ||
                String(newDoctorId || '') !==
                    String(existingAppointment.doctor_id || '')
            )
        ) {
            return res.status(400).json({
                message: 'An appointment cannot be rescheduled or reassigned after entering the queue.'
            });
        }

        if (newDoctorId) {
            const validation = await validateDoctorAppointment(
                db,
                newDoctorId,
                newDate,
                newTime,
                Number(id)
            );

            if (!validation.valid) {
                return res.status(409).json({
                    message: validation.message
                });
            }
        }

        await db.exec('BEGIN IMMEDIATE');
        transactionStarted = true;

        await db.run(`
            UPDATE appointments
            SET
                appointment_date = ?,
                appointment_time = ?,
                reason = ?,
                status = ?,
                doctor_id = ?
            WHERE id = ?
        `, [
            newDate,
            normalizeTime(newTime),
            reason ?? existingAppointment.reason,
            newStatus,
            newDoctorId,
            id
        ]);

        let newQueueEntry = null;

        if (normalizedStatus === 'approved' && !queueEntry) {
            const nextQueue = await db.get(`
                SELECT COALESCE(MAX(queue_number), 0) + 1 AS nextNumber
                FROM patient_queue
            `);

            const queueNumber = nextQueue.nextNumber;

            const result = await db.run(`
                INSERT INTO patient_queue
                (
                    student_id,
                    appointment_id,
                    queue_number,
                    queue_type,
                    status
                )
                VALUES (?, ?, ?, 'appointment', 'waiting')
            `, [
                existingAppointment.student_id,
                id,
                queueNumber
            ]);

            newQueueEntry = {
                id: result.lastID,
                appointment_id: Number(id),
                queue_number: queueNumber,
                queue_type: 'appointment',
                status: 'waiting'
            };
        }

        await db.exec('COMMIT');
        transactionStarted = false;

        const io = req.app.get('io');

        if (io && newQueueEntry) {
            io.emit('queueUpdated', {
                action: 'appointment-approved',
                queue_id: newQueueEntry.id,
                appointment_id: Number(id),
                queue_number: newQueueEntry.queue_number
            });
        }

        if (io) {
            io.emit('appointmentUpdated', {
                action: 'updated',
                appointment_id: Number(id),
                status: normalizedStatus,
                doctor_id: newDoctorId
            });
        }

        return res.status(200).json({
            message: newQueueEntry
                ? 'Appointment approved and added to patient queue successfully!'
                : 'Appointment updated successfully!',
            queue: newQueueEntry
        });

    } catch (error) {
        if (transactionStarted) {
            try {
                await db.exec('ROLLBACK');
            } catch (rollbackError) {
                console.error('Rollback error:', rollbackError.message);
            }
        }

        console.error('Update appointment error:', error.message);

        if (error.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({
                message: 'The doctor already has an appointment at this date and time.'
            });
        }

        return res.status(500).json({
            message: 'Failed to update appointment.'
        });
    }
};

// ==========================================
// DELETE APPOINTMENT
// ==========================================

exports.deleteAppointment = async (req, res) => {
    try {
        const { id } = req.params;
        const db = await dbPromise;

        const result = await db.run(
            'DELETE FROM appointments WHERE id = ?',
            [id]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        const io = req.app.get('io');

        if (io) {
            io.emit('appointmentUpdated', {
                action: 'deleted',
                appointment_id: Number(id)
            });
        }

        return res.status(200).json({
            message: 'Appointment deleted successfully!'
        });

    } catch (error) {
        console.error('Delete appointment error:', error.message);

        return res.status(500).json({
            message: 'Failed to delete appointment.'
        });
    }
};

// ==========================================
// PUBLIC STUDENT APPOINTMENT BOOKING
// ==========================================

exports.bookStudentAppointment = async (req, res) => {
    try {
        const {
            student_id,
            email,
            appointment_date,
            appointment_time,
            reason,
            doctor_id
        } = req.body;

        if (
            !student_id ||
            !email ||
            !appointment_date ||
            !appointment_time ||
            !reason
        ) {
            return res.status(400).json({
                message: 'All appointment fields are required.'
            });
        }

        if (
            !isValidDate(appointment_date) ||
            !isValidTime(appointment_time)
        ) {
            return res.status(400).json({
                message: 'Invalid appointment date or time.'
            });
        }

        const db = await dbPromise;

        const student = await db.get(`
            SELECT id
            FROM students
            WHERE student_id = ? AND email = ?
        `, [
            String(student_id).trim(),
            String(email).trim()
        ]);

        if (!student) {
            return res.status(404).json({
                message: 'Student ID or email is incorrect.'
            });
        }

        if (doctor_id) {
            const validation = await validateDoctorAppointment(
                db,
                doctor_id,
                appointment_date,
                appointment_time
            );

            if (!validation.valid) {
                return res.status(409).json({
                    message: validation.message
                });
            }
        }

        let result;
        let appointmentReference;

        for (let attempt = 0; attempt < 5; attempt++) {
            appointmentReference = generateAppointmentReference();

            try {
                result = await db.run(`
                    INSERT INTO appointments
                    (
                        student_id,
                        appointment_date,
                        appointment_time,
                        reason,
                        appointment_reference,
                        doctor_id
                    )
                    VALUES (?, ?, ?, ?, ?, ?)
                `, [
                    student.id,
                    appointment_date,
                    normalizeTime(appointment_time),
                    String(reason).trim(),
                    appointmentReference,
                    doctor_id || null
                ]);

                break;

            } catch (error) {
                const collision =
                    error.code === 'SQLITE_CONSTRAINT' &&
                    error.message.includes('appointment_reference');

                if (collision && attempt < 4) {
                    continue;
                }

                if (error.code === 'SQLITE_CONSTRAINT') {
                    return res.status(409).json({
                        message: 'The selected appointment slot is no longer available.'
                    });
                }

                throw error;
            }
        }

        if (!result) {
            throw new Error('Could not generate appointment reference.');
        }

        const io = req.app.get('io');

        if (io) {
            io.emit('appointmentUpdated', {
                action: 'student-booking-created',
                appointment_id: result.lastID
            });
        }

        return res.status(201).json({
            message: 'Appointment booked successfully!',
            appointment_id: result.lastID,
            appointment_reference: appointmentReference
        });

    } catch (error) {
        console.error('Student booking error:', error.message);

        return res.status(500).json({
            message: 'Failed to book appointment.'
        });
    }
};

// ==========================================
// PUBLIC STUDENT APPOINTMENT STATUS CHECKER
// ==========================================

exports.checkStudentAppointmentStatus = async (req, res) => {
    try {
        const {
            student_id,
            email,
            appointment_reference
        } = req.body;

        if (
            !student_id ||
            !email ||
            !appointment_reference
        ) {
            return res.status(400).json({
                message: 'Student ID, email, and appointment reference are required.'
            });
        }

        const db = await dbPromise;

        const appointment = await db.get(`
            SELECT
                appointments.appointment_reference,
                appointments.appointment_date,
                appointments.appointment_time,
                appointments.reason,
                appointments.status,
                students.student_id AS school_student_id,
                students.first_name,
                students.last_name
            FROM appointments
            JOIN students
                ON appointments.student_id = students.id
            WHERE students.student_id = ?
              AND students.email = ?
              AND appointments.appointment_reference = ?
        `, [
            String(student_id).trim(),
            String(email).trim(),
            String(appointment_reference).trim().toUpperCase()
        ]);

        if (!appointment) {
            return res.status(404).json({
                message: 'No appointment found. Please check your details and reference number.'
            });
        }

        return res.status(200).json({
            message: 'Appointment found successfully!',
            appointment: {
                appointment_reference: appointment.appointment_reference,
                student_id: appointment.school_student_id,
                student_name:
                    `${appointment.first_name} ${appointment.last_name}`,
                appointment_date: appointment.appointment_date,
                appointment_time: appointment.appointment_time,
                reason: appointment.reason,
                status: appointment.status
            }
        });

    } catch (error) {
        console.error('Appointment status error:', error.message);

        return res.status(500).json({
            message: 'Failed to check appointment status.'
        });
    }
};

// ==========================================
// STUDENT: VIEW OWN APPOINTMENT HISTORY
// ==========================================

exports.getStudentAppointmentHistory = async (req, res) => {
    try {
        const db = await dbPromise;
        const studentSession = req.session.student;

        if (!studentSession || !studentSession.id) {
            return res.status(401).json({
                message: 'Student session not found.'
            });
        }

        const appointments = await db.all(`
            SELECT
                appointments.*,
                doctor.first_name AS doctor_first_name,
                doctor.last_name AS doctor_last_name
            FROM appointments
            LEFT JOIN clinic_staff AS doctor
                ON appointments.doctor_id = doctor.id
            WHERE appointments.student_id = ?
            ORDER BY
                appointments.appointment_date DESC,
                appointments.appointment_time DESC
        `, [studentSession.id]);

        return res.status(200).json({
            message: 'Student appointment history retrieved successfully!',
            appointments
        });

    } catch (error) {
        console.error('Student history error:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve student appointment history.'
        });
    }
};

// ==========================================
// DOCTOR: GET OWN WEEKLY AVAILABILITY
// ==========================================

exports.getDoctorAvailability = async (req, res) => {
    try {
        const db = await dbPromise;
        const doctorId = getStaffId(req);

        if (!doctorId) {
            return res.status(401).json({
                message: 'Doctor session not found.'
            });
        }

        const doctor = await getDoctor(db, doctorId);

        if (!doctor) {
            return res.status(403).json({
                message: 'Only doctors can access this availability.'
            });
        }

        const availability = await db.all(`
            SELECT *
            FROM doctor_availability
            WHERE doctor_id = ?
            ORDER BY day_of_week ASC, start_time ASC
        `, [doctorId]);

        return res.status(200).json({
            message: 'Doctor availability retrieved successfully!',
            availability
        });

    } catch (error) {
        console.error('Get doctor availability error:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve doctor availability.'
        });
    }
};

// ==========================================
// DOCTOR: ADD WEEKLY AVAILABILITY
// ==========================================

exports.createDoctorAvailability = async (req, res) => {
    try {
        const db = await dbPromise;
        const doctorId = getStaffId(req);

        if (!doctorId) {
            return res.status(401).json({
                message: 'Doctor session not found.'
            });
        }

        const doctor = await getDoctor(db, doctorId);

        if (!doctor) {
            return res.status(403).json({
                message: 'Only doctors can manage doctor availability.'
            });
        }

        const {
            day_of_week,
            start_time,
            end_time
        } = req.body;

        const day = Number(day_of_week);

        if (
            !Number.isInteger(day) ||
            day < 0 ||
            day > 6 ||
            !isValidTime(start_time) ||
            !isValidTime(end_time) ||
            normalizeTime(start_time) >= normalizeTime(end_time)
        ) {
            return res.status(400).json({
                message: 'Provide a valid day and time range.'
            });
        }

        const start = normalizeTime(start_time);
        const end = normalizeTime(end_time);

        const overlapping = await db.get(`
            SELECT id
            FROM doctor_availability
            WHERE doctor_id = ?
              AND day_of_week = ?
              AND is_available = 1
              AND start_time < ?
              AND end_time > ?
        `, [
            doctorId,
            day,
            end,
            start
        ]);

        if (overlapping) {
            return res.status(409).json({
                message: 'This availability overlaps an existing time slot.'
            });
        }

        const result = await db.run(`
            INSERT INTO doctor_availability
            (
                doctor_id,
                day_of_week,
                start_time,
                end_time,
                is_available
            )
            VALUES (?, ?, ?, ?, 1)
        `, [
            doctorId,
            day,
            start,
            end
        ]);

        return res.status(201).json({
            message: 'Availability added successfully!',
            id: result.lastID
        });

    } catch (error) {
        console.error('Create doctor availability error:', error.message);

        if (error.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({
                message: 'This availability already exists or conflicts with another entry.'
            });
        }

        return res.status(500).json({
            message: 'Failed to add doctor availability.'
        });
    }
};

// ==========================================
// DOCTOR: DELETE WEEKLY AVAILABILITY
// ==========================================

exports.deleteDoctorAvailability = async (req, res) => {
    try {
        const db = await dbPromise;
        const doctorId = getStaffId(req);
        const { id } = req.params;

        if (!doctorId) {
            return res.status(401).json({
                message: 'Doctor session not found.'
            });
        }

        const doctor = await getDoctor(db, doctorId);

        if (!doctor) {
            return res.status(403).json({
                message: 'Only doctors can manage doctor availability.'
            });
        }

        const result = await db.run(`
            DELETE FROM doctor_availability
            WHERE id = ?
              AND doctor_id = ?
        `, [id, doctorId]);

        if (result.changes === 0) {
            return res.status(404).json({
                message: 'Availability entry not found.'
            });
        }

        return res.status(200).json({
            message: 'Availability deleted successfully!'
        });

    } catch (error) {
        console.error('Delete doctor availability error:', error.message);

        return res.status(500).json({
            message: 'Failed to delete doctor availability.'
        });
    }
};
