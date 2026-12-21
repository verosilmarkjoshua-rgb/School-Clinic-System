
document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // ELEMENTS
    // ==========================================

    const calendarDays = document.getElementById('doctorCalendarDays');
    const calendarMonthYear = document.getElementById('doctorCalendarMonthYear');
    const selectedDateElement = document.getElementById('doctorSelectedDate');
    const appointmentList = document.getElementById('doctorAppointmentList');
    const appointmentCount = document.getElementById('doctorAppointmentCount');

    const calendarError = document.getElementById('doctorCalendarError');

    const previousButton = document.getElementById('doctorCalendarPrevious');
    const nextButton = document.getElementById('doctorCalendarNext');
    const todayButton = document.getElementById('doctorCalendarToday');

    const availabilityForm = document.getElementById('doctorAvailabilityForm');
    const availabilityList = document.getElementById('doctorAvailabilityList');
    const availabilityMessage = document.getElementById('availabilityFormMessage');
    const availabilityError = document.getElementById('availabilityError');
    const addAvailabilityButton = document.getElementById('addAvailabilityButton');

    if (!calendarDays || !availabilityForm) {
        return;
    }

    // ==========================================
    // CALENDAR STATE
    // ==========================================

    const today = new Date();

    let displayedYear = today.getFullYear();
    let displayedMonth = today.getMonth();
    let selectedDate = formatDate(today);

    let appointments = [];
    let availability = [];

    const monthNames = [
        'January', 'February', 'March', 'April',
        'May', 'June', 'July', 'August',
        'September', 'October', 'November', 'December'
    ];

    const dayNames = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday'
    ];

    const statusStyles = {
        pending: 'bg-amber-100 text-amber-800',
        approved: 'bg-green-100 text-green-800',
        completed: 'bg-blue-100 text-blue-800',
        rejected: 'bg-red-100 text-red-800',
        cancelled: 'bg-gray-100 text-gray-700'
    };

    // ==========================================
    // HELPERS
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

    function showError(element, message) {
        element.textContent = message;
        element.classList.remove('hidden');
    }

    function clearError(element) {
        element.textContent = '';
        element.classList.add('hidden');
    }

    function showAvailabilityMessage(message, success = true) {
        availabilityMessage.textContent = message;

        availabilityMessage.className = success
            ? 'mt-4 text-sm font-medium text-green-700'
            : 'mt-4 text-sm font-medium text-red-700';
    }

    function getStatusStyle(status) {
        const normalized = String(status || 'pending').toLowerCase();

        return statusStyles[normalized] ||
            'bg-gray-100 text-gray-700';
    }

    // ==========================================
    // LOAD DOCTOR APPOINTMENTS
    // ==========================================

    async function loadAppointments() {
        clearError(calendarError);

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

            const response = await fetch(
                `/api/appointments/calendar?${params.toString()}`,
                {
                    credentials: 'same-origin'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Failed to load appointments.'
                );
            }

            appointments = data.appointments || [];

            renderCalendar();
            renderSelectedDateAppointments();

        } catch (error) {
            console.error('Doctor appointments error:', error);

            calendarDays.innerHTML = `
                <div class="col-span-7 text-center py-10 text-red-500">
                    Failed to load appointments.
                </div>
            `;

            appointmentList.innerHTML = `
                <div class="bg-red-50 border border-red-200 rounded-lg p-5 text-center text-red-600">
                    Unable to load your appointments.
                </div>
            `;

            showError(calendarError, error.message);
        }
    }

    // ==========================================
    // RENDER CALENDAR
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

            const indicator = dayAppointments.length > 0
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
                ${indicator}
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
    // DISPLAY SELECTED DATE APPOINTMENTS
    // ==========================================

    function renderSelectedDateAppointments() {
        selectedDateElement.textContent =
            formatDisplayDate(selectedDate);

        const selectedAppointments = appointments.filter(
            appointment =>
                appointment.appointment_date === selectedDate
        );

        appointmentCount.textContent =
            `${selectedAppointments.length} appointment${selectedAppointments.length === 1 ? '' : 's'}`;

        if (selectedAppointments.length === 0) {
            appointmentList.innerHTML = `
                <div class="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
                    <p class="font-semibold text-gray-600">
                        No appointments scheduled
                    </p>

                    <p class="text-sm text-gray-400 mt-1">
                        You have no appointments for this date.
                    </p>
                </div>
            `;

            return;
        }

        appointmentList.innerHTML = selectedAppointments.map(appointment => {
            const studentName = [
                appointment.first_name,
                appointment.last_name
            ].filter(Boolean).join(' ');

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
    // LOAD WEEKLY AVAILABILITY
    // ==========================================

    async function loadAvailability() {
        clearError(availabilityError);

        availabilityList.innerHTML = `
            <div class="bg-gray-50 border border-gray-200 rounded-lg p-5 text-center text-gray-400">
                Loading availability...
            </div>
        `;

        try {
            const response = await fetch(
                '/api/appointments/doctor/availability',
                {
                    credentials: 'same-origin'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Failed to load availability.'
                );
            }

            availability = data.availability || [];

            renderAvailability();

        } catch (error) {
            console.error('Availability loading error:', error);

            availabilityList.innerHTML = `
                <div class="bg-red-50 border border-red-200 rounded-lg p-5 text-center text-red-600">
                    Unable to load your availability.
                </div>
            `;

            showError(availabilityError, error.message);
        }
    }

    // ==========================================
    // RENDER WEEKLY AVAILABILITY
    // ==========================================

    function renderAvailability() {
        if (availability.length === 0) {
            availabilityList.innerHTML = `
                <div class="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
                    <p class="font-semibold text-gray-600">
                        No availability added yet.
                    </p>

                    <p class="text-sm text-gray-400 mt-1">
                        Add your available days and hours using the form above.
                    </p>
                </div>
            `;

            return;
        }

        const sortedAvailability = [...availability].sort((a, b) => {
            if (Number(a.day_of_week) !== Number(b.day_of_week)) {
                return Number(a.day_of_week) - Number(b.day_of_week);
            }

            return String(a.start_time).localeCompare(
                String(b.start_time)
            );
        });

        availabilityList.innerHTML = sortedAvailability.map(slot => {
            const day = dayNames[Number(slot.day_of_week)] || 'Unknown day';

            const start = formatTime(slot.start_time);
            const end = formatTime(slot.end_time);

            return `
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border border-gray-200 rounded-lg p-4">

                    <div>
                        <h5 class="font-bold text-gray-800">
                            ${escapeHTML(day)}
                        </h5>

                        <p class="text-sm text-gray-500 mt-1">
                            ${escapeHTML(start)} - ${escapeHTML(end)}
                        </p>
                    </div>

                    <button
                        type="button"
                        data-delete-availability="${escapeHTML(slot.id)}"
                        class="bg-red-50 text-red-700 border border-red-200 px-4 py-2 rounded-lg font-semibold hover:bg-red-100 transition">

                        Remove

                    </button>

                </div>
            `;
        }).join('');
    }

    // ==========================================
    // ADD WEEKLY AVAILABILITY
    // ==========================================

    availabilityForm.addEventListener('submit', async event => {
        event.preventDefault();

        clearError(availabilityError);
        availabilityMessage.classList.add('hidden');

        const dayOfWeek =
            document.getElementById('availabilityDay').value;

        const startTime =
            document.getElementById('availabilityStart').value;

        const endTime =
            document.getElementById('availabilityEnd').value;

        if (
            dayOfWeek === '' ||
            !startTime ||
            !endTime
        ) {
            showAvailabilityMessage(
                'Please complete all availability fields.',
                false
            );

            return;
        }

        if (startTime >= endTime) {
            showAvailabilityMessage(
                'End time must be later than start time.',
                false
            );

            return;
        }

        addAvailabilityButton.disabled = true;
        addAvailabilityButton.textContent = 'Adding...';

        try {
            const response = await fetch(
                '/api/appointments/doctor/availability',
                {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        day_of_week: Number(dayOfWeek),
                        start_time: startTime,
                        end_time: endTime
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Failed to add availability.'
                );
            }

            availabilityForm.reset();

            showAvailabilityMessage(
                'Your availability has been added successfully.',
                true
            );

            await loadAvailability();

        } catch (error) {
            console.error('Add availability error:', error);

            showAvailabilityMessage(
                error.message,
                false
            );
        } finally {
            addAvailabilityButton.disabled = false;
            addAvailabilityButton.textContent = 'Add Availability';
        }
    });

    // ==========================================
    // DELETE WEEKLY AVAILABILITY
    // ==========================================

    availabilityList.addEventListener('click', async event => {
        const button = event.target.closest(
            '[data-delete-availability]'
        );

        if (!button) return;

        const availabilityId =
            button.dataset.deleteAvailability;

        const confirmed = window.confirm(
            'Are you sure you want to remove this availability schedule?'
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = 'Removing...';

        try {
            const response = await fetch(
                `/api/appointments/doctor/availability/${encodeURIComponent(availabilityId)}`,
                {
                    method: 'DELETE',
                    credentials: 'same-origin'
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Failed to remove availability.'
                );
            }

            await loadAvailability();

            showAvailabilityMessage(
                'Availability removed successfully.',
                true
            );

        } catch (error) {
            console.error('Delete availability error:', error);

            showError(availabilityError, error.message);

            button.disabled = false;
            button.textContent = 'Remove';
        }
    });

    // ==========================================
    // INITIALIZE DOCTOR DASHBOARD
    // ==========================================

    async function initializeDoctorCalendar() {
        await Promise.all([
            loadAppointments(),
            loadAvailability()
        ]);
    }

    initializeDoctorCalendar();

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
