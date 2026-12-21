
require('dotenv').config();

const bcrypt = require('bcrypt');
const dbPromise = require('../config/db');

async function createPharmacist() {
    let db;

    try {
        db = await dbPromise;

        const firstName = process.env.PHARMACIST_FIRST_NAME;
        const lastName = process.env.PHARMACIST_LAST_NAME;
        const email = process.env.PHARMACIST_EMAIL;
        const password = process.env.PHARMACIST_PASSWORD;

        if (!firstName || !lastName || !email || !password) {
            throw new Error(
                'Please configure all pharmacist details in .env'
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
            'pharmacist'
        ]);

        console.log('Pharmacist account created successfully!');

    } catch (error) {
        console.error('Pharmacist setup failed:', error.message);

    } finally {
        if (db) {
            await db.close();
        }
    }
}

createPharmacist();
