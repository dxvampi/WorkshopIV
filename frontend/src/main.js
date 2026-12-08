
import './style.css';
import './app.css';

const icons = {
    discover: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6m-3-3h6"/></svg>',
    library: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8"/></svg>',
    downloads: '<svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 19h16"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 1.8z"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 19h16"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>'
};

const mods = [
    {
        id: '1521695605',
        name: 'Kaiserreich',
        description: 'A world where the Central Powers won the Great War. Experience an entirely different timeline.',
        category: 'Alternate History',
        image: 'https://placehold.co/640x360/28213b/c7a8ff?text=Kaiserreich',
        downloads: 'Popular'
    },
    {
        id: '820260968',
        name: 'Road to 56',
        description: 'Extend your Hearts of Iron IV experience with new focus trees, technologies and more.',
        category: 'Gameplay',
        image: 'https://placehold.co/640x360/25313b/b5d9ff?text=Road+to+56',
        downloads: 'Popular'
    },
    {
        id: '2777392649',
        name: 'The New Order',
        description: 'A dark alternate history mod exploring a world shaped by a different outcome of WWII.',
        category: 'Alternate History',
        image: 'https://placehold.co/640x360/392c2c/ffb6a8?text=The+New+Order',
        downloads: 'Featured'
    }
];

let currentPage = 'discover';
let query = '';

const app = document.querySelector('#app');

function renderSidebar() {
    const navItems = [
        ['discover', 'Discover', icons.discover],
        ['library', 'My Library', icons.library],
        ['downloads', 'Downloads', icons.downloads]
    ];

    return `
        <aside class="sidebar">
            <div class="brand">
                <div class="brand-icon">W</div>
                <div>
                    <div class="brand-name">WorkshopIV</div>
                    <div class="brand-subtitle">HOI4 Workshop Manager</div>
                </div>
            </div>

            <div class="nav-label">WORKSPACE</div>
            <nav class="navigation">
                ${navItems.map(([id, label, icon]) => `
                    <button class="nav-item ${currentPage === id ? 'active' : ''}" data-page="${id}">
                        ${icon}<span>${label}</span>
                        ${id === 'downloads' ? '<span class="nav-count">0</span>' : ''}
                    </button>
                `).join('')}
            </nav>

            <div class="sidebar-bottom">
                <button class="nav-item ${currentPage === 'settings' ? 'active' : ''}" data-page="settings">
                    ${icons.settings}<span>Settings</span>
                </button>
                <div class="version">WORKSHOPIV <span>v0.1.0</span></div>
            </div>
        </aside>
    `;
}

function renderDiscover() {
    const filtered = mods.filter(mod =>
        `${mod.name} ${mod.description} ${mod.category}`.toLowerCase().includes(query.toLowerCase())
    );

    return `
        <div class="page-heading">
            <div>
                <div class="eyebrow">WORKSHOP EXPLORER</div>
                <h1>Discover mods</h1>
                <p>Find something new for your next campaign.</p>
            </div>
        </div>

        <div class="search-panel">
            <div class="search-input">
                ${icons.search}
                <input id="search" placeholder="Search mods or paste a Workshop URL / ID..." value="${escapeHTML(query)}">
            </div>
            <button class="primary-button" id="search-button">Search</button>
        </div>

        <div class="section-heading">
            <div>
                <h2>Featured mods</h2>
                <p>Discover popular community creations.</p>
            </div>
            <span class="result-count">${filtered.length} RESULTS</span>
        </div>

        <div class="mod-grid">
            ${filtered.length ? filtered.map(mod => `
                <article class="mod-card">
                    <div class="mod-image">
                        <img src="${mod.image}" alt="${escapeHTML(mod.name)}" loading="lazy">
                        <span class="mod-tag">${mod.category}</span>
                    </div>
                    <div class="mod-content">
                        <div class="mod-title-row">
                            <h3>${escapeHTML(mod.name)}</h3>
                            <span class="mod-status">${mod.downloads}</span>
                        </div>
                        <p>${escapeHTML(mod.description)}</p>
                        <div class="mod-footer">
                            <span class="mod-id">ID: ${mod.id}</span>
                            <button class="download-button" data-mod="${mod.id}">
                                ${icons.download} Download
                            </button>
                        </div>
                    </div>
                </article>
            `).join('') : '<div class="empty-state">No matching demo mods found.</div>'}
        </div>

        <div class="notice">
            <span>ⓘ</span>
            These are demonstration entries. Real Workshop search and downloads are coming next.
        </div>
    `;
}

function renderLibrary() {
    return `
        <div class="page-heading">
            <div><div class="eyebrow">YOUR COLLECTION</div><h1>My Library</h1>
            <p>Your installed Hearts of Iron IV mods.</p></div>
        </div>
        <div class="empty-state">
            ${icons.library}
            <h2>Your library is empty</h2>
            <p>Downloaded mods will appear here.</p>
            <button class="primary-button" data-page="discover">Explore mods</button>
        </div>
    `;
}

function renderDownloads() {
    return `
        <div class="page-heading">
            <div><div class="eyebrow">DOWNLOAD MANAGER</div><h1>Downloads</h1>
            <p>Monitor your active and completed downloads.</p></div>
        </div>
        <div class="empty-state">
            ${icons.downloads}
            <h2>Nothing downloading</h2>
            <p>Your download activity will appear here.</p>
        </div>
    `;
}

function renderSettings() {
    return `
        <div class="page-heading">
            <div><div class="eyebrow">PREFERENCES</div><h1>Settings</h1>
            <p>Configure WorkshopIV for your setup.</p></div>
        </div>
        <section class="settings-card">
            <h2>Game configuration</h2>
            <p>Choose your Hearts of Iron IV mod directory.</p>
            <div class="setting-row">
                <div>
                    <strong>Mod installation directory</strong>
                    <p>Where WorkshopIV will install downloaded mods.</p>
                </div>
                <button class="secondary-button" disabled>Choose folder</button>
            </div>
            <div class="setting-path">Not configured yet</div>
        </section>
        <section class="settings-card">
            <h2>Download configuration</h2>
            <div class="setting-row">
                <div><strong>SteamCMD</strong><p>Official Steam command-line downloader.</p></div>
                <span class="setting-badge">Not configured</span>
            </div>
        </section>
    `;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#39;'
    })[char]);
}

function render() {
    const pages = {
        discover: renderDiscover,
        library: renderLibrary,
        downloads: renderDownloads,
        settings: renderSettings
    };

    app.innerHTML = `
        <div class="app-shell">
            ${renderSidebar()}
            <main class="main-content">
                <header class="topbar">
                    <div class="breadcrumb">Hearts of Iron IV <span>/</span> ${currentPage}</div>
                    <div class="topbar-right"><span class="connection-dot"></span> Workshop connection <span class="connection-status">Not connected</span></div>
                </header>
                <div class="page-content">${pages[currentPage]()}</div>
            </main>
        </div>
    `;

    app.querySelectorAll('[data-page]').forEach(button => {
        button.addEventListener('click', () => {
            currentPage = button.dataset.page;
            render();
        });
    });

    const searchInput = document.querySelector('#search');
    if (searchInput) {
        searchInput.addEventListener('input', event => {
            query = event.target.value;
            const position = event.target.selectionStart;
            render();
            const updated = document.querySelector('#search');
            updated.focus();
            updated.setSelectionRange(position, position);
        });
    }

    document.querySelector('#search-button')?.addEventListener('click', () => {
        query = document.querySelector('#search').value.trim();
        render();
    });

    app.querySelectorAll('[data-mod]').forEach(button => {
        button.addEventListener('click', () => {
            alert('Real Steam Workshop downloads will be implemented in the next development phase.');
        });
    });
}

render();
