
require('dotenv').config();

const bcrypt = require('bcrypt');
const dbPromise = require('../config/db');

async function createPhysician() {
    let db;

    try {
        db = await dbPromise;

        const firstName = process.env.PHYSICIAN_FIRST_NAME;
        const lastName = process.env.PHYSICIAN_LAST_NAME;
        const email = process.env.PHYSICIAN_EMAIL;
        const password = process.env.PHYSICIAN_PASSWORD;

        if (!firstName || !lastName || !email || !password) {
            throw new Error(
                'Please configure all physician details in .env'
            );
        }

        const existingStaff = await db.get(
            'SELECT id FROM clinic_staff WHERE email = ?',
            [email]
        );

        if (existingStaff) {
            console.log('A staff account with this email already exists.');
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
            'physician'
        ]);

        console.log('Physician account created successfully!');

    } catch (error) {
        console.error('Physician setup failed:', error.message);

    } finally {
        if (db) {
            await db.close();
        }
    }
}

createPhysician();
