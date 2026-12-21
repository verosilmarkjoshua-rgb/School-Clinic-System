# MediQueue – School Clinic Appointment and Patient Queue Management System

A web-based school clinic management system designed to help students book appointments and allow clinic personnel to manage patient queues, consultations, and medicine dispensing.

**Live Application:** https://school-clinic-system-dqgz.onrender.com

**GitHub Repository:** https://github.com/verosilmarkjoshua-rgb/School-Clinic-System

---

## 1. Project Overview

### Problem Statement

School clinics may experience difficulties managing student appointments, patient queues, consultation records, and medicine dispensing through manual processes. These processes can result in delays, disorganized records, and difficulties monitoring student clinic visits.

MediQueue provides a centralized web-based system that helps organize clinic operations and improve communication between students and clinic personnel.

### Objectives

The project aims to:

- Provide students with an online appointment booking system.
- Organize and monitor the clinic's patient queue.
- Allow clinic personnel to manage appointments and patient visits.
- Provide doctors with access to consultation records.
- Help pharmacists manage medicine dispensing.
- Improve the organization and accessibility of clinic information.

### Intended Users

| User | Description |
|---|---|
| Student | Registers and books clinic appointments. |
| Nurse | Manages appointments and monitors the patient queue. |
| Doctor | Handles consultations and records consultation information. |
| Pharmacist | Manages medicine dispensing. |

---

## 2. Features

### Student Features
- Student registration.
- Online appointment booking.
- Appointment reference generation.
- Appointment status checking.

### Nurse Features
- Nurse dashboard.
- Appointment management.
- Patient queue management.
- Walk-in patient registration.
- Calendar-based appointment management.
- Student record management.

### Doctor Features
- Doctor dashboard.
- Viewing appointments.
- Managing availability.
- Viewing patient information.
- Recording consultation information.
- Updating patient queue status.

### Pharmacist Features
- Pharmacist dashboard.
- Viewing medicine dispensing records.
- Recording dispensed medicines.

### General System Features
- Role-based access.
- Session-based authentication.
- Password hashing using bcrypt.
- Real-time communication using Socket.IO.
- SQLite database storage.
- Responsive web interface.

### Screenshots

The following screenshots should be added to the repository under `docs/screenshots/`.

| Feature | Screenshot File |
|---|---|
| Student Dashboard | `student-dashboard.png` |
| Appointment Booking | `appointment-booking.png` |
| Nurse Dashboard | `nurse-dashboard.png` |
| Patient Queue | `patient-queue.png` |
| Doctor Dashboard | `doctor-dashboard.png` |
| Pharmacist Dashboard | `pharmacist-dashboard.png` |

---

## 3. Technology Stack

| Category | Technology |
|---|---|
| Programming Language | JavaScript |
| Runtime Environment | Node.js 22.17.0 |
| Backend Framework | Express.js 5.3.0 |
| Database | SQLite |
| Database Libraries | sqlite3, sqlite |
| Frontend | HTML, CSS, JavaScript |
| CSS Framework | Tailwind CSS |
| Real-Time Communication | Socket.IO |
| Authentication | Express Session, bcrypt |
| Input Validation | express-validator |
| Security | Helmet, express-rate-limit |
| Testing Framework | Node.js built-in test runner (`node:test`) |
| API Testing | Supertest |
| Hosting Platform | Render |

---

## 4. System Architecture

MediQueue follows a client-server architecture.

The frontend provides the user interface for students and clinic personnel. The backend uses Node.js and Express.js to process requests, enforce authentication, and communicate with the SQLite database.

Socket.IO supports real-time communication between connected clinic staff.

### Main Components

1. **Frontend Layer** – Displays dashboards, forms, appointment calendars, and other system interfaces.
2. **Backend Layer** – Processes requests and applies the system's business logic.
3. **Database Layer** – Stores student, staff, appointment, queue, consultation, and medicine information.
4. **Real-Time Communication Layer** – Uses Socket.IO for real-time queue updates.

### Architecture Documentation

The architecture documentation is available at:

`docs/architecture.html`

---

## 5. Course Topics Map

| Course Topic | Application in MediQueue | File / Function |
|---|---|---|
| Variables | Stores application values and configuration. | `index.js`, controllers |
| Functions | Handles registration, authentication, appointments, and queue operations. | `controllers/` |
| Conditional Statements | Checks required fields, account roles, and appointment status. | `controllers/`, `middleware/authMiddleware.js` |
| Loops | Processes lists and collections of records. | Controllers and frontend JavaScript |
| Arrays | Stores allowed statuses and collections of data. | `controllers/appointmentController.js`, `controllers/queueController.js` |
| Objects | Represents student, staff, appointment, and queue data. | Controllers |
| Asynchronous Programming | Handles database queries and HTTP operations. | Controllers and `config/db.js` |
| Modules | Separates application code into reusable files. | `routes/`, `controllers/`, `middleware/` |
| REST API | Handles frontend and backend communication. | `routes/` |
| Database Operations | Creates, retrieves, updates, and deletes records. | `config/db.js`, `database/initDatabase.js` |
| Event-Driven Programming | Handles real-time queue notifications. | `index.js`, Socket.IO |

---

## 6. RESTful API Documentation

The following endpoints are registered in the application.

### Student API

Base URL: `/api/students`

| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| POST | `/api/students` | Register a student. | `student_id`, `first_name`, `last_name`, `email`, `course`, `year_level` |
| GET | `/api/students` | Retrieve all students. | None |
| PUT | `/api/students/:id` | Update student information. | Student fields |
| DELETE | `/api/students/:id` | Delete a student. | None |

### Staff API

Base URL: `/api/staff`

| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| POST | `/api/staff/login` | Staff login. | `email`, `password` |
| GET | `/api/staff/session` | Retrieve logged-in staff information. | None |
| POST | `/api/staff/logout` | Log out staff. | None |

### Appointment API

Base URL: `/api/appointments`

| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| POST | `/api/appointments/student-booking` | Book an appointment as a student. | `student_id`, `email`, `appointment_date`, `appointment_time`, `reason` |
| POST | `/api/appointments/student-status` | Check appointment status. | `student_id`, `email`, `appointment_reference` |
| GET | `/api/appointments` | Retrieve appointments. | None |
| POST | `/api/appointments` | Create an appointment as a nurse. | `student_id`, `appointment_date`, `appointment_time`, `reason` |
| PUT | `/api/appointments/:id` | Update an appointment. | Appointment fields and status |
| DELETE | `/api/appointments/:id` | Delete an appointment. | None |

### Queue API

Base URL: `/api/queue`

| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| GET | `/api/queue` | Retrieve patient queue. | None |
| GET | `/api/queue/current` | Retrieve current queue status. | None |
| POST | `/api/queue/walk-in` | Add a walk-in patient. | `student_id` |
| PUT | `/api/queue/:id/status` | Update queue status. | `status` |

### Consultation API

Base URL: `/api/consultations`

| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| POST | `/api/consultations` | Create a consultation note. | `student_id`, `appointment_id`, `notes` |
| GET | `/api/consultations` | Retrieve consultation notes. | None |

### Medicine API

Base URL: `/api/medicines`

| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| POST | `/api/medicines` | Record dispensed medicine. | `student_id`, `medicine_name`, `quantity`, `dosage`, `instructions` |
| GET | `/api/medicines` | Retrieve dispensing records. | None |

### Statistics API

Base URL: `/api/statistics`

| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| GET | `/api/statistics/monthly` | Retrieve monthly statistics. | None |

### Sample API Response

Example successful student registration response:

```json
{
  "message": "Student created successfully!",
  "id": 1
}
```

Example successful appointment booking response:

```json
{
  "message": "Appointment booked successfully!",
  "appointment_id": 1,
  "appointment_reference": "APT-2026-AB12CD34"
}
```

Example unsuccessful response:

```json
{
  "message": "Student not found."
}
```

**Note:** API access depends on the authentication middleware and the role assigned to the user. Public student booking and appointment status routes do not require clinic staff authentication.

---

## 7. External APIs and Services

MediQueue uses Socket.IO for real-time communication within the application.

| API / Service | Link | Purpose | API Key Required |
|---|---|---|---|
| Socket.IO | https://socket.io/ | Real-time communication and queue updates. | No |
| Resend | https://resend.com/ | Email service package is included as a dependency. | Yes, if configured and used |

**External API Integration Status:** No confirmed third-party external API integration is documented in the current application workflow.

### Payment Integration

No payment provider is currently integrated into MediQueue.

---

## 8. Installation and Running the Application

### Prerequisites

Install the following:

- Node.js 22 or later.
- npm.
- Git.
- Visual Studio Code or another code editor.

### Clone the Repository

```bash
git clone https://github.com/verosilmarkjoshua-rgb/School-Clinic-System.git
```

Navigate to the project folder:

```bash
cd School-Clinic-System
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env` file in the root directory.

Configure the environment variables required by the application.

### Run the Application

Start the application:

```bash
npm start
```

For development mode:

```bash
npm run dev
```

Open the local application using the port displayed in the terminal.

---

## 9. Environment Variables

The application uses environment variables for server configuration, database configuration, session security, and staff account initialization.

| Variable | Description |
|---|---|
| `PORT` | Port used by the Express server. |
| `NODE_ENV` | Application environment, such as development or production. |
| `SESSION_SECRET` | Secret used to protect session data. |
| `DATABASE_PATH` | SQLite database file location. |
| `STAFF_FIRST_NAME` | Initial nurse account first name. |
| `STAFF_LAST_NAME` | Initial nurse account last name. |
| `STAFF_EMAIL` | Initial nurse account email. |
| `STAFF_PASSWORD` | Initial nurse account password. |
| `PHYSICIAN_FIRST_NAME` | Initial doctor account first name. |
| `PHYSICIAN_LAST_NAME` | Initial doctor account last name. |
| `PHYSICIAN_EMAIL` | Initial doctor account email. |
| `PHYSICIAN_PASSWORD` | Initial doctor account password. |

**Security Reminder:** Never commit actual passwords, API keys, or session secrets to GitHub. Use placeholder values in `.env.example`.

---

## 10. Database Setup and Sample Data

MediQueue uses SQLite as its database.

The database stores information related to students, clinic staff, appointments, patient queues, consultations, and medicine dispensing.

### Main Database Tables

| Table | Description |
|---|---|
| `students` | Stores student information. |
| `clinic_staff` | Stores clinic personnel accounts. |
| `appointments` | Stores student appointment records. |
| `patient_queue` | Stores patient queue information. |
| `consultation_notes` | Stores consultation records. |
| `medicine_dispensing` | Stores medicine dispensing records. |

### Database Initialization

The database is initialized through:

`database/initDatabase.js`

The database connection and migration logic are handled through:

`config/db.js`

### Database Diagram

The database schema is defined in `database/initDatabase.js`.

Add the exported ERD image to:

`docs/screenshots/database-erd.png`

### Sample Data Counts

The exact counts must be obtained from the deployed or local database. They should not be estimated.

| Record Type | Number of Records |
|---|---:|
| Student Accounts | Verify from database |
| Nurse Accounts | Verify from database |
| Doctor Accounts | Verify from database |
| Pharmacist Accounts | Verify from database |
| Appointments | Verify from database |
| Patient Queue Records | Verify from database |
| Consultation Records | Verify from database |
| Medicine Dispensing Records | Verify from database |

### Seed Script

The current documented package scripts do not include a verified `npm run seed` command. Database initialization is performed by the application startup process.

### Test Accounts

Use only designated demonstration accounts for testing. Do not publish real user credentials or passwords in this document.

---

## 11. Testing

MediQueue uses the Node.js built-in test runner (`node:test`) and Node.js assertion module (`node:assert`).

### Running Tests

Execute:

```bash
npm test
```

### Test Coverage

The current recorded test suite covers:

- Staff-related functionality.
- Appointment booking.
- Queue database schema.
- Student-related functionality.

### Test Results

The latest recorded test execution produced the following results:

| Test Result | Count |
|---|---:|
| Total Tests | 17 |
| Passed | 17 |
| Failed | 0 |
| Test Suites | 4 |

**Overall Result:** All 17 recorded tests passed.

Test results:

`docs/test-results-new.txt`

Test execution screenshot:

`docs/screenshots/test-results.png`

---

## 12. Deployment

### Hosting Platform

Render

### Live Application

https://school-clinic-system-dqgz.onrender.com

### Deployment Procedure

1. Push the latest project changes to GitHub.
2. Open Render and create a new Web Service.
3. Connect the School-Clinic-System GitHub repository.
4. Configure the required environment variables.
5. Set the build command to install the project dependencies.
6. Set the start command to `npm start`.
7. Deploy the application.
8. Open the generated Render URL.
9. Verify login, appointment booking, queue operations, and database connectivity.

### Deployment Considerations

- Configure environment variables securely.
- Ensure the SQLite database is stored in a persistent location.
- Verify that the hosting configuration supports persistent database storage.
- Test authentication and database operations after deployment.

### Free-Tier Considerations

Render free services may have usage and availability limitations. Verify the current plan restrictions and persistent-storage configuration in the Render dashboard.

---

## 13. AI Slop vs. Engineered Implementation

This section compares the initial AI-generated implementation with the refined and tested implementation of MediQueue.

### Comparison

| Criteria | Initial Version | Engineered Version |
|---|---|---|
| User Interface | Insert initial screenshot and observations. | Insert final screenshot and observations. |
| Navigation | Insert initial navigation screenshot. | Insert improved navigation screenshot. |
| Appointment Management | Describe initial limitations. | Describe implemented appointment management. |
| Patient Queue | Describe initial limitations. | Describe queue management and real-time updates. |
| Responsiveness | Insert initial mobile screenshot. | Insert final mobile screenshot. |
| Validation | Describe initial validation behavior. | Describe implemented validation and error handling. |
| Error Handling | Describe initial error handling. | Describe improved error responses. |
| Testing | Insert initial test evidence if available. | Insert final test results. |

### Required Visual Comparisons

Include:

- Desktop interface before and after improvements.
- Mobile interface before and after improvements.
- At least one important feature workflow before and after improvements.

The comparison should explain the actual changes made, the problems corrected, and how the final system was tested.

---

## 14. AI Usage Disclosure

AI tools were used as development assistance during the creation and improvement of MediQueue.

### AI Assistance

| AI Tool | Purpose |
|---|---|
| ChatGPT | Assistance with code explanations, debugging, development planning, and documentation. |
| GitHub Copilot | Include if used by the development team; document its actual contributions. |

AI-generated suggestions were reviewed, tested, and adjusted to meet the system's requirements.

The development team remains responsible for the implementation, testing, and final system behavior.

---

## 15. Contributors

| Name | GitHub Username | Role / Contribution |
|---|---|---|
| Mark Joshua Verosil | [verosilmarkjoshua-rgb](https://github.com/verosilmarkjoshua-rgb) | Backend and Frontend |
| Jay-Anne Bautista | [misxAnnex](https://github.com/misxAnnex) | User Interface |
| Ashley Caburnay | [ashleycaburnay](https://github.com/ashleycaburnay) | User Interface |

---

## 16. License

MediQueue was developed for academic purposes as part of a school project.

No separate open-source license has been specified for this repository.
