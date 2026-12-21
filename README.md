🏥 School Clinic System

A web-based School Clinic Management System designed to streamline healthcare services within a school environment. The system helps manage student health records, appointment bookings, medical consultations, patient queues, and medicine inventory through a centralized platform.

⸻

📌 Project Overview

The School Clinic System is developed to improve the efficiency and organization of school clinic operations. It provides a digital platform where students can access clinic services while authorized healthcare personnel can manage appointments, consultations, patient queues, and medical records.

The system aims to reduce manual processes, improve communication between students and clinic personnel, and provide a more organized approach to managing school healthcare services.

🎯 Project Objectives

Digitize school clinic operations and daily transactions.
Provide convenient student registration and appointment booking.
Organize patient queues and consultation records.
Support healthcare personnel in managing clinic services.
Improve medicine and inventory management.
Provide role-based access to protect system information.


✨ Key Features

Student Management


Student registration and login.
Student dashboard.
Student profile management.
Appointment status monitoring.


Appointment Management


Online clinic appointment booking.
Appointment status updates.
Appointment management for authorized personnel.
Integration of approved appointments into the patient queue.


Patient Queue Management


Organized patient queue.
Automatic addition of approved appointments to the queue.
Queue monitoring and status updates.


Doctor Module


Doctor dashboard.
View assigned consultations.
Manage medical consultations.
Access relevant patient information.


Nurse Module


Nurse dashboard.
View patient and appointment information.
Monitor patient queues.
Assist in clinic operations.


Pharmacist Module


Pharmacist dashboard.
Access medicine management features.
Support medicine inventory monitoring.


Administration


Role-based access management.
Staff account management.
Centralized clinic system administration.


👥 User Roles

User Role	Responsibilities
Administrator	Manages system operations and user access.
Student	Registers, logs in, and books clinic appointments.
Doctor	Handles medical consultations.
Nurse	Monitors patients and assists with clinic operations.
Pharmacist	Handles medicine-related management.

🛠️ Technology Stack

Technology	Purpose
Node.js	JavaScript runtime environment
Express.js	Backend web application framework
SQLite	Database management
HTML5	Web page structure
CSS3	User interface styling
JavaScript	Frontend and backend functionality
Socket.IO	Real-time communication, where implemented
Git & GitHub	Version control and collaboration

📂 Project Structure

School-Clinic-System/
│
├── config/
│   └── Database configuration
│
├── controllers/
│   └── Application controllers
│
├── database/
│   └── Database initialization
│
├── middleware/
│   └── Authentication and authorization
│
├── models/
│   └── Data models
│
├── public/
│   ├── images/
│   ├── styles/
│   ├── scripts/
│   └── HTML pages
│
├── routes/
│   └── Application routes
│
├── tests/
│   └── Automated tests
│
├── .env.example
├── package.json
├── package-lock.json
└── server.js

Note: Folder descriptions are representative; retain the actual repository structure when documenting the final version.

⚙️ Installation and Setup

Prerequisites

Make sure the following are installed:

Node.js
npm (Node Package Manager)
Git
Visual Studio Code (recommended)


Step 1: Clone the Repository

git clone https://github.com/verosilmarkjoshua-rgb/School-Clinic-System.git

Step 2: Open the Project Directory

cd School-Clinic-System

Step 3: Install Dependencies

npm install

Step 4: Configure Environment Variables

If the project includes an .env.example file, create your local .env file and configure the required variables.

Never commit passwords, secret keys, or other sensitive credentials.

Step 5: Start the Application

Check the available scripts in package.json.

If the project uses the standard start script:

npm start

Step 6: Open the Application

Open your browser and visit the local address configured by the application, typically:

http://localhost:3000

The actual port depends on the server configuration.

🗄️ Database

The system uses SQLite for storing application data.

The database supports information related to:

User accounts and authentication.
Student records.
Appointment bookings.
Medical consultations.
Patient queue information.
Medicine records.


Database initialization is handled by the project’s database initialization process.

🔐 Security

The system incorporates security-related mechanisms such as:

Authentication and login validation.
Role-based access control.
Password hashing.
Protected application routes.
Input validation.


Users should only access features authorized for their assigned roles.

🧪 Testing

To execute the project’s automated tests, check the available test scripts in package.json.

For projects configured with an npm test script:

npm test

Testing helps verify application functionality and identify potential issues during development.

👩‍💻 Development Team and Contributors

This project is developed collaboratively. Each contributor participates in the development, improvement, testing, and documentation of the School Clinic System.

Contributions are maintained through Git and GitHub to preserve development history and support collaboration.

📄 License

This project is developed for academic and educational purposes.

🙏 Acknowledgment

We would like to acknowledge everyone who contributed to the planning, development, testing, and documentation of this project.

School Clinic System — Improving School Healthcare Through Technology.