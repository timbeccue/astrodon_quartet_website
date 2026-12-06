// Load concerts data and initialize the page
async function loadConcerts() {
    try {
        const response = await fetch('assets/data/concerts-data.json');
        const data = await response.json();

        // Get all concerts from either new format (concerts array) or old format (upcoming/past arrays)
        const allConcerts = data.concerts || [...(data.upcoming || []), ...(data.past || [])];

        // Sort concerts into upcoming and past based on current date/time
        const { upcoming, past } = sortConcertsByDateTime(allConcerts);

        upcomingConcerts = upcoming;
        renderUpcoming();
        displayConcerts('past-concerts', past, { groupByMonth: true });

        // Cards are rendered after the fetch, so draw their icons now
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }

        // Add MusicEvent structured data for search engines (from utils.js)
        injectConcertSchema(upcoming);

        // Cards only exist now, so the browser's own jump to #anchor missed them
        showConcertFromHash();
    } catch (error) {
        console.error('Error loading concerts:', error);
        document.getElementById('upcoming-concerts').innerHTML = '<p class="text-center text-gray-400 p-8 italic">Error loading concerts data.</p>';
        document.getElementById('past-concerts').innerHTML = '<p class="text-center text-gray-400 p-8 italic">Error loading concerts data.</p>';
    }
}

// Note: sortConcertsByDateTime and parseConcertDateTime are now imported from utils.js

// Full names for the state/province code that ends each concert's "city"
// field ("Boulder, CO"), used to label the region filter.
const US_REGIONS = {
    AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
    CT: 'Connecticut', DE: 'Delaware', DC: 'Washington, DC', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii',
    ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
    ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi',
    MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
    NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
    OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
    TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
    WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming'
};
const CANADA_REGIONS = {
    AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick',
    NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut',
    ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon'
};

// Region code for a concert: whatever follows the last comma of "city"
// ("Boulder, CO" -> "CO"). Empty when the concert has no city.
function getRegionCode(concert) {
    return concert.city ? concert.city.split(',').pop().trim() : '';
}

function getRegionName(code) {
    return US_REGIONS[code] || CANADA_REGIONS[code] || code;
}

// Upcoming tab state: the full list, and the region code being shown ('' = all)
let upcomingConcerts = [];
let activeRegion = '';

// Render the upcoming tab: region filter row, then the (filtered) list.
// The "Next Concert" highlight only applies to the unfiltered list.
function renderUpcoming() {
    renderRegionFilter();

    const shown = activeRegion
        ? upcomingConcerts.filter(concert => getRegionCode(concert) === activeRegion)
        : upcomingConcerts;
    displayConcerts('upcoming-list', shown, { featureFirst: !activeRegion });

    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

// One chip per region, so visitors can see how far the schedule ranges
// and jump to concerts near them. Hidden when every
// upcoming concert is in the same region.
function renderRegionFilter() {
    const container = document.getElementById('region-filter');

    const counts = new Map();
    upcomingConcerts.forEach(concert => {
        const code = getRegionCode(concert);
        if (code) counts.set(code, (counts.get(code) || 0) + 1);
    });

    if (counts.size < 2) {
        container.innerHTML = '';
        return;
    }

    // Most concerts first; ties keep schedule order
    const regions = [...counts.entries()].sort((a, b) => b[1] - a[1]);

    const chip = (code, label, count) => {
        const active = code === activeRegion;
        const classes = active
            ? 'bg-gray-900 text-white border-gray-900'
            : 'bg-white text-gray-700 border-gray-300 hover:border-gray-500 hover:text-gray-900';
        return `<button type="button" class="region-chip inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-full border transition-colors ${classes}" data-region="${code}" aria-pressed="${active}">
                    ${label}
                    <span class="text-xs ${active ? 'text-gray-300' : 'text-gray-400'}">${count}</span>
                </button>`;
    };

    container.innerHTML = `
        <div class="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter concerts by location">
            ${chip('', 'All', upcomingConcerts.length)}
            ${regions.map(([code, count]) => chip(code, getRegionName(code), count)).join('')}
        </div>`;
}

// Display concerts in the specified container.
// options.featureFirst renders the first concert as a highlighted "Next Concert" card.
// options.groupByMonth adds month headings; otherwise each date block carries
// the year when it isn't the current one.
function displayConcerts(containerId, concerts, options = {}) {
    const container = document.getElementById(containerId);

    if (!concerts || concerts.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-400 p-8 italic">No concerts scheduled.</p>';
        return;
    }

    let html = '';
    let list = concerts;
    const showYear = !options.groupByMonth;

    if (options.featureFirst) {
        html += createConcertCard(concerts[0], { featured: true, showYear });
        list = concerts.slice(1);
    }

    let currentMonth = '';
    list.forEach(concert => {
        if (options.groupByMonth) {
            const monthLabel = formatMonthYear(concert.date);
            if (monthLabel !== currentMonth) {
                currentMonth = monthLabel;
                html += `<h2 class="text-xl font-bold text-gray-900 mt-8 mb-3 first:mt-0 pb-1 border-b border-gray-200">${monthLabel}</h2>`;
            }
        }
        html += createConcertCard(concert, { showYear });
    });

    container.innerHTML = html;
}

// Format a date string as a month heading (e.g., "July 2026")
function formatMonthYear(dateString) {
    const [year, month] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// Admission badge styles, keyed by the optional "admission" field in concerts-data.json
const ADMISSION_BADGES = {
    free: { label: 'Free admission', classes: 'bg-note/20 text-gray-800 border-note' },
    tickets: { label: 'Ticketed', classes: 'bg-mark/20 text-gray-800 border-mark' },
    rsvp: { label: 'RSVP required', classes: 'bg-accent/10 text-accent border-accent/30' }
};

// Assumed concert length for calendar events
const CONCERT_DURATION_MINUTES = 90;

function pad2(n) {
    return String(n).padStart(2, '0');
}

// Get start/end for calendar links. Times are "floating" (no timezone) so
// calendar apps read them as venue-local time — correct for attendees.
// Falls back to an all-day event when the time is missing or unparseable.
function getCalendarEventTimes(concert) {
    const hasTime = concert.time && /(\d{1,2}):(\d{2})\s*(AM|PM)/i.test(concert.time);

    if (!hasTime) {
        const [year, month, day] = concert.date.split('-').map(Number);
        const nextDay = new Date(year, month - 1, day + 1);
        return {
            allDay: true,
            start: concert.date.replace(/-/g, ''),
            end: `${nextDay.getFullYear()}${pad2(nextDay.getMonth() + 1)}${pad2(nextDay.getDate())}`
        };
    }

    const start = parseConcertDateTime(concert.date, concert.time);
    const end = new Date(start.getTime() + CONCERT_DURATION_MINUTES * 60000);
    const stamp = d => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
    return { allDay: false, start: stamp(start), end: stamp(end) };
}

function createGoogleCalendarUrl(concert, times) {
    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: `${concert.name} — Astrodon Quartet`,
        dates: `${times.start}/${times.end}`,
        location: getFullLocation(concert)
    });
    const details = [concert.description, concert.note, concert.info].filter(Boolean).join('\n');
    if (details) params.set('details', details);
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Escape text for iCalendar fields per RFC 5545
function escapeIcsText(text) {
    return String(text)
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\n/g, '\\n');
}

function createIcsDataUri(concert, times) {
    const now = new Date();
    const dtstamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}` +
        `T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`;
    const slug = concert.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const description = [concert.description, concert.note, concert.info]
        .filter(Boolean).map(escapeIcsText).join('\\n');

    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Astrodon Quartet//Concerts//EN',
        'BEGIN:VEVENT',
        `UID:${concert.date}-${slug}@astrodonquartet.com`,
        `DTSTAMP:${dtstamp}`,
        times.allDay ? `DTSTART;VALUE=DATE:${times.start}` : `DTSTART:${times.start}`,
        times.allDay ? `DTEND;VALUE=DATE:${times.end}` : `DTEND:${times.end}`,
        `SUMMARY:${escapeIcsText(`${concert.name} — Astrodon Quartet`)}`,
        `LOCATION:${escapeIcsText(getFullLocation(concert))}`
    ];
    if (description) lines.push(`DESCRIPTION:${description}`);
    if (concert.info) lines.push(`URL:${concert.info}`);
    lines.push('END:VEVENT', 'END:VCALENDAR');

    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'));
}

// "Add to calendar" button with a small dropdown — only for concerts
// that haven't happened yet. Toggle/close behavior is handled by the
// delegated listeners set up in DOMContentLoaded.
function createCalendarMenuHTML(concert) {
    if (parseConcertDateTime(concert.date, concert.time) < new Date()) return '';

    const times = getCalendarEventTimes(concert);
    // Escape & so URLSearchParams output is safe inside an HTML attribute
    const googleUrl = createGoogleCalendarUrl(concert, times).replace(/&/g, '&amp;');
    const icsUri = createIcsDataUri(concert, times);

    return `<div class="relative z-10 flex-shrink-0">
                <button type="button" class="calendar-menu-toggle inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors" aria-haspopup="true" aria-expanded="false">
                    <i data-lucide="calendar-plus" class="w-4 h-4"></i>
                    Add to calendar
                </button>
                <div class="calendar-menu hidden absolute left-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1">
                    <a href="${googleUrl}" target="_blank" rel="noopener" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Google Calendar</a>
                    <a href="${icsUri}" download="astrodon-quartet-${concert.date}.ics" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Apple / Outlook (.ics)</a>
                </div>
            </div>`;
}

// Compact stacked date (month / day / weekday), with the full date for screen readers
function createDateBlockHTML(dateString, { featured, showYear }) {
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const monthLabel = date.toLocaleDateString('en-US', { month: 'short' });
    const weekdayLabel = date.toLocaleDateString('en-US', { weekday: 'short' });
    const yearHTML = showYear && year !== new Date().getFullYear()
        ? `<div class="text-xs font-semibold text-gray-500 mt-0.5">${year}</div>`
        : '';

    return `<div class="flex-shrink-0 w-10 md:w-16 pr-2.5 md:pr-4 box-content border-r border-gray-200 text-center">
                <span class="sr-only">${formatDate(dateString)}</span>
                <div aria-hidden="true">
                    <div class="text-xs font-bold tracking-widest uppercase text-accent">${monthLabel}</div>
                    <div class="${featured ? 'text-4xl md:text-5xl' : 'text-3xl md:text-4xl'} font-bold text-gray-900 leading-tight">${day}</div>
                    <div class="text-xs font-semibold tracking-wider uppercase text-gray-500">${weekdayLabel}</div>
                    ${yearHTML}
                </div>
            </div>`;
}

// Create HTML for a single concert card
function createConcertCard(concert, { featured = false, showYear = false } = {}) {
    const programHTML = concert.program ? createProgramHTML(concert.program) : '';
    const isUpcoming = parseConcertDateTime(concert.date, concert.time) >= new Date();

    // Hyperlink a place name if a Google Maps link exists
    const mapLink = text => concert['google-maps']
        ? `<a href="${concert['google-maps']}" class="underline underline-offset-2 decoration-gray-300 hover:text-accent hover:decoration-accent transition-colors" target="_blank" rel="noopener">${text}</a>`
        : `<span>${text}</span>`;

    // City label ("Boulder, CO") leads the card so the place is scannable.
    // When the location is nothing but the city, the label stands in for the
    // venue line and carries the map link.
    const locationIsCity = concert.city && concert.location === concert.city;
    const cityHTML = concert.city
        ? `<span class="inline-flex items-center gap-1 text-xs md:text-sm font-bold tracking-wider uppercase text-gray-900">
                <i data-lucide="map-pin" class="w-3.5 h-3.5 flex-shrink-0 text-accent"></i>
                ${locationIsCity ? mapLink(concert.city) : concert.city}
            </span>`
        : '';
    const locationHTML = locationIsCity ? '' : mapLink(concert.location);
    const timeAndPlaceHTML = [concert.time, locationHTML].filter(Boolean)
        .join(' <span class="text-gray-400 mx-1" aria-hidden="true">·</span> ');

    // Create details link - only for events with "info" property. Only the
    // button itself opens the link, so the rest of the card stays selectable.
    const detailsStyle = isUpcoming
        ? 'bg-gray-900 text-white border-gray-900 hover:bg-accent hover:border-accent'
        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50';
    const infoButtonHTML = concert.info
        ? `<a href="${concert.info}" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md border transition-colors ${detailsStyle}" target="_blank" rel="noopener" aria-label="Event details for ${concert.name.replace(/"/g, '&quot;')} (opens in a new tab)">Event details <i data-lucide="external-link" class="w-3.5 h-3.5"></i></a>`
        : '';

    // Create note HTML - for special notes like "Contact us for tickets"
    const noteHTML = concert.note
        ? `<div class="mt-2 text-sm text-gray-500 italic">${concert.note}</div>`
        : '';

    // Create partner HTML - partnership credit with optional logo
    const partnerHTML = concert.partner
        ? `<div class="flex items-center gap-2 mt-2">
                ${concert.partner.logo ? `<img src="${concert.partner.logo}" alt="" class="w-10 h-10 object-contain flex-shrink-0">` : ''}
                <span class="text-sm text-gray-500 italic">${concert.partner.text}</span>
            </div>`
        : '';

    const calendarHTML = createCalendarMenuHTML(concert);
    const shareHTML = isUpcoming ? createShareButtonHTML(concert) : '';

    const badge = ADMISSION_BADGES[concert.admission];
    const badgeHTML = badge
        ? `<span class="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap ${badge.classes}">${badge.label}</span>`
        : '';

    const descriptionHTML = concert.description
        ? `<p class="text-sm text-gray-600 mb-2 max-w-prose">${concert.description}</p>`
        : '';

    const cardClasses = featured
        ? 'border-2 border-gray-900 p-5 md:p-8 mb-8'
        : 'border border-gray-200 p-4 md:p-5 mb-3';
    const nextConcertHTML = featured
        ? '<span class="text-xs font-bold tracking-widest uppercase text-gray-900 bg-mark px-1.5 py-0.5 rounded-sm">Next Concert</span>'
        : '';
    const eyebrowHTML = nextConcertHTML || cityHTML
        ? `<div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 mb-1 ${shareHTML ? 'pr-8' : ''}">${nextConcertHTML}${cityHTML}</div>`
        : '';
    const titleClasses = featured ? 'text-2xl md:text-3xl font-bold' : 'text-lg md:text-xl font-semibold';

    const actionsHTML = infoButtonHTML || calendarHTML || badgeHTML
        ? `<div class="flex flex-wrap items-center gap-2 mt-3">
                ${infoButtonHTML}
                ${calendarHTML}
                ${badgeHTML}
            </div>`
        : '';

    return `
        <div id="${getConcertAnchor(concert)}" class="concert-card relative scroll-mt-24 bg-white rounded-lg flex items-start gap-3 md:gap-4 transition-shadow duration-700 ${cardClasses}">
            ${shareHTML}
            ${createDateBlockHTML(concert.date, { featured, showYear })}
            <div class="min-w-0 flex-1">
                ${eyebrowHTML}
                <h3 class="${titleClasses} text-gray-900 ${shareHTML ? 'pr-8' : ''}">${concert.name}</h3>
                ${timeAndPlaceHTML ? `<p class="text-sm md:text-base text-gray-600 mt-1 mb-2">${timeAndPlaceHTML}</p>` : ''}
                ${descriptionHTML}
                <div class="flex flex-col gap-1.5 text-sm">
                    ${programHTML}
                    ${noteHTML}
                    ${partnerHTML}
                </div>
                ${actionsHTML}
            </div>
        </div>
    `;
}

// Note: formatDate is now imported from utils.js

// Create program HTML. Items with a "work" title render as a vertical list
// ("Composer — Work"); composer-only programs stay as a compact inline row.
function createProgramHTML(program) {
    if (!program || program.length === 0) return '';

    if (program.some(item => item.work)) {
        const rows = program.map(item =>
            `<li class="text-gray-700">${item.composer}${item.work ? ` — <span class="italic">${item.work}</span>` : ''}</li>`
        ).join('');

        return `<div class="flex items-start gap-1 mt-1.5 pt-1.5 border-t border-gray-100">
                    <i data-lucide="music" class="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5"></i>
                    <ul class="text-sm flex flex-col gap-0.5">${rows}</ul>
                </div>`;
    }

    const programItems = program.map(item =>
        `<span class="text-gray-700 whitespace-nowrap">${item.composer}</span>`
    ).join('<span class="text-gray-400 mx-1">• </span>');

    return `<div class="flex items-start gap-1 mt-1.5 pt-1.5 border-t border-gray-100">
                <i data-lucide="music" class="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5"></i>
                <span class="text-sm">${programItems}</span>
            </div>`;
}

// Link to one concert: the concerts page plus the card's anchor
function getConcertShareUrl(anchor) {
    return new URL(`/concerts#${anchor}`, window.location.origin).href;
}

// "Share" button. On phones it opens the system share sheet; elsewhere it
// copies the concert's link. Handled by the delegated listener in DOMContentLoaded.
function createShareButtonHTML(concert) {
    const text = [concert.name, formatDate(concert.date), concert.city].filter(Boolean).join(' · ');
    const attr = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    // Icon only, pinned to the card's top-right corner, apart from the
    // attend actions (details, calendar). The label only shows to confirm a copied link.
    return `<button type="button" class="share-button absolute z-10 top-2 right-2 md:top-3 md:right-3 inline-flex items-center gap-1 p-1.5 text-xs text-gray-400 bg-white rounded-md hover:text-accent hover:bg-gray-50 transition-colors" data-anchor="${getConcertAnchor(concert)}" data-share-text="${attr(text)}" title="Share this concert">
                <i data-lucide="share" class="w-4 h-4"></i>
                <span class="share-label sr-only" aria-live="polite">Share ${attr(concert.name)}</span>
            </button>`;
}

async function shareConcert(button) {
    const url = getConcertShareUrl(button.dataset.anchor);
    const text = button.dataset.shareText;

    // The share sheet suits phones; on a desktop a copied link is what people expect
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        try {
            await navigator.share({ title: `${text} — Astrodon Quartet`, url });
            return;
        } catch (error) {
            if (error.name === 'AbortError') return;   // closed the sheet
        }
    }

    const label = button.querySelector('.share-label');
    const idleText = button.dataset.idleLabel ||= label.textContent;   // survives a second click mid-confirmation
    try {
        await navigator.clipboard.writeText(url);
        label.textContent = 'Link copied';
    } catch (error) {
        // No clipboard access (old browser or insecure page): put the link in the address bar instead
        history.replaceState(null, '', `#${button.dataset.anchor}`);
        label.textContent = 'Link in address bar';
    }
    label.classList.remove('sr-only');
    clearTimeout(button.shareTimer);
    button.shareTimer = setTimeout(() => {
        label.textContent = idleText;
        label.classList.add('sr-only');
    }, 2500);
}

// Show the concert named in the URL hash (/concerts#2026-12-12-...):
// open its tab, clear a region filter that hides it, scroll to it and
// briefly highlight it.
function showConcertFromHash() {
    const anchor = decodeURIComponent(window.location.hash.slice(1));
    if (!anchor) return;

    let card = document.getElementById(anchor);
    if (!card && activeRegion) {
        activeRegion = '';
        renderUpcoming();
        card = document.getElementById(anchor);
    }
    if (!card || !card.classList.contains('concert-card')) return;

    const panel = card.closest('.tab-panel');
    if (panel) switchTab(panel.id.replace('-concerts', ''));

    card.scrollIntoView({ block: 'start' });
    card.classList.add('ring-4', 'ring-mark');
    setTimeout(() => card.classList.remove('ring-4', 'ring-mark'), 2500);
}

// Switch between tabs
function switchTab(tabName) {
    // Update tab buttons
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => {
        if (button.dataset.tab === tabName) {
            button.classList.add('active');
        } else {
            button.classList.remove('active');
        }
    });

    // Update tab panels
    const tabPanels = document.querySelectorAll('.tab-panel');
    tabPanels.forEach(panel => {
        if (panel.id === `${tabName}-concerts`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });
}

// Close every open add-to-calendar dropdown
function closeCalendarMenus() {
    document.querySelectorAll('.calendar-menu:not(.hidden)').forEach(menu => {
        menu.classList.add('hidden');
        menu.parentElement.classList.remove('z-30');
        menu.previousElementSibling.setAttribute('aria-expanded', 'false');
    });
}

// Initialize event listeners
document.addEventListener('DOMContentLoaded', () => {
    loadConcerts();

    // Add-to-calendar dropdowns: delegated so they survive card re-renders
    document.addEventListener('click', (e) => {
        const toggle = e.target.closest('.calendar-menu-toggle');
        const menu = toggle ? toggle.nextElementSibling : null;
        const wasOpen = menu && !menu.classList.contains('hidden');

        closeCalendarMenus();

        if (menu && !wasOpen) {
            menu.classList.remove('hidden');
            // Lift the open menu above the controls on the cards below it
            menu.parentElement.classList.add('z-30');
            toggle.setAttribute('aria-expanded', 'true');
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeCalendarMenus();
    });

    // Share buttons: delegated so they survive card re-renders
    document.addEventListener('click', (e) => {
        const button = e.target.closest('.share-button');
        if (button) shareConcert(button);
    });

    window.addEventListener('hashchange', showConcertFromHash);

    // Region filter chips: delegated because the row re-renders on each click
    document.getElementById('region-filter').addEventListener('click', (e) => {
        const chip = e.target.closest('.region-chip');
        if (!chip) return;
        activeRegion = chip.dataset.region;
        renderUpcoming();
        // Re-rendering replaced the clicked chip, so hand focus to its successor
        const next = document.querySelector(`.region-chip[data-region="${activeRegion}"]`);
        if (next) next.focus();
    });

    // Add click handlers to tab buttons
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            switchTab(button.dataset.tab);
        });
    });

    // Initialize Lucide icons after content is loaded
    setTimeout(() => {
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }, 100);
});
