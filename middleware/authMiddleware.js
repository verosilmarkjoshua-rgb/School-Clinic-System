// CHECK IF CLINIC STAFF IS LOGGED IN
exports.requireClinicStaff = (req, res, next) => {

    if (!req.session || !req.session.staff) {
        return res.status(401).json({
            message: 'Please log in as clinic staff first.'
        });
    }

    next();
};