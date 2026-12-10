
const express = require('express');
const session = require('express-session');
const dbPromise = require('./config/db');
require('dotenv').config({ quiet: true });

// IMPORT ROUTES
const studentRoutes = require('./routes/studentRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const queueRoutes = require('./routes/queueRoutes');
const staffRoutes = require('./routes/staffRoutes');
const consultationRoutes = require('./routes/consultationRoutes');
const medicineRoutes = require('./routes/medicineRoutes');
const statisticsRoutes = require('./routes/statisticsRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// MIDDLEWARE
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// SESSION MIDDLEWARE
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60
    }
}));

// PROTECT THE DASHBOARD

// PROTECT DASHBOARD AND CLINIC STAFF PAGES
const protectedPages = [
    '/',
    '/index.html',
    '/appointments.html',
    '/queue.html',
    '/consultations.html',
    '/medicines.html',
    '/statistics.html'
];

app.use((req, res, next) => {
    if (protectedPages.includes(req.path)) {
        if (!req.session || !req.session.staff) {
            return res.redirect('/login.html');
        }
    }

    next();
});


// SERVE FRONTEND FILES
app.use(express.static('public'));

// API ROUTES
app.use('/api/students', studentRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/statistics', statisticsRoutes);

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
