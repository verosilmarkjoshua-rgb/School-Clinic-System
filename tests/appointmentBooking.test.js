const { randomUUID } = require('crypto');
const request = require('supertest');
const app = require('../index');
const dbPromise = require('../config/db');

function createStudentId() {
    const digits = String(
        parseInt(randomUUID().replace(/-/g, '').slice(0, 8), 16) % 1000000
    ).padStart(6, '0');

    return `${digits.slice(0, 2)}-AB-${digits.slice(2)}`;
}

describe('Student appointment booking', () => {
    test('stores an appointment reference and returns it to the student', async () => {
        const db = await dbPromise;
        const studentId = createStudentId();
        const email = `booking.${randomUUID()}@example.com`;
        const student = await db.run(
            `INSERT INTO students
                (student_id, first_name, last_name, email)
             VALUES (?, ?, ?, ?)`,
            [studentId, 'Test', 'Student', email]
        );

        try {
            const response = await request(app)
                .post('/api/appointments/student-booking')
                .send({
                    student_id: studentId,
                    email,
                    appointment_date: '2027-01-15',
                    appointment_time: '10:00',
                    reason: 'Integration test'
                });

            expect(response.status).toBe(201);
            expect(response.body.appointment_reference).toMatch(
                /^APT-\d{4}-[A-F0-9]{8}$/
            );

            const savedAppointment = await db.get(
                `SELECT appointment_reference
                 FROM appointments
                 WHERE appointment_reference = ?`,
                [response.body.appointment_reference]
            );

            expect(savedAppointment.appointment_reference).toBe(
                response.body.appointment_reference
            );
        } finally {
            await db.run(
                'DELETE FROM appointments WHERE student_id = ?',
                [student.lastID]
            );
            await db.run(
                'DELETE FROM students WHERE id = ?',
                [student.lastID]
            );
        }
    });
});
