require('dotenv').config({ quiet: true });

const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const session = require('express-session');
const dbPromise = require('./config/db');
const initializeDatabase = require('./database/initDatabase');

// IMPORT ROUTES
const studentRoutes = require('./routes/studentRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const queueRoutes = require('./routes/queueRoutes');
const staffRoutes = require('./routes/staffRoutes');
const consultationRoutes = require('./routes/consultationRoutes');
const medicineRoutes = require('./routes/medicineRoutes');
const statisticsRoutes = require('./routes/statisticsRoutes');

const app = express();
app.set('trust proxy', 1);

const PORT = process.env.PORT || 3000;

// MIDDLEWARE
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// SESSION MIDDLEWARE
const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60
    }
});

app.use(sessionMiddleware);

// PROTECT DASHBOARD AND CLINIC STAFF PAGES
const protectedPages = [
    '/',
    '/index.html',
    '/physician.html',
    '/appointments.html',
    '/queue.html',
    '/consultations.html',
    '/medicines.html',
    '/statistics.html',
    '/architecture'
];

app.use((req, res, next) => {
    if (!protectedPages.includes(req.path)) {
        return next();
    }

    if (!req.session || !req.session.staff) {
        return res.redirect('/login.html');
    }

    const role = String(req.session.staff.role || '').toLowerCase();

    if (
        role !== 'nurse' &&
        role !== 'doctor' &&
        role !== 'pharmacist'
    ) {
        return res.status(403).send('Access denied. Invalid staff role.');
    }

    // PHYSICIAN CANNOT ACCESS NURSE DASHBOARD
    if (
        (req.path === '/' || req.path === '/index.html') &&
        role === 'doctor'
    ) {
        return res.redirect('/physician.html');
    }

    if (req.path === '/physician.html' && role === 'nurse') {
        return res.redirect('/index.html');
    }

    // NURSE CANNOT ACCESS PHYSICIAN DASHBOARD
    if (req.path === '/physician.html' && role === 'nurse') {
        return res.redirect('/index.html');
    }

    next();
});

// SERVE FRONTEND FILES
app.use(express.static('public'));

// SYSTEM ARCHITECTURE PAGE
app.get('/architecture', (req, res) => {
    res.sendFile(
        require('path').join(__dirname, 'public', 'architecture.html')
    );
});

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

// START SERVER AFTER DATABASE INITIALIZATION
async function startServer() {
    try {
        await initializeDatabase();

        const server = http.createServer(app);
        const io = new Server(server);

        // Share the existing login session with Socket.IO
        io.engine.use(sessionMiddleware);

        // Only logged-in clinic staff can connect
        io.use((socket, next) => {
            if (socket.request.session?.staff) {
                return next();
            }

            next(new Error('Unauthorized'));
        });

        // Make Socket.IO available to API controllers
        app.set('io', io);

        io.on('connection', (socket) => {
            console.log('Clinic staff connected to live queue updates.');

            socket.on('disconnect', () => {
                console.log('Clinic staff disconnected from live queue updates.');
            });
        });

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
}

if (require.main === module) {
    startServer();
}

module.exports = app;