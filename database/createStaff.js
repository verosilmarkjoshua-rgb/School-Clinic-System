require('dotenv').config();

const bcrypt = require('bcrypt');
const dbPromise = require('../config/db');

async function createStaff() {
    try {
        const db = await dbPromise;

        const firstName = process.env.STAFF_FIRST_NAME;
        const lastName = process.env.STAFF_LAST_NAME;
        const email = process.env.STAFF_EMAIL;
        const password = process.env.STAFF_PASSWORD;

        if (!firstName || !lastName || !email || !password) {
            throw new Error('Please configure all staff details in .env');
        }

        const existingStaff = await db.get(
            'SELECT id FROM clinic_staff WHERE email = ?',
            [email]
        );

        if (existingStaff) {
            console.log('Staff account already exists.');
            await db.close();
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.run(`
            INSERT INTO clinic_staff
            (first_name, last_name, email, password, role)
            VALUES (?, ?, ?, ?, ?)
        `, [firstName, lastName, email, hashedPassword, 'nurse']);

        console.log('Clinic staff account created successfully!');

        await db.close();

    } catch (error) {
        console.error('Staff setup failed:', error.message);
    }
}

createStaff();