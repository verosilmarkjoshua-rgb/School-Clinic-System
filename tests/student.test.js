
const { randomUUID } = require('crypto');
require('dotenv').config({ quiet: true });
const request = require('supertest');
const app = require('../index');
const agent = request.agent(app);

function createStudentId(prefix) {
    const digits = String(
        parseInt(randomUUID().replace(/-/g, '').slice(0, 8), 16) % 1000000
    ).padStart(6, '0');

    return `${digits.slice(0, 2)}-${prefix}-${digits.slice(2)}`;
}

describe('Student API', () => {
    let studentId;

    beforeAll(async () => {
        const response = await agent
            .post('/api/staff/login')
            .send({
                email: process.env.STAFF_EMAIL,
                password: process.env.STAFF_PASSWORD
            });

        expect(response.status).toBe(200);
    });

    // TEST 1: Retrieve all students
    test('should retrieve all students successfully', async () => {
        const response = await agent
            .get('/api/students');

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            'Students retrieved successfully!'
        );
        expect(Array.isArray(response.body.students)).toBe(true);
    });

    // TEST 2: Reject missing information
    test('should reject student creation when required fields are missing', async () => {
        const response = await request(app)
            .post('/api/students')
            .send({});

        expect(response.status).toBe(400);
        expect(response.body.message).toBe(
            'Student ID, first name, last name, and email are required.'
        );
    });

    // TEST 3: Create a student
    test('should create a student successfully', async () => {
        const uniqueId = randomUUID();

        const response = await request(app)
            .post('/api/students')
            .send({
                student_id: createStudentId('TS'),
                first_name: 'John',
                last_name: 'Doe',
                email: `john.doe.${uniqueId}@example.com`,
                course: 'BSIT',
                year_level: 4
            });

        expect(response.status).toBe(201);
        expect(response.body.message).toBe('Student created successfully!');
        expect(response.body.id).toBeDefined();

        studentId = response.body.id;
    });

    // TEST 4: Update a student
    test('should update a student successfully', async () => {
        const response = await agent
            .put(`/api/students/${studentId}`)
            .send({
                student_id: createStudentId('UP'),
                first_name: 'John',
                last_name: 'Doe',
                email: `updated.${randomUUID()}@example.com`,
                course: 'BSCS',
                year_level: 3
            });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            'Student updated successfully!'
        );
    });

    // TEST 5: Update a nonexistent student
    test('should return 404 when updating a nonexistent student', async () => {
        const response = await agent
            .put('/api/students/999999999')
            .send({
                student_id: createStudentId('NF'),
                first_name: 'Unknown',
                last_name: 'Student',
                email: 'unknown@example.com',
                course: 'BSIT',
                year_level: 1
            });

        expect(response.status).toBe(404);
        expect(response.body.message).toBe('Student not found.');
    });

    // TEST 6: Delete the test student
    test('should delete a student successfully', async () => {
        const response = await agent
            .delete(`/api/students/${studentId}`);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            'Student deleted successfully!'
        );
    });

    // TEST 7: Delete a nonexistent student
    test('should return 404 when deleting a nonexistent student', async () => {
        const response = await agent
            .delete('/api/students/999999999');

        expect(response.status).toBe(404);
        expect(response.body.message).toBe('Student not found.');
    });
});

