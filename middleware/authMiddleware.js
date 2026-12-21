
// ==========================================
// ROLE NORMALIZATION
// ==========================================

function normalizeRole(role) {
    const normalizedRole = String(role || '')
        .trim()
        .toLowerCase();

    // Support older physician accounts
    if (normalizedRole === 'physician') {
        return 'doctor';
    }

    return normalizedRole;
}


// ==========================================
// CHECK IF CLINIC STAFF IS LOGGED IN
// ==========================================

exports.requireClinicStaff = (req, res, next) => {

    if (!req.session || !req.session.staff) {
        return res.status(401).json({
            message: 'Please log in as clinic staff first.'
        });
    }

    next();
};


// ==========================================
// CHECK ALLOWED STAFF ROLES
// ==========================================

exports.requireRole = (...allowedRoles) => {

    const normalizedAllowedRoles = allowedRoles
        .map(normalizeRole)
        .filter(Boolean);

    return (req, res, next) => {

        // CHECK STAFF SESSION
        if (!req.session || !req.session.staff) {
            return res.status(401).json({
                message: 'Please log in as clinic staff first.'
            });
        }

        // GET LOGGED-IN STAFF ROLE
        const staffRole = normalizeRole(
            req.session.staff.role
        );

        // CHECK VALID STAFF ROLE
        const validRoles = [
            'nurse',
            'doctor',
            'pharmacist'
        ];

        if (!validRoles.includes(staffRole)) {
            return res.status(403).json({
                message: 'Your staff account does not have a valid role.'
            });
        }

        // CHECK AUTHORIZED ROLE
        if (!normalizedAllowedRoles.includes(staffRole)) {
            return res.status(403).json({
                message: 'You do not have permission to access this feature.'
            });
        }

        next();
    };
};


// ==========================================
// CHECK IF STUDENT IS LOGGED IN
// ==========================================

exports.requireStudent = (req, res, next) => {

    if (!req.session || !req.session.student) {
        return res.status(401).json({
            message: 'Please log in as a student first.'
        });
    }

    next();
};
