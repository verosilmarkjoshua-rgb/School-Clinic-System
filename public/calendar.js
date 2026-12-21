
document.addEventListener('DOMContentLoaded', () => {
    const calendarDays = document.getElementById('calendarDays');
    const calendarMonthYear = document.getElementById('calendarMonthYear');
    const selectedCalendarDate = document.getElementById('selectedCalendarDate');
    const calendarAppointmentList = document.getElementById('calendarAppointmentList');
    const selectedDateAppointmentCount = document.getElementById('selectedDateAppointmentCount');
    const calendarDoctorFilter = document.getElementById('calendarDoctorFilter');
    const calendarError = document.getElementById('calendarError');

    const previousButton = document.getElementById('calendarPrevious');
    const nextButton = document.getElementById('calendarNext');
    const todayButton = document.getElementById('calendarToday');

    if (!calendarDays || !calendarMonthYear) {
        return;
    }

    const today = new Date();

    let displayedYear = today.getFullYear();
    let displayedMonth = today.getMonth();
    let selectedDate = formatDate(today);
    let appointments = [];
    let doctors = [];

    const monthNames = [
        'January', 'February', 'March', 'April',
        'May', 'June', 'July', 'August',
        'September', 'October', 'November', 'December'
    ];

    const statusStyles = {
        pending: 'bg-amber-100 text-amber-800',
        approved: 'bg-green-100 text-green-800',
        completed: 'bg-blue-100 text-blue-800',
        rejected: 'bg-red-100 text-red-800',
        cancelled: 'bg-gray-100 text-gray-700'
    };

    // ==========================================
    // DATE HELPERS
    // ==========================================

    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    function formatDisplayDate(dateString) {
        const date = new Date(`${dateString}T00:00:00`);

        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    function formatTime(time) {
        if (!time) return 'Time not specified';

        const parts = String(time).split(':');
        const hours = Number(parts[0]);
        const minutes = parts[1] || '00';

        if (Number.isNaN(hours)) return time;

        const period = hours >= 12 ? 'PM' : 'AM';
        const displayHour = hours % 12 || 12;

        return `${displayHour}:${minutes} ${period}`;
    }

    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[character]);
    }

    function getStatusStyle(status) {
        const normalized = String(status || 'pending').toLowerCase();

        return statusStyles[normalized] ||
            'bg-gray-100 text-gray-700';
    }

    function showError(message) {
        calendarError.textContent = message;
        calendarError.classList.remove('hidden');
    }

    function clearError() {
        calendarError.textContent = '';
        calendarError.classList.add('hidden');
    }

    // ==========================================
    // LOAD DOCTORS
    // ==========================================

    async function loadDoctors() {
        try {
            const response = await fetch('/api/appointments/doctors');
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load doctors.');
            }

            doctors = data.doctors || [];

            calendarDoctorFilter.innerHTML =
                '<option value="">All Doctors</option>';

            doctors.forEach(doctor => {
                const option = document.createElement('option');

                option.value = doctor.id;
                option.textContent =
                    `${doctor.first_name} ${doctor.last_name}`;

                calendarDoctorFilter.appendChild(option);
            });

        } catch (error) {
            console.error('Load doctors error:', error);
            showError('Unable to load the doctor list.');
        }
    }

    // ==========================================
    // LOAD MONTHLY APPOINTMENTS
    // ==========================================

    async function loadAppointments() {
        clearError();

        calendarDays.innerHTML = `
            <div class="col-span-7 text-center py-10 text-gray-400">
                Loading appointments...
            </div>
        `;

        try {
            const params = new URLSearchParams({
                year: displayedYear,
                month: displayedMonth + 1
            });

            if (calendarDoctorFilter.value) {
                params.set('doctor_id', calendarDoctorFilter.value);
            }

            const response = await fetch(
                `/api/appointments/calendar?${params.toString()}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Failed to load calendar appointments.'
                );
            }

            appointments = data.appointments || [];

            renderCalendar();
            renderSelectedDateAppointments();

        } catch (error) {
            console.error('Calendar loading error:', error);

            calendarDays.innerHTML = `
                <div class="col-span-7 text-center py-10 text-red-500">
                    Failed to load calendar appointments.
                </div>
            `;

            calendarAppointmentList.innerHTML = `
                <div class="bg-red-50 border border-red-200 rounded-lg p-5 text-center text-red-600">
                    Unable to load appointments. Please try again.
                </div>
            `;

            showError(error.message);
        }
    }

    // ==========================================
    // RENDER MONTHLY CALENDAR
    // ==========================================

    function renderCalendar() {
        calendarMonthYear.textContent =
            `${monthNames[displayedMonth]} ${displayedYear}`;

        calendarDays.innerHTML = '';

        const firstDay = new Date(
            displayedYear,
            displayedMonth,
            1
        ).getDay();

        const daysInMonth = new Date(
            displayedYear,
            displayedMonth + 1,
            0
        ).getDate();

        const previousMonthDays = new Date(
            displayedYear,
            displayedMonth,
            0
        ).getDate();

        const totalCells = Math.ceil(
            (firstDay + daysInMonth) / 7
        ) * 7;

        for (let cell = 0; cell < totalCells; cell++) {
            let day;
            let cellDate;
            let isCurrentMonth = true;

            if (cell < firstDay) {
                day = previousMonthDays - firstDay + cell + 1;

                cellDate = new Date(
                    displayedYear,
                    displayedMonth - 1,
                    day
                );

                isCurrentMonth = false;

            } else if (cell >= firstDay + daysInMonth) {
                day = cell - firstDay - daysInMonth + 1;

                cellDate = new Date(
                    displayedYear,
                    displayedMonth + 1,
                    day
                );

                isCurrentMonth = false;

            } else {
                day = cell - firstDay + 1;

                cellDate = new Date(
                    displayedYear,
                    displayedMonth,
                    day
                );
            }

            const dateString = formatDate(cellDate);

            const dayAppointments = appointments.filter(
                appointment =>
                    appointment.appointment_date === dateString
            );

            const isToday = dateString === formatDate(new Date());
            const isSelected = dateString === selectedDate;

            const button = document.createElement('button');

            button.type = 'button';

            button.className = `
                min-h-24 sm:min-h-28 p-2 border-r border-b border-gray-200
                text-left transition hover:bg-blue-50
                ${!isCurrentMonth ? 'bg-gray-50 text-gray-400' : 'bg-white'}
                ${isSelected ? 'ring-2 ring-inset ring-amber-400 bg-amber-50' : ''}
            `;

            button.setAttribute(
                'aria-label',
                `${formatDisplayDate(dateString)}, ${dayAppointments.length} appointments`
            );

            button.setAttribute(
                'aria-pressed',
                String(isSelected)
            );

            let dayNumberClass = `
                inline-flex items-center justify-center w-8 h-8 rounded-full
                text-sm font-semibold
            `;

            if (isToday) {
                dayNumberClass += ' bg-green-500 text-white';
            } else if (isSelected) {
                dayNumberClass += ' bg-amber-400 text-blue-900';
            }

            const appointmentIndicator =
                dayAppointments.length > 0
                    ? `
                        <div class="mt-2">
                            <span class="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                                <span class="w-2 h-2 rounded-full bg-blue-600"></span>
                                ${dayAppointments.length}
                                <span class="hidden sm:inline">
                                    appointment${dayAppointments.length === 1 ? '' : 's'}
                                </span>
                            </span>
                        </div>
                    `
                    : '';

            button.innerHTML = `
                <span class="${dayNumberClass}">
                    ${day}
                </span>
                ${appointmentIndicator}
            `;

            button.addEventListener('click', () => {
                selectedDate = dateString;

                if (!isCurrentMonth) {
                    displayedYear = cellDate.getFullYear();
                    displayedMonth = cellDate.getMonth();

                    loadAppointments();
                } else {
                    renderCalendar();
                    renderSelectedDateAppointments();
                }
            });

            calendarDays.appendChild(button);
        }
    }

    // ==========================================
    // RENDER SELECTED DATE APPOINTMENTS
    // ==========================================

    function renderSelectedDateAppointments() {
        selectedCalendarDate.textContent =
            formatDisplayDate(selectedDate);

        const selectedAppointments = appointments.filter(
            appointment =>
                appointment.appointment_date === selectedDate
        );

        selectedDateAppointmentCount.textContent =
            `${selectedAppointments.length} appointment${selectedAppointments.length === 1 ? '' : 's'}`;

        if (selectedAppointments.length === 0) {
            calendarAppointmentList.innerHTML = `
                <div class="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
                    <p class="font-semibold text-gray-600">
                        No appointments scheduled
                    </p>
                    <p class="text-sm text-gray-400 mt-1">
                        There are no appointments for this date.
                    </p>
                </div>
            `;

            return;
        }

        calendarAppointmentList.innerHTML =
            selectedAppointments.map(appointment => {
                const studentName = [
                    appointment.first_name,
                    appointment.last_name
                ].filter(Boolean).join(' ');

                const doctorName = appointment.doctor_first_name
                    ? `${appointment.doctor_first_name} ${appointment.doctor_last_name}`
                    : 'Not assigned';

                const status = String(
                    appointment.status || 'pending'
                ).toLowerCase();

                return `
                    <div class="border border-gray-200 rounded-xl p-5 hover:shadow-md transition bg-white">

                        <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">

                            <div class="min-w-0">

                                <div class="flex items-center gap-2 flex-wrap">
                                    <h4 class="font-bold text-gray-800 text-lg">
                                        ${escapeHTML(studentName || 'Unknown Student')}
                                    </h4>

                                    <span class="text-xs px-2 py-1 rounded-full font-semibold ${getStatusStyle(status)}">
                                        ${escapeHTML(status.toUpperCase())}
                                    </span>
                                </div>

                                <p class="text-sm text-gray-500 mt-1">
                                    Student ID:
                                    ${escapeHTML(appointment.school_student_id || 'N/A')}
                                </p>

                                <p class="text-sm text-gray-700 mt-3">
                                    <strong>Reason:</strong>
                                    ${escapeHTML(appointment.reason)}
                                </p>

                                <p class="text-sm text-gray-600 mt-2">
                                    <strong>Doctor:</strong>
                                    ${escapeHTML(doctorName)}
                                </p>

                            </div>

                            <div class="sm:text-right shrink-0">
                                <p class="text-blue-700 font-bold">
                                    ${escapeHTML(formatTime(appointment.appointment_time))}
                                </p>

                                <p class="text-xs text-gray-400 mt-1">
                                    Appointment #${escapeHTML(appointment.id)}
                                </p>
                            </div>

                        </div>

                    </div>
                `;
            }).join('');
    }

    // ==========================================
    // CALENDAR NAVIGATION
    // ==========================================

    previousButton.addEventListener('click', () => {
        displayedMonth--;

        if (displayedMonth < 0) {
            displayedMonth = 11;
            displayedYear--;
        }

        selectedDate = formatDate(
            new Date(displayedYear, displayedMonth, 1)
        );

        loadAppointments();
    });

    nextButton.addEventListener('click', () => {
        displayedMonth++;

        if (displayedMonth > 11) {
            displayedMonth = 0;
            displayedYear++;
        }

        selectedDate = formatDate(
            new Date(displayedYear, displayedMonth, 1)
        );

        loadAppointments();
    });

    todayButton.addEventListener('click', () => {
        const currentDate = new Date();

        displayedYear = currentDate.getFullYear();
        displayedMonth = currentDate.getMonth();
        selectedDate = formatDate(currentDate);

        loadAppointments();
    });

    // ==========================================
    // DOCTOR FILTER
    // ==========================================

    calendarDoctorFilter.addEventListener('change', () => {
        loadAppointments();
    });

    // ==========================================
    // INITIALIZE CALENDAR
    // ==========================================

    async function initializeCalendar() {
        await loadDoctors();
        await loadAppointments();
    }

    initializeCalendar();

    // ==========================================
    // SOCKET.IO LIVE REFRESH
    // ==========================================

    if (typeof io === 'function') {
        const socket = io();

        socket.on('appointmentUpdated', () => {
            loadAppointments();
        });
    }
});
