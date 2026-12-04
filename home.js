// Homepage: featured upcoming concert + scroll-driven hero dissolve.
// Loaded with `defer` after components.js and utils.js.
(function() {
    // ---- Icons (inline copies of the Lucide icons this page uses) ----

    const ICON_PATHS = {
        'calendar': '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>',
        'clock': '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
        'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'
    };

    function icon(name, classes) {
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="${classes}">${ICON_PATHS[name]}</svg>`;
    }

    // ---- Scroll dissolve ----

    const dissolveContainer = document.querySelector('.dissolve-container');
    const dissolveSticky = document.querySelector('.dissolve-sticky');
    const topImage = document.getElementById('topImage');
    const textOverlay = document.getElementById('textOverlay');
    const darkOverlay = document.getElementById('darkOverlay');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Fractions of the scroll track over which the photo cross-fades and the title fades in
    const dissolveStart = 0;
    const dissolveEnd = 0.75;
    const textStart = 0.25;
    const textEnd = 0.55;
    const stickyReleaseBuffer = 8;

    // Requested scroll-track height in vh. Touch screens get a longer track because
    // a swipe travels further than a mouse wheel tick.
    const TOUCH_TRACK_VH = 275;
    const MOUSE_TRACK_VH = 200;

    function requestedTrackVh() {
        const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        return hasTouch ? TOUCH_TRACK_VH : MOUSE_TRACK_VH;
    }

    // Sizes the scroll track. It is never shorter than what the dissolve needs to
    // finish before the pinned block (photo + concert section) is released.
    function updateDissolveLayout() {
        if (reducedMotion.matches) {
            // tailwind-input.css shows the final state without pinning
            dissolveContainer.style.height = '';
            topImage.style.opacity = '';
            textOverlay.style.opacity = '';
            darkOverlay.style.opacity = '';
            return;
        }

        const windowHeight = window.innerHeight;
        const requestedHeightPx = (requestedTrackVh() / 100) * windowHeight;
        const stickyHeight = dissolveSticky.offsetHeight;
        const navbarHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navbar-height')) || 0;
        const minimumHeightPx = Math.ceil(
            (stickyHeight + navbarHeight - (dissolveEnd * windowHeight)) / (1 - dissolveEnd)
        ) + stickyReleaseBuffer;

        dissolveContainer.style.height = `${Math.max(requestedHeightPx, minimumHeightPx, windowHeight + 1)}px`;
        renderDissolve();
    }

    function fadeProgress(progress, start, end) {
        return Math.max(0, Math.min(1, (progress - start) / (end - start)));
    }

    function renderDissolve() {
        if (reducedMotion.matches) {
            return;
        }

        const containerRect = dissolveContainer.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, -containerRect.top / (containerRect.height - window.innerHeight)));
        const textOpacity = fadeProgress(progress, textStart, textEnd);

        topImage.style.opacity = 1 - fadeProgress(progress, dissolveStart, dissolveEnd);
        textOverlay.style.opacity = textOpacity;
        darkOverlay.style.opacity = textOpacity;
    }

    // At most one update per frame while scrolling
    let frameRequested = false;
    window.addEventListener('scroll', () => {
        if (frameRequested) {
            return;
        }
        frameRequested = true;
        requestAnimationFrame(() => {
            frameRequested = false;
            renderDissolve();
        });
    }, { passive: true });

    // The hero pins just below the navbar, which components.js injects asynchronously
    function setNavbarHeight() {
        const navbar = document.querySelector('nav');
        if (navbar) {
            document.documentElement.style.setProperty('--navbar-height', `${navbar.offsetHeight}px`);
        }
        updateDissolveLayout();
    }

    document.addEventListener('navbar:loaded', setNavbarHeight);
    window.addEventListener('resize', setNavbarHeight);
    window.addEventListener('load', updateDissolveLayout);
    reducedMotion.addEventListener('change', updateDissolveLayout);
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(updateDissolveLayout);
    }
    setNavbarHeight();

    // ---- Featured upcoming concert ----

    function renderConcert(concert) {
        // Location links to Google Maps when a link is provided
        const locationHTML = concert['google-maps']
            ? `<a href="${concert['google-maps']}" class="text-gray-700 hover:text-gray-900 underline" target="_blank" rel="noopener">${concert.location}</a>`
            : `<span class="text-gray-700">${concert.location}</span>`;

        const timeHTML = concert.time
            ? `<span class="text-gray-400">•</span>${icon('clock', 'w-5 h-5 text-gray-500')}<span class="text-gray-700">${concert.time}</span>`
            : '';

        // Partnership credit with optional logo
        const partnerHTML = concert.partner
            ? `<div class="flex items-center gap-2 mt-2">
                    ${concert.partner.logo ? `<img src="${concert.partner.logo}" alt="" class="w-12 h-12 object-contain flex-shrink-0">` : ''}
                    <span class="text-sm md:text-base text-gray-500 italic">${concert.partner.text}</span>
                </div>`
            : '';

        const infoHTML = concert.info
            ? `<a href="${concert.info}" class="inline-flex items-center gap-1 mt-3 text-sm text-blue-600 hover:text-blue-800 hover:underline transition-colors" target="_blank" rel="noopener">More Info ${icon('external-link', 'w-3 h-3')}</a>`
            : '';

        return `
            <h3 class="text-2xl md:text-3xl font-semibold text-gray-900 mb-4">${concert.name}</h3>
            <div class="flex flex-col gap-2 text-base md:text-lg">
                <div class="flex items-center gap-2">
                    ${icon('calendar', 'w-5 h-5 text-gray-500')}
                    <span class="text-gray-700">${formatDate(concert.date)}</span>
                    ${timeHTML}
                </div>
                <div class="flex items-center gap-2">
                    ${icon('map-pin', 'w-5 h-5 text-gray-500')}
                    ${locationHTML}
                </div>
                ${partnerHTML}
                ${infoHTML}
            </div>
        `;
    }

    fetch('assets/data/concerts-data.json')
        .then(response => response.json())
        .then(data => {
            const { upcoming } = sortConcertsByDateTime(data.concerts || []);

            // MusicEvent structured data for search engines (from utils.js)
            injectConcertSchema(upcoming);

            // Soonest concert flagged "featured", or the soonest overall if none are flagged
            const homepageConcert = upcoming.find(concert => concert.featured) || upcoming[0];

            document.getElementById('next-concert').innerHTML = homepageConcert
                ? renderConcert(homepageConcert)
                : '<p class="text-xl text-gray-500 italic">No upcoming concerts scheduled at this time.</p>';
        })
        .catch(error => {
            console.error('Error loading concert data:', error);
        })
        // The concert block changes the pinned block's height
        .finally(updateDissolveLayout);
})();
