
const dbPromise = require('../config/db');
const bcrypt = require('bcrypt');

// CLINIC STAFF LOGIN
exports.loginStaff = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required.'
            });
        }

        const db = await dbPromise;

        const staff = await db.get(
            'SELECT * FROM clinic_staff WHERE email = ?',
            [email.trim().toLowerCase()]
        );

        if (!staff) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            staff.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // SUPPORT OLD PHYSICIAN ACCOUNTS
        let staffRole = String(staff.role || '').toLowerCase();

        if (staffRole === 'physician') {
            staffRole = 'doctor';

            await db.run(
                'UPDATE clinic_staff SET role = ? WHERE id = ?',
                ['doctor', staff.id]
            );
        }

        const allowedRoles = ['nurse', 'doctor', 'pharmacist'];

        if (!allowedRoles.includes(staffRole)) {
            return res.status(403).json({
                message: 'This staff account has an invalid role.'
            });
        }

        // REGENERATE SESSION AFTER LOGIN
        req.session.regenerate((error) => {
            if (error) {
                console.error('Session regeneration error:', error.message);

                return res.status(500).json({
                    message: 'Unable to create login session.'
                });
            }

            req.session.staff = {
                id: staff.id,
                first_name: staff.first_name,
                last_name: staff.last_name,
                email: staff.email,
                role: staffRole
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error('Session save error:', saveError.message);

                    return res.status(500).json({
                        message: 'Unable to save login session.'
                    });
                }

                res.status(200).json({
                    message: 'Staff login successful!',
                    staff: req.session.staff
                });
            });
        });

    } catch (error) {
        console.error('Staff login error:', error.message);

        res.status(500).json({
            message: 'Staff login failed.'
        });
    }
};

// CLINIC STAFF LOGOUT
exports.logoutStaff = (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: 'Logout failed.'
            });
        }

        res.clearCookie('connect.sid');

        res.status(200).json({
            message: 'Staff logout successful!'
        });
    });
};

// GET LOGGED-IN STAFF INFORMATION
exports.getStaffSession = (req, res) => {
    if (!req.session || !req.session.staff) {
        return res.status(401).json({
            message: 'Please log in as clinic staff first.'
        });
    }

    res.status(200).json({
        staff: req.session.staff
    });
};
