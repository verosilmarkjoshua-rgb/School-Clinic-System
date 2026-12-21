
const dbPromise = require('../config/db');

// ==========================================
// HELPER: GET UPCOMING DATE FOR A WEEKDAY
// ==========================================

function getUpcomingDate(dayOfWeek, occurrence = 1) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);

    let daysAhead = (dayOfWeek - date.getUTCDay() + 7) % 7;

    if (daysAhead === 0) {
        daysAhead = 7;
    }

    daysAhead += (occurrence - 1) * 7;
    date.setUTCDate(date.getUTCDate() + daysAhead);

    return date.toISOString().slice(0, 10);
}

// ==========================================
// SEED SAMPLE RECORDS
// ==========================================

async function seedSampleRecords(database = null) {
    // When called by index.js, reuse its shared connection.
    // When run directly, obtain the connection ourselves.
    const ownsConnection = !database;
    const db = database || await dbPromise;

    let transactionStarted = false;

    try {
        await db.exec('BEGIN IMMEDIATE');
        transactionStarted = true;

        // GET EXISTING STUDENTS
        const students = await db.all(`
            SELECT id, student_id, first_name, last_name
            FROM students
            WHERE student_id LIKE '26-SC-%'
            ORDER BY student_id
            LIMIT 10
        `);

        if (students.length < 10) {
            throw new Error(
                'The 10 seeded student accounts must exist first.'
            );
        }

        // GET STAFF ACCOUNTS
        const nurse = await db.get(`
            SELECT id FROM clinic_staff
            WHERE LOWER(role) = 'nurse'
            LIMIT 1
        `);

        const doctor = await db.get(`
            SELECT id FROM clinic_staff
            WHERE LOWER(role) IN ('doctor', 'physician')
            LIMIT 1
        `);

        const pharmacist = await db.get(`
            SELECT id FROM clinic_staff
            WHERE LOWER(role) = 'pharmacist'
            LIMIT 1
        `);

        if (!nurse || !doctor || !pharmacist) {
            throw new Error(
                'Nurse, doctor, and pharmacist accounts must exist first.'
            );
        }

        // ======================================
        // 1. DOCTOR AVAILABILITY - 3 RECORDS
        // ======================================

        const schedules = [
            { day: 1, start: '08:00', end: '12:00' },
            { day: 3, start: '08:00', end: '12:00' },
            { day: 5, start: '08:00', end: '12:00' }
        ];

        for (const schedule of schedules) {
            await db.run(`
                INSERT OR IGNORE INTO doctor_availability
                (
                    doctor_id,
                    day_of_week,
                    start_time,
                    end_time,
                    is_available
                )
                VALUES (?, ?, ?, ?, 1)
            `, [
                doctor.id,
                schedule.day,
                schedule.start,
                schedule.end
            ]);
        }

        console.log('Doctor availability seeded.');

        // ======================================
        // 2. APPOINTMENTS - 5 RECORDS
        // ======================================

        const appointmentSamples = [
            {
                student: students[0],
                day: 1,
                occurrence: 1,
                time: '09:00',
                reason: 'General health checkup'
            },
            {
                student: students[1],
                day: 3,
                occurrence: 1,
                time: '09:30',
                reason: 'Headache and dizziness'
            },
            {
                student: students[2],
                day: 5,
                occurrence: 1,
                time: '10:00',
                reason: 'Medical consultation'
            },
            {
                student: students[3],
                day: 1,
                occurrence: 2,
                time: '10:30',
                reason: 'Stomach discomfort'
            },
            {
                student: students[4],
                day: 3,
                occurrence: 2,
                time: '11:00',
                reason: 'Routine health assessment'
            }
        ];

        const appointmentIds = [];

        for (let i = 0; i < appointmentSamples.length; i++) {
            const sample = appointmentSamples[i];

            const reference =
                `DEMO-APT-${String(i + 1).padStart(3, '0')}`;

            const date = getUpcomingDate(
                sample.day,
                sample.occurrence
            );

            await db.run(`
                INSERT OR IGNORE INTO appointments
                (
                    student_id,
                    appointment_date,
                    appointment_time,
                    reason,
                    status,
                    appointment_reference,
                    doctor_id,
                    created_by_staff_id
                )
                VALUES (?, ?, ?, ?, 'approved', ?, ?, ?)
            `, [
                sample.student.id,
                date,
                sample.time,
                sample.reason,
                reference,
                doctor.id,
                nurse.id
            ]);

            const appointment = await db.get(`
                SELECT id
                FROM appointments
                WHERE appointment_reference = ?
            `, [reference]);

            if (!appointment) {
                throw new Error(
                    `Could not find appointment ${reference}.`
                );
            }

            appointmentIds.push(appointment.id);
        }

        console.log('Five sample appointments seeded.');

        // ======================================
        // 3. PATIENT QUEUE - 3 RECORDS
        // ======================================

        for (let i = 0; i < 3; i++) {
            const appointmentId = appointmentIds[i];

            const appointment = await db.get(`
                SELECT id, student_id
                FROM appointments
                WHERE id = ?
            `, [appointmentId]);

            if (!appointment) {
                throw new Error(
                    `Appointment ${appointmentId} not found.`
                );
            }

            const existingQueue = await db.get(`
                SELECT id
                FROM patient_queue
                WHERE appointment_id = ?
            `, [appointmentId]);

            if (!existingQueue) {
                const nextQueue = await db.get(`
                    SELECT COALESCE(MAX(queue_number), 0) + 1
                    AS nextNumber
                    FROM patient_queue
                `);

                await db.run(`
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
                    appointmentId,
                    nextQueue.nextNumber
                ]);
            }
        }

        console.log('Three sample queue records seeded.');

        // ======================================
        // 4. CONSULTATION NOTES - 3 RECORDS
        // ======================================

        const consultationSamples = [
            {
                student: students[0],
                appointment: appointmentIds[0],
                notes: '[DEMO] Student received a routine health assessment. Vital signs checked.'
            },
            {
                student: students[1],
                appointment: appointmentIds[1],
                notes: '[DEMO] Student reported headache. Advised to rest and monitor symptoms.'
            },
            {
                student: students[2],
                appointment: appointmentIds[2],
                notes: '[DEMO] General consultation completed. Follow-up recommended if symptoms persist.'
            }
        ];

        for (const sample of consultationSamples) {
            const existing = await db.get(`
                SELECT id
                FROM consultation_notes
                WHERE notes = ?
            `, [sample.notes]);

            if (!existing) {
                await db.run(`
                    INSERT INTO consultation_notes
                    (
                        student_id,
                        staff_id,
                        appointment_id,
                        notes
                    )
                    VALUES (?, ?, ?, ?)
                `, [
                    sample.student.id,
                    nurse.id,
                    sample.appointment,
                    sample.notes
                ]);
            }
        }

        console.log('Three consultation notes seeded.');

        // ======================================
        // 5. MEDICINE DISPENSING - 3 RECORDS
        // ======================================

        const medicineSamples = [
            {
                student: students[0],
                name: 'Paracetamol',
                quantity: 10,
                dosage: '500 mg',
                instructions: '[DEMO] Use only as directed by the clinic.'
            },
            {
                student: students[1],
                name: 'Vitamin C',
                quantity: 5,
                dosage: '500 mg',
                instructions: '[DEMO] Sample dispensing record for demonstration.'
            },
            {
                student: students[2],
                name: 'Oral Rehydration Salts',
                quantity: 3,
                dosage: 'As directed',
                instructions: '[DEMO] Sample dispensing record for demonstration.'
            }
        ];

        for (const sample of medicineSamples) {
            const existing = await db.get(`
                SELECT id
                FROM medicine_dispensing
                WHERE student_id = ?
                  AND medicine_name = ?
                  AND instructions = ?
            `, [
                sample.student.id,
                sample.name,
                sample.instructions
            ]);

            if (!existing) {
                await db.run(`
                    INSERT INTO medicine_dispensing
                    (
                        student_id,
                        staff_id,
                        medicine_name,
                        quantity,
                        dosage,
                        instructions
                    )
                    VALUES (?, ?, ?, ?, ?, ?)
                `, [
                    sample.student.id,
                    pharmacist.id,
                    sample.name,
                    sample.quantity,
                    sample.dosage,
                    sample.instructions
                ]);
            }
        }

        console.log('Three medicine dispensing records seeded.');

        await db.exec('COMMIT');
        transactionStarted = false;

        console.log('');
        console.log('======================================');
        console.log('SAMPLE DATA SEEDING COMPLETED!');
        console.log('======================================');
        console.log('Appointments: 5');
        console.log('Doctor availability: 3');
        console.log('Patient queue: 3');
        console.log('Consultation notes: 3');
        console.log('Medicine dispensing: 3');
        console.log('======================================');

    } catch (error) {
        if (transactionStarted) {
            await db.exec('ROLLBACK');
        }

        console.error(
            'Sample data seeding failed:',
            error.message
        );

        throw error;

    } finally {
        // Never close the shared connection used by index.js.
        if (ownsConnection) {
            await db.close();
        }
    }
}

module.exports = seedSampleRecords;

// Allow manual execution without auto-running on import.
if (require.main === module) {
    seedSampleRecords().catch(() => {
        process.exitCode = 1;
    });
}
