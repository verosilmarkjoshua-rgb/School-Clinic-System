
const navigationMenus = {
    nurse: [
        { path: '/index.html', label: 'Dashboard', icon: 'dashboard' },
        { path: '/appointments.html', label: 'Appointments', icon: 'appointments' },
        { path: '/queue.html', label: 'Patient Queue', icon: 'queue' },
        { path: '/consultations.html', label: 'Consultation Notes', icon: 'consultations' },
        { path: '/medicines.html', label: 'Medicines', icon: 'medicines' },
        { path: '/statistics.html', label: 'Monthly Statistics', icon: 'statistics' },
        { path: '/architecture', label: 'System Architecture', icon: 'architecture' },
        { path: '/ai-slop.html', label: 'AI Slop vs. Engineered UI/UX', icon: 'comparison' }
    ],

    doctor: [
        { path: '/doctor.html', label: 'Dashboard', icon: 'dashboard' },
        { path: '/appointments.html', label: 'Appointments', icon: 'appointments' },
        { path: '/queue.html', label: 'Patient Queue', icon: 'queue' },
        { path: '/consultations.html', label: 'Consultation Notes', icon: 'consultations' },
        { path: '/medicines.html', label: 'Medicines', icon: 'medicines' },
        { path: '/architecture', label: 'System Architecture', icon: 'architecture' },
        { path: '/ai-slop.html', label: 'AI Slop vs. Engineered UI/UX', icon: 'comparison' }
    ],

    pharmacist: [
        { path: '/pharmacist.html', label: 'Dashboard', icon: 'dashboard' },
        { path: '/appointments.html', label: 'Appointments', icon: 'appointments' },
        { path: '/queue.html', label: 'Patient Queue', icon: 'queue' },
        { path: '/consultations.html', label: 'Consultation Notes', icon: 'consultations' },
        { path: '/medicines.html', label: 'Medicine Dispensing', icon: 'medicines' },
        { path: '/architecture', label: 'System Architecture', icon: 'architecture' },
        { path: '/ai-slop.html', label: 'AI Slop vs. Engineered UI/UX', icon: 'comparison' }
    ]
};


// ROLE-SPECIFIC DASHBOARD PATHS
const dashboardPaths = {
    nurse: '/index.html',
    doctor: '/doctor.html',
    pharmacist: '/pharmacist.html'
};


// NAVIGATION ICONS
const navigationIcons = {
    dashboard: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/>',

    appointments: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01"/>',

    queue: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="m3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2"/>',

    consultations: '<path d="M8 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/><path d="M9 3h6v4H9zM8 12h8M8 16h8"/>',

    medicines: '<path d="M10.5 3.5 3.5 10.5a5 5 0 0 0 7 7l7-7a5 5 0 0 0-7-7Z"/><path d="m8.5 8.5 7 7"/>',

    statistics: '<path d="M3 3v18h18M8 17v-6M13 17V7M18 17v-10"/>',

    architecture: '<rect x="3" y="3" width="7" height="5" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="8.5" y="16" width="7" height="5" rx="1"/><path d="M6.5 8v4h11V8M12 12v4"/>',

    comparison: '<rect x="3" y="4" width="8" height="16" rx="1"/><rect x="13" y="4" width="8" height="16" rx="1"/><path d="M7 9h.01M7 13h.01M17 9h.01M17 13h.01"/>'
};


// NORMALIZE STAFF ROLE
function normalizeStaffRole(role) {
    role = String(role || '').trim().toLowerCase();

    if (role === 'physician') {
        return 'doctor';
    }

    return role;
}


// CREATE NAVIGATION ICON
function createNavigationIcon(type) {
    const svg = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'svg'
    );

    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    svg.classList.add('h-5', 'w-5', 'shrink-0');

    svg.innerHTML =
        navigationIcons[type] || navigationIcons.dashboard;

    return svg;
}


