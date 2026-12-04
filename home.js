// Homepage: featured upcoming concert + scroll-driven hero dissolve.
// Loaded with `defer` after components.js and utils.js.
(function() {
    // ---- Icons (inline copies of the Lucide icons this page uses) ----

    const ICON_PATHS = {
        'music': '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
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

    const ALL_CONCERTS_LINK = 'inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-gray-900 font-semibold rounded-lg hover:border-accent hover:text-accent transition-colors no-underline';

    // Same anatomy as a card on the concerts page (date block, city label, name,
    // time and place), set larger and without the box
    function renderConcert(concert, isNext) {
        const [year, month, day] = concert.date.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        const monthLabel = date.toLocaleDateString('en-US', { month: 'short' });
        const weekdayLabel = date.toLocaleDateString('en-US', { weekday: 'short' });
        const yearHTML = year !== new Date().getFullYear()
            ? `<div class="text-xs md:text-sm font-semibold text-gray-500 mt-0.5">${year}</div>`
            : '';

        // A place name links to Google Maps when a link is provided
        const mapLink = text => concert['google-maps']
            ? `<a href="${concert['google-maps']}" class="underline underline-offset-4 decoration-gray-300 hover:text-accent hover:decoration-accent transition-colors" target="_blank" rel="noopener">${text}</a>`
            : `<span>${text}</span>`;

        // When the location is nothing but the city, the city label carries the map link
        const locationIsCity = concert.city && concert.location === concert.city;
        const cityHTML = concert.city
            ? `<span class="inline-flex items-center gap-1 text-xs md:text-sm font-bold tracking-wider uppercase text-gray-900">
                    ${icon('map-pin', 'w-3.5 h-3.5 flex-shrink-0 text-accent')}
                    ${locationIsCity ? mapLink(concert.city) : concert.city}
                </span>`
            : '';
        const timeAndPlaceHTML = [concert.time, locationIsCity ? '' : mapLink(concert.location)].filter(Boolean)
            .join(' <span class="text-gray-400 mx-1" aria-hidden="true">·</span> ');

        // Composers on the program, each named once
        const composers = [...new Set((concert.program || []).map(item => item.composer))];
        const programHTML = composers.length
            ? `<p class="flex items-start gap-2 mt-3 text-sm md:text-base text-gray-600">
                    ${icon('music', 'w-4 h-4 flex-shrink-0 mt-1 text-gray-500')}
                    <span>${composers.join(', ')}</span>
                </p>`
            : '';

        // Partnership credit with optional logo
        const partnerHTML = concert.partner
            ? `<div class="flex items-center gap-2 mt-3">
                    ${concert.partner.logo ? `<img src="${concert.partner.logo}" alt="" class="w-12 h-12 object-contain flex-shrink-0">` : ''}
                    <span class="text-sm md:text-base text-gray-500 italic">${concert.partner.text}</span>
                </div>`
            : '';

        const infoHTML = concert.info
            ? `<a href="${concert.info}" class="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gray-900 border border-gray-900 text-white font-semibold rounded-lg hover:bg-accent hover:border-accent transition-colors no-underline" target="_blank" rel="noopener" aria-label="Event details for ${concert.name.replace(/"/g, '&quot;')} (opens in a new tab)">Event details ${icon('external-link', 'w-4 h-4')}</a>`
            : '';

        return `
            <div class="flex flex-col md:flex-row md:items-center gap-8 md:gap-12">
                <div class="flex items-start gap-5 md:gap-8 min-w-0 flex-1">
                    <div class="flex-shrink-0 pr-5 md:pr-8 border-r border-gray-200 text-center">
                        <span class="sr-only">${formatDate(concert.date)}</span>
                        <div aria-hidden="true">
                            <div class="text-sm md:text-base font-bold tracking-widest uppercase text-accent">${monthLabel}</div>
                            <div class="text-6xl md:text-7xl font-bold text-gray-900 leading-none my-1">${day}</div>
                            <div class="text-xs md:text-sm font-semibold tracking-wider uppercase text-gray-500">${weekdayLabel}</div>
                            ${yearHTML}
                        </div>
                    </div>
                    <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                            <h2 class="text-xs font-bold tracking-widest uppercase text-gray-900 bg-mark px-1.5 py-0.5 rounded-sm">${isNext ? 'Next concert' : 'Upcoming concert'}</h2>
                            ${cityHTML}
                        </div>
                        <h3 class="text-2xl md:text-4xl font-bold text-gray-900">${concert.name}</h3>
                        ${timeAndPlaceHTML ? `<p class="text-base md:text-lg text-gray-600 mt-2">${timeAndPlaceHTML}</p>` : ''}
                        ${programHTML}
                        ${partnerHTML}
                    </div>
                </div>
                <div class="flex flex-col sm:flex-row md:flex-col gap-3 flex-shrink-0">
                    ${infoHTML}
                    <a href="/concerts" class="${ALL_CONCERTS_LINK}">See all concerts</a>
                </div>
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
                ? renderConcert(homepageConcert, homepageConcert === upcoming[0])
                : `<div class="flex flex-wrap items-center justify-between gap-6">
                        <p class="text-xl text-gray-600">No concerts on the calendar right now. New dates are added as they are confirmed.</p>
                        <a href="/concerts" class="${ALL_CONCERTS_LINK}">See past concerts</a>
                    </div>`;
        })
        .catch(error => {
            console.error('Error loading concert data:', error);
        })
        // The concert block changes the pinned block's height
        .finally(updateDissolveLayout);
})();
