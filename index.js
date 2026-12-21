
require('dotenv').config({ quiet: true });

const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const session = require('express-session');

const dbPromise = require('./config/db');
const initializeDatabase = require('./database/initDatabase');
const seedSampleRecords = require('./database/seedSampleRecords');

// IMPORT ROUTES
const studentRoutes = require('./routes/studentRoutes');
const studentAuthRoutes = require('./routes/studentAuthRoutes');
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

    // ALLOW ONLY AUTHORIZED STAFF ROLES
    if (!['nurse', 'doctor', 'pharmacist'].includes(role)) {
        return res.status(403).send('Access denied. Invalid staff role.');
    }

    // DOCTOR CANNOT ACCESS NURSE DASHBOARD
    if (
        (req.path === '/' || req.path === '/index.html') &&
        role === 'doctor'
    ) {
        return res.redirect('/physician.html');
    }

    // NURSE CANNOT ACCESS DOCTOR DASHBOARD
    if (req.path === '/physician.html' && role === 'nurse') {
        return res.redirect('/index.html');
    }

    next();
});

// SERVE FRONTEND FILES
app.use(express.static(path.join(__dirname, 'public')));

// SYSTEM ARCHITECTURE PAGE
app.get('/architecture', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'architecture.html')
    );
});

// API ROUTES
app.use('/api/students', studentRoutes);
app.use('/api/student-auth', studentAuthRoutes);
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

// START SERVER AFTER DATABASE INITIALIZATION AND SEEDING
async function startServer() {
    try {
        if (!process.env.SESSION_SECRET) {
            throw new Error('SESSION_SECRET is missing.');
        }

        console.log('Connecting to database...');

        const db = await dbPromise;

        console.log('Database connection established.');

        // 1. CREATE TABLES AND RUN MIGRATIONS
        console.log('Initializing database and demo accounts...');

        await initializeDatabase();

        console.log('Database initialization completed.');

        // 2. INSERT MISSING SAMPLE RECORDS
        console.log('Starting sample record seeding...');

        await seedSampleRecords(db);

        console.log('Sample record seeding completed.');

        // 3. START EXPRESS SERVER
        const server = http.createServer(app);
        const io = new Server(server);

        // SHARE LOGIN SESSION WITH SOCKET.IO
        io.engine.use(sessionMiddleware);

        // ONLY AUTHENTICATED CLINIC STAFF CAN CONNECT
        io.use((socket, next) => {
            if (socket.request.session?.staff) {
                return next();
            }

            next(new Error('Unauthorized'));
        });

        // MAKE SOCKET.IO AVAILABLE TO API CONTROLLERS
        app.set('io', io);

        io.on('connection', (socket) => {
            console.log('Clinic staff connected to live queue updates.');

            socket.on('disconnect', () => {
                console.log('Clinic staff disconnected from live queue updates.');
            });
        });

        server.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error('======================================');
        console.error('SERVER STARTUP FAILED');
        console.error('======================================');
        console.error(error);

        process.exit(1);
    }
}

if (require.main === module) {
    startServer();
}

module.exports = app;
