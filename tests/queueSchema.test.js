const dbPromise = require('../config/db');

describe('Patient queue database schema', () => {
    test('supports queue and statistics queries on the migrated table', async () => {
        const db = await dbPromise;

        const queue = await db.all(`
            SELECT patient_queue.queue_type, patient_queue.student_id
            FROM patient_queue
            WHERE patient_queue.queue_type = 'walk-in'
        `);

        const statistics = await db.get(`
            SELECT
                COUNT(*) AS total_visits,
                SUM(CASE
                    WHEN queue_type = 'appointment' THEN 1
                    ELSE 0
                END) AS appointment_visits,
                SUM(CASE
                    WHEN queue_type = 'walk-in' THEN 1
                    ELSE 0
                END) AS walk_in_visits
            FROM patient_queue
            WHERE status = 'completed'
                AND strftime('%Y-%m', created_at) = ?
        `, ['2026-12']);

        expect(Array.isArray(queue)).toBe(true);
        expect(statistics.total_visits).toBeDefined();
    });
});
