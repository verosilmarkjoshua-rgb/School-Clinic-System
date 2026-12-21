
require('dotenv').config();

const bcrypt = require('bcrypt');
const dbPromise = require('../config/db');

async function createDoctor() {
    let db;

    try {
        db = await dbPromise;

        const firstName = process.env.PHYSICIAN_FIRST_NAME;
        const lastName = process.env.PHYSICIAN_LAST_NAME;
        const email = process.env.PHYSICIAN_EMAIL;
        const password = process.env.PHYSICIAN_PASSWORD;

        if (!firstName || !lastName || !email || !password) {
            throw new Error(
                'Please configure all doctor details in .env'
            );
        }

        const existingStaff = await db.get(
            'SELECT id, role FROM clinic_staff WHERE email = ?',
            [email]
        );

        if (existingStaff) {
            if (existingStaff.role === 'physician') {
                await db.run(
                    'UPDATE clinic_staff SET role = ? WHERE id = ?',
                    ['doctor', existingStaff.id]
                );

                console.log('Existing physician account renamed to doctor.');
            } else {
                console.log('A staff account with this email already exists.');
            }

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
            'doctor'
        ]);

        console.log('Doctor account created successfully!');

    } catch (error) {
        console.error('Doctor setup failed:', error.message);

    } finally {
        if (db) {
            await db.close();
        }
    }
}

createDoctor();
