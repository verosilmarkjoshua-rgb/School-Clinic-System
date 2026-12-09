
const dbPromise = require('./db');

async function checkTables() {
    try {
        const db = await dbPromise;

        const tables = await db.all(`
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%'
        `);

        console.log('Database tables:');
        console.log(tables);

        await db.close();
    } catch (error) {
        console.error('Error:', error.message);
    }
}

checkTables();
