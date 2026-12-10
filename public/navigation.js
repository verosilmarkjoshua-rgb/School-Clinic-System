const dashboardPath = '/';
const navigationIcons = {
    '/': '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/>',
    '/appointments.html': '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
    '/queue.html': '<path d="M9 6h12M9 12h12M9 18h12"/><path d="m3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2"/>',
    '/consultations.html': '<path d="M8 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/><path d="M9 3h6v4H9zM8 12h8M8 16h8"/>',
    '/medicines.html': '<path d="M10.5 3.5 3.5 10.5a5 5 0 0 0 7 7l7-7a5 5 0 0 0-7-7Z"/><path d="m8.5 8.5 7 7"/>',
    '/statistics.html': '<path d="M3 3v18h18M8 17v-6M13 17V7M18 17v-10"/>'
};

document.querySelectorAll('[data-nav-link]').forEach((link) => {
    const linkPath = new URL(link.href).pathname;
    const labelText = link.textContent.trim();
    const icon = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'svg'
    );
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '1.8');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.setAttribute('aria-hidden', 'true');
    icon.classList.add('h-5', 'w-5', 'shrink-0');
    icon.innerHTML = navigationIcons[linkPath] || navigationIcons[dashboardPath];

    const label = document.createElement('span');
    label.className = 'nav-label';
    label.textContent = labelText;
    link.replaceChildren(icon, label);
    link.setAttribute('aria-label', labelText);
    link.title = labelText;

    link.className =
        'flex items-center gap-3 text-sm px-3 py-3 rounded-lg transition-colors duration-200 text-blue-100 hover:bg-blue-800 hover:text-white';
    const isCurrentPage = linkPath === window.location.pathname ||
        (window.location.pathname === '/index.html' && linkPath === dashboardPath) ||
        (window.location.pathname === '/physician.html' && linkPath === dashboardPath);

    if (isCurrentPage) {
        link.classList.remove(
            'text-blue-100',
            'hover:bg-blue-800',
            'hover:text-white'
        );
        link.classList.add('bg-blue-100', 'text-blue-900', 'font-semibold');
        link.setAttribute('aria-current', 'page');
    }
});

const sidebar = document.querySelector('.navigation-sidebar') ||
    document.querySelector('aside');

const accountName = document.getElementById('staffAccountName');

async function loadStaffAccount(element) {
    try {
        const response = await fetch('/api/staff/session');
        const data = await response.json();

        if (!response.ok || !data.staff) {
            throw new Error(data.message || 'Unable to load staff account.');
        }

        const name = [
            data.staff.first_name,
            data.staff.last_name
        ].filter(Boolean).join(' ');

        if (!name) {
            throw new Error('Staff account name is unavailable.');
        }

        const role = String(data.staff.role || '').toLowerCase();
        element.textContent = role === 'physician' ? `Dr. ${name}` : name;
    } catch (error) {
        console.error('Failed to load staff account:', error);
        element.textContent = 'Account unavailable';
    }
}

if (accountName) {
    loadStaffAccount(accountName);
}

if (sidebar) {
    sidebar.classList.add('navigation-sidebar', 'flex-shrink-0');

    const navigation = sidebar.querySelector('nav');

    if (navigation) {
        navigation.id = 'clinic-navigation';

        const toggleButton = document.createElement('button');
        toggleButton.type = 'button';
        toggleButton.className = 'navigation-sidebar-toggle';
        toggleButton.setAttribute('aria-controls', navigation.id);
        toggleButton.setAttribute('aria-expanded', 'true');
        toggleButton.setAttribute('aria-label', 'Collapse navigation');
        toggleButton.title = 'Collapse navigation';

        const toggleIcon = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'svg'
        );
        toggleIcon.setAttribute('viewBox', '0 0 24 24');
        toggleIcon.setAttribute('fill', 'none');
        toggleIcon.setAttribute('stroke', 'currentColor');
        toggleIcon.setAttribute('stroke-width', '2');
        toggleIcon.setAttribute('stroke-linecap', 'round');
        toggleIcon.setAttribute('stroke-linejoin', 'round');
        toggleIcon.setAttribute('aria-hidden', 'true');

        const togglePath = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'path'
        );
        togglePath.setAttribute('d', 'm15 18-6-6 6-6');
        toggleIcon.appendChild(togglePath);
        toggleButton.appendChild(toggleIcon);

        toggleButton.addEventListener('click', () => {
            const isCollapsed = sidebar.classList.toggle('is-collapsed');
            const action = isCollapsed ? 'Expand' : 'Collapse';
            toggleButton.setAttribute('aria-expanded', String(!isCollapsed));
            toggleButton.setAttribute(
                'aria-label',
                `${action} navigation`
            );
            toggleButton.title = `${action} navigation`;
        });

        sidebar.insertBefore(toggleButton, sidebar.firstChild);
    }
}

const logoutButton = document.getElementById('logoutButton');

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/staff/logout', {
                method: 'POST'
            });

            const data = await response.json();

            if (response.ok) {
                alert(data.message);
                window.location.href = '/login.html';
            } else {
                alert(data.message);
            }
        } catch (error) {
            alert('Unable to log out. Please try again.');
        }
    });
}
