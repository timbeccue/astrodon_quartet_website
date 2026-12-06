// Shared utility functions for the Astrodon Quartet website

/**
 * Format a date string (YYYY-MM-DD) for display
 * Parses date components to avoid UTC timezone issues
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {string} Formatted date string (e.g., "Monday, November 10, 2025")
 */
function formatDate(dateString) {
    // Parse the date components to avoid UTC timezone issues
    const [year, month, day] = dateString.split('-').map(Number);
    // Create date in local timezone (month is 0-indexed)
    const date = new Date(year, month - 1, day);
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

/**
 * Parse concert/event date and time into a Date object
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @param {string} timeString - Time string (e.g., "3:00 PM", "11:00 AM")
 * @returns {Date} Date object with the specified date and time
 */
function parseConcertDateTime(dateString, timeString) {
    // Parse date components to create in local timezone
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    if (timeString && timeString !== 'TBA') {
        // Parse time string (e.g., "3:00 PM", "11:00 AM")
        const timeMatch = timeString.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
        if (timeMatch) {
            let hours = parseInt(timeMatch[1]);
            const minutes = parseInt(timeMatch[2]);
            const meridiem = timeMatch[3].toUpperCase();

            // Convert to 24-hour format
            if (meridiem === 'PM' && hours !== 12) {
                hours += 12;
            } else if (meridiem === 'AM' && hours === 12) {
                hours = 0;
            }

            date.setHours(hours, minutes, 0, 0);
        } else {
            // If time format is not recognized, set to end of day to be safe
            date.setHours(23, 59, 59, 999);
        }
    } else {
        // If no time specified, set to end of day so it stays in upcoming until the day passes
        date.setHours(23, 59, 59, 999);
    }

    return date;
}

/**
 * Stable anchor for a concert on the concerts page: its date plus its name as
 * a slug ("2026-12-12-unlv-chamber-music-series"). Used as the card's id, so
 * /concerts#<anchor> links straight to it.
 * @param {Object} concert - Concert object with date and name
 * @returns {string} Anchor id
 */
function getConcertAnchor(concert) {
    const slug = concert.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${concert.date}-${slug}`;
}

/**
 * Venue plus city for calendar entries and structured data. Appends the
 * concert's "city" when the location text doesn't already include it
 * (e.g. "Grusin Music Hall, University of Colorado Boulder" + "Boulder, CO").
 * @param {Object} concert - Concert object with location and optional city
 * @returns {string} Location string that names the city
 */
function getFullLocation(concert) {
    if (!concert.city || concert.location.includes(concert.city)) {
        return concert.location;
    }
    return `${concert.location}, ${concert.city}`;
}

// Province codes that end a Canadian concert's "city" field ("Halifax, NS")
const CANADIAN_PROVINCES = ['AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT'];

/**
 * Structured address for a concert's JSON-LD. City, region and country come
 * from the "city" field ("Boulder, CO"). Street and postal code are added when
 * the Google Maps link's query reads "Venue, 123 Street, City, ST 12345".
 * Concerts without a usable "city" fall back to the plain location text.
 * @param {Object} concert - Concert object
 * @returns {Object|string} schema.org PostalAddress, or the location text
 */
function getConcertAddress(concert) {
    const cityParts = (concert.city || '').split(',').map(part => part.trim());
    if (cityParts.length < 2) {
        return getFullLocation(concert);
    }

    const region = cityParts.pop();
    const locality = cityParts.join(', ');
    const address = {
        '@type': 'PostalAddress',
        'addressLocality': locality
    };

    // A two-letter code is a US state or Canadian province; anything else is a country name
    if (/^[A-Z]{2}$/.test(region)) {
        address.addressRegion = region;
        address.addressCountry = CANADIAN_PROVINCES.includes(region) ? 'CA' : 'US';
    } else {
        address.addressCountry = region;
    }

    let mapsQuery = null;
    if (concert['google-maps']) {
        try {
            mapsQuery = new URL(concert['google-maps']).searchParams.get('query');
        } catch (error) {
            mapsQuery = null;
        }
    }
    if (mapsQuery) {
        const parts = mapsQuery.split(',').map(part => part.trim());
        const street = parts[parts.length - 3];
        const regionAndPostal = parts[parts.length - 1];
        if (parts.length >= 3
            && /^\d/.test(street)
            && parts[parts.length - 2] === locality
            && regionAndPostal.startsWith(`${region} `)) {
            address.streetAddress = street;
            address.postalCode = regionAndPostal.slice(region.length).trim();
        }
    }

    return address;
}

/**
 * Description for a concert's JSON-LD: the concert's own "description" when it
 * has one, otherwise a sentence built from its venue, program and note.
 * @param {Object} concert - Concert object
 * @returns {string} Plain-text description
 */
function getConcertDescription(concert) {
    if (concert.description) {
        return concert.description;
    }

    const sentences = [`The Astrodon Quartet performs at ${getFullLocation(concert)}.`];

    const program = concert.program || [];
    if (program.some(item => item.work)) {
        const pieces = program.map(item => (item.work ? `${item.composer}, ${item.work}` : item.composer));
        sentences.push(`Program: ${pieces.join('; ')}.`);
    } else if (program.length > 0) {
        sentences.push(`Music by ${program.map(item => item.composer).join(', ')}.`);
    }

    if (concert.note) {
        sentences.push(/[.!?]$/.test(concert.note) ? concert.note : `${concert.note}.`);
    }

    return sentences.join(' ');
}

/**
 * Inject MusicEvent structured data (JSON-LD) for upcoming concerts so
 * search engines can show them in event listings
 * @param {Array} upcomingConcerts - Array of upcoming concert objects
 */
function injectConcertSchema(upcomingConcerts) {
    if (!upcomingConcerts || upcomingConcerts.length === 0) {
        return;
    }

    const performer = {
        '@type': 'MusicGroup',
        'name': 'Astrodon Quartet',
        'url': 'https://www.astrodonquartet.com/'
    };

    const events = upcomingConcerts.map(concert => {
        // Build ISO 8601 startDate; omitted timezone is read as the venue's local time
        let startDate = concert.date;
        const timeMatch = concert.time ? concert.time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i) : null;
        if (timeMatch) {
            let hours = parseInt(timeMatch[1]);
            const minutes = timeMatch[2];
            const meridiem = timeMatch[3].toUpperCase();
            if (meridiem === 'PM' && hours !== 12) {
                hours += 12;
            } else if (meridiem === 'AM' && hours === 12) {
                hours = 0;
            }
            startDate += `T${String(hours).padStart(2, '0')}:${minutes}:00`;
        }

        const address = getConcertAddress(concert);
        const eventUrl = concert.info || `https://www.astrodonquartet.com/concerts#${getConcertAnchor(concert)}`;

        const event = {
            '@type': 'MusicEvent',
            'name': concert.name,
            'description': getConcertDescription(concert),
            'startDate': startDate,
            'eventStatus': 'https://schema.org/EventScheduled',
            'eventAttendanceMode': 'https://schema.org/OfflineEventAttendanceMode',
            'url': eventUrl,
            'image': ['https://www.astrodonquartet.com/assets/images/site-preview.jpg'],
            'location': {
                '@type': 'Place',
                'name': concert.location,
                'address': address
            },
            'performer': performer,
            'organizer': performer
        };

        // Multi-day events name their last day; a concert's own end time isn't in the data
        if (concert['end-date']) {
            event.endDate = concert['end-date'];
        }

        if (concert['google-maps']) {
            event.location.hasMap = concert['google-maps'];
        }

        const works = (concert.program || []).filter(item => item.work);
        if (works.length > 0) {
            event.workPerformed = works.map(item => ({
                '@type': 'MusicComposition',
                'name': item.work,
                'composer': { '@type': 'Person', 'name': item.composer }
            }));
        }

        if (concert.admission === 'free') {
            event.isAccessibleForFree = true;
            event.offers = {
                '@type': 'Offer',
                'price': '0',
                'priceCurrency': address.addressCountry === 'CA' ? 'CAD' : 'USD',
                'availability': 'https://schema.org/InStock',
                'url': eventUrl
            };
        } else if (concert.admission && concert.info) {
            // Ticketed or RSVP: the price isn't in the data, so the offer only links to the event page
            event.offers = {
                '@type': 'Offer',
                'url': concert.info
            };
        }

        return event;
    });

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': events
    });
    document.head.appendChild(script);
}

/**
 * Sort concerts/events into upcoming and past based on current date/time
 * @param {Array} events - Array of event objects with date and optional time properties
 * @returns {Object} Object with upcoming and past arrays
 */
function sortConcertsByDateTime(events) {
    const now = new Date();
    const upcoming = [];
    const past = [];

    events.forEach(event => {
        const eventDateTime = parseConcertDateTime(event.date, event.time);

        if (eventDateTime >= now) {
            upcoming.push(event);
        } else {
            past.push(event);
        }
    });

    // Sort upcoming events chronologically (earliest first)
    upcoming.sort((a, b) => {
        const dateA = parseConcertDateTime(a.date, a.time);
        const dateB = parseConcertDateTime(b.date, b.time);
        return dateA - dateB;
    });

    // Sort past events reverse chronologically (most recent first)
    past.sort((a, b) => {
        const dateA = parseConcertDateTime(a.date, a.time);
        const dateB = parseConcertDateTime(b.date, b.time);
        return dateB - dateA;
    });

    return { upcoming, past };
}
