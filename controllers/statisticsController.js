
const dbPromise = require('../config/db');

// GET MONTHLY CLINIC VISIT STATISTICS
exports.getMonthlyStatistics = async (req, res) => {
    try {
        const { month } = req.query;

        // CHECK MONTH FORMAT
        if (month && !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({
                message: 'Month must use YYYY-MM format.'
            });
        }

        const selectedMonth = month || new Date()
            .toISOString()
            .slice(0, 7);

        const db = await dbPromise;

        // COUNT COMPLETED QUEUE VISITS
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
        `, [selectedMonth]);

        res.status(200).json({
            message: 'Monthly clinic statistics retrieved successfully!',
            month: selectedMonth,
            statistics: {
                total_visits: statistics.total_visits,
                appointment_visits: statistics.appointment_visits || 0,
                walk_in_visits: statistics.walk_in_visits || 0
            }
        });

    } catch (error) {
        console.error('Statistics error:', error.message);

        res.status(500).json({
            message: 'Failed to retrieve monthly statistics.'
        });
    }
};
