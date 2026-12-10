
// CHECK IF CLINIC STAFF IS LOGGED IN
exports.requireClinicStaff = (req, res, next) => {
    if (!req.session || !req.session.staff) {
        return res.status(401).json({
            message: 'Please log in as clinic staff first.'
        });
    }

    next();
};

// CHECK ALLOWED STAFF ROLES
exports.requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.session || !req.session.staff) {
            return res.status(401).json({
                message: 'Please log in as clinic staff first.'
            });
        }

        const staffRole = String(
            req.session.staff.role || ''
        ).toLowerCase();

        if (!allowedRoles.includes(staffRole)) {
            return res.status(403).json({
                message: 'You do not have permission to access this feature.'
            });
        }

        next();
    };
};