// INITIALIZE STAFF NAVIGATION
async function initializeNavigation() {

    const accountName =
        document.getElementById('staffAccountName');

    try {

        const response = await fetch('/api/staff/session', {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store'
        });

        if (!response.ok) {
            window.location.replace('/login.html');
            return;
        }

        const data = await response.json();
        const staff = data.staff || data;
        const role = normalizeStaffRole(staff.role);


        // VERIFY STAFF ROLE
        if (!navigationMenus[role]) {

            alert(
                'Your account does not have an authorized staff role.'
            );

            window.location.replace('/login.html');
            return;
        }


        // SAVE CURRENT STAFF ROLE
        window.clinicStaffRole = role;


        // DISPLAY STAFF NAME
        const name = [
            staff.first_name,
            staff.last_name
        ].filter(Boolean).join(' ');

        if (accountName) {
            accountName.textContent =
                role === 'doctor'
                    ? `Dr. ${name}`
                    : name;
        }


        // GET SIDEBAR
        const sidebar = document.querySelector('aside');
        const navigation = sidebar?.querySelector('nav');

        if (!navigation) {
            console.error('Navigation menu was not found.');
            return;
        }


        // CLEAR OLD NAVIGATION
        navigation.innerHTML = '';

        const currentPath = window.location.pathname;


        // BUILD ROLE-SPECIFIC NAVIGATION
        navigationMenus[role].forEach(item => {

            const link = document.createElement('a');

            link.href = item.path;

            link.setAttribute('data-nav-link', '');

            link.className =
                'flex items-center gap-3 text-sm px-3 py-3 rounded-lg transition-colors duration-200 text-blue-100 hover:bg-blue-800 hover:text-white';


            // ADD ICON
            link.appendChild(
                createNavigationIcon(item.icon)
            );


            // ADD LABEL
            const label = document.createElement('span');

            label.className = 'nav-label';
            label.textContent = item.label;

            link.appendChild(label);


            // ACTIVE NAVIGATION STATE
            const isArchitecturePage =
                item.path === '/architecture' &&
                (
                    currentPath === '/architecture' ||
                    currentPath === '/architecture.html'
                );

            const isActive =
                currentPath === item.path ||
                isArchitecturePage ||
                (
                    currentPath === '/' &&
                    role === 'nurse' &&
                    item.path === '/index.html'
                );

            if (isActive) {

                link.classList.remove(
                    'text-blue-100',
                    'hover:bg-blue-800',
                    'hover:text-white'
                );

                link.classList.add(
                    'bg-blue-100',
                    'text-blue-900',
                    'font-semibold'
                );

                link.setAttribute(
                    'aria-current',
                    'page'
                );
            }


            link.title = item.label;

            navigation.appendChild(link);

        });


        // ENSURE DASHBOARD LINK MATCHES LOGGED-IN ROLE
        const dashboardLink = Array.from(
            navigation.querySelectorAll('a')
        ).find(link =>
            link.textContent.trim() === 'Dashboard'
        );

        if (dashboardLink) {
            dashboardLink.href = dashboardPaths[role];
        }


        // INITIALIZE SIDEBAR
        initializeSidebar();


    } catch (error) {

        console.error(
            'Failed to initialize navigation:',
            error
        );

        if (accountName) {
            accountName.textContent = 'Account unavailable';
        }

    }
}


// COLLAPSIBLE SIDEBAR
function initializeSidebar() {

    const sidebar = document.querySelector('aside');

    if (!sidebar) return;

    sidebar.classList.add(
        'navigation-sidebar',
        'flex-shrink-0'
    );

    const navigation = sidebar.querySelector('nav');

    if (!navigation) return;

    navigation.id = 'clinic-navigation';


    // PREVENT DUPLICATE TOGGLE BUTTONS
    if (
        sidebar.querySelector('.navigation-sidebar-toggle')
    ) {
        return;
    }


    const toggleButton =
        document.createElement('button');

    toggleButton.type = 'button';

    toggleButton.className =
        'navigation-sidebar-toggle';

    toggleButton.setAttribute(
        'aria-controls',
        navigation.id
    );

    toggleButton.setAttribute(
        'aria-expanded',
        'true'
    );

    toggleButton.setAttribute(
        'aria-label',
        'Collapse navigation'
    );

    toggleButton.title = 'Collapse navigation';


    // TOGGLE ICON
    const toggleIcon =
        document.createElementNS(
            'http://www.w3.org/2000/svg',
            'svg'
        );

    toggleIcon.setAttribute('viewBox', '0 0 24 24');
    toggleIcon.setAttribute('fill', 'none');
    toggleIcon.setAttribute('stroke', 'currentColor');
    toggleIcon.setAttribute('stroke-width', '2');
    toggleIcon.setAttribute('stroke-linecap', 'round');
    toggleIcon.setAttribute('stroke-linejoin', 'round');


    const togglePath =
        document.createElementNS(
            'http://www.w3.org/2000/svg',
            'path'
        );

    togglePath.setAttribute(
        'd',
        'm15 18-6-6 6-6'
    );

    toggleIcon.appendChild(togglePath);
    toggleButton.appendChild(toggleIcon);


    // COLLAPSE / EXPAND SIDEBAR
    toggleButton.addEventListener('click', () => {

        const collapsed =
            sidebar.classList.toggle('is-collapsed');

        toggleButton.setAttribute(
            'aria-expanded',
            String(!collapsed)
        );

        toggleButton.setAttribute(
            'aria-label',
            collapsed
                ? 'Expand navigation'
                : 'Collapse navigation'
        );

        toggleButton.title =
            collapsed
                ? 'Expand navigation'
                : 'Collapse navigation';

    });


    sidebar.insertBefore(
        toggleButton,
        sidebar.firstChild
    );

}


// LOGOUT
const logoutButton =
    document.getElementById('logoutButton');

if (logoutButton) {

    logoutButton.addEventListener(
        'click',
        async () => {

            try {

                const response = await fetch(
                    '/api/staff/logout',
                    {
                        method: 'POST',
                        credentials: 'same-origin'
                    }
                );

                const data = await response.json();

                if (response.ok) {

                    window.location.replace('/login.html');

                } else {

                    alert(
                        data.message ||
                        'Unable to log out.'
                    );

                }

            } catch (error) {

                console.error(error);

                alert(
                    'Unable to log out. Please try again.'
                );

            }

        }
    );

}


// START NAVIGATION
initializeNavigation();
