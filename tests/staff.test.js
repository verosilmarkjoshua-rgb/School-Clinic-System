require('dotenv').config({ quiet: true });
const request = require('supertest');
const app = require('../index');

describe('Clinic Staff API', () => {

    // TEST 1: Reject login when credentials are missing
    test('should reject login when email and password are missing', async () => {
        const response = await request(app)
            .post('/api/staff/login')
            .send({});

        expect(response.status).toBe(400);
        expect(response.body.message).toBe(
            'Email and password are required.'
        );
    });

    // TEST 2: Reject login with invalid credentials
    test('should reject login with invalid credentials', async () => {
        const response = await request(app)
            .post('/api/staff/login')
            .send({
                email: 'wrong@example.com',
                password: 'wrongpassword'
            });

        expect(response.status).toBe(401);
        expect(response.body.message).toBe(
            'Invalid email or password.'
        );
    });

    test('should login successfully with valid credentials', async () => {
    const response = await request(app)
        .post('/api/staff/login')
        .send({
            email: process.env.STAFF_EMAIL,
password: process.env.STAFF_PASSWORD
        });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
        'Staff login successful!'
    );
});
test('should block access to appointments without login', async () => {
    const response = await request(app)
        .get('/api/appointments');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
        'Please log in as clinic staff first.'
    );
});
test('should block access to patient queue without login', async () => {
    const response = await request(app)
        .get('/api/queue');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
        'Please log in as clinic staff first.'
    );
});
test('should block access to consultation notes without login', async () => {
    const response = await request(app)
        .get('/api/consultations');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
        'Please log in as clinic staff first.'
    );
});
test('should block access to medicine records without login', async () => {
    const response = await request(app)
        .get('/api/medicines');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
        'Please log in as clinic staff first.'
    );
});
test('should block access to monthly statistics without login', async () => {
    const response = await request(app)
        .get('/api/statistics/monthly');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
        'Please log in as clinic staff first.'
    );
});

});