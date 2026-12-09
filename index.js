
const express = require('express');
const dbPromise = require('./config/db');
require('dotenv').config();

const studentRoutes = require('./routes/studentRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const queueRoutes = require('./routes/queueRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// MIDDLEWARE
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API ROUTES
app.use('/api/students', studentRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/queue', queueRoutes);

// HOME ROUTE
app.get('/', (req, res) => {
    res.send('School Clinic Appointment and Patient Queue System is running!');
});

// TEST DATABASE CONNECTION
app.get('/test-db', async (req, res) => {
    try {
        const db = await dbPromise;
        const result = await db.get(
            "SELECT datetime('now') AS serverTime"
        );

        res.json({
            message: 'SQLite database connected successfully!',
            serverTime: result.serverTime
        });
    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Database connection failed.'
        });
    }
});

// START SERVER
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}

module.exports = app;
