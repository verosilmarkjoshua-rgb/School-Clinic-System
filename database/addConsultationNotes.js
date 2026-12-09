const fs = require('fs');
const dbPromise = require('../config/db');

async function updateDatabase() {
    try {
        const db = await dbPromise;

        const schema = fs.readFileSync(
            './database/schema.sql',
            'utf8'
        );

        await db.exec(schema);

        console.log('Database updated successfully!');
        console.log('Consultation notes table is ready.');

        await db.close();

    } catch (error) {
        console.error('Database update failed:', error.message);
    }
}

updateDatabase();