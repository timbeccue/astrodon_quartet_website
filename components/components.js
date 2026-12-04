// Component loader for navbar and footer
(function() {
    // Get current page name from URL
    function getCurrentPage() {
        const path = window.location.pathname;
        const page = path.split('/').pop().replace('.html', '') || 'index';
        return page;
    }

    // Load navbar
    async function loadNavbar() {
        try {
            const response = await fetch('/components/navbar.html');
            const html = await response.text();
            document.body.insertAdjacentHTML('afterbegin', html);

            // Highlight current page
            const currentPage = getCurrentPage();
            const links = document.querySelectorAll('.nav-link');
            links.forEach(link => {
                const linkPage = link.getAttribute('data-page');
                if (linkPage === currentPage) {
                    link.classList.remove('text-gray-500');
                    link.classList.add('text-gray-900', 'font-medium');
                    link.setAttribute('aria-current', 'page');
                }
            });

            // Mobile menu toggle functionality
            const mobileMenuButton = document.getElementById('mobile-menu-button');
            const mobileMenu = document.getElementById('mobile-menu');
            const hamburgerIcon = document.getElementById('hamburger-icon');
            const closeIcon = document.getElementById('close-icon');

            if (mobileMenuButton && mobileMenu) {
                mobileMenuButton.addEventListener('click', function() {
                    // Toggle menu visibility
                    mobileMenu.classList.toggle('hidden');

                    // Toggle icons
                    hamburgerIcon.classList.toggle('hidden');
                    closeIcon.classList.toggle('hidden');
                });
            }

            // Lets pages that depend on the navbar's size (the homepage hero) measure it
            document.dispatchEvent(new CustomEvent('navbar:loaded'));
        } catch (error) {
            console.error('Error loading navbar:', error);
        }
    }

    // Load footer
    async function loadFooter() {
        try {
            const response = await fetch('/components/footer.html');
            const html = await response.text();
            document.body.insertAdjacentHTML('beforeend', html);
            setupSignupModal();
            setupFooterStrings();
            setupAstrodonEgg();
        } catch (error) {
            console.error('Error loading footer:', error);
        }
    }

    // Footer strings: each one twangs when the pointer crosses it, like a plucked
    // string. Purely decorative; they stay still under prefers-reduced-motion.
    function setupFooterStrings() {
        const svg = document.getElementById('footer-strings');
        if (!svg) return;

        const VIEW_WIDTH = 1000;   // matches the svg's viewBox width
        const MAX_PULL = 7;        // px a string can be pulled off its rest line
        const DECAY_MS = 420;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

        // Thicker strings swing more slowly, as on the instruments
        const strings = [...svg.querySelectorAll('path')].map((path, index) => ({
            path,
            y: Number(path.dataset.y),
            period: 70 + index * 18,
            pull: 0,
            x: VIEW_WIDTH / 2,
            start: 0
        }));

        function draw(string, offset) {
            // A quadratic curve peaks at half its control point's offset
            string.path.setAttribute('d', `M0 ${string.y} Q${string.x} ${string.y + offset * 2} ${VIEW_WIDTH} ${string.y}`);
        }

        let animating = false;
        function tick(now) {
            let active = false;
            strings.forEach(string => {
                if (!string.pull) return;
                const elapsed = now - string.start;
                const swing = string.pull * Math.exp(-elapsed / DECAY_MS) * Math.cos((2 * Math.PI * elapsed) / string.period);
                if (elapsed > DECAY_MS * 5) {
                    string.pull = 0;
                    draw(string, 0);
                } else {
                    draw(string, swing);
                    active = true;
                }
            });
            animating = active;
            if (active) requestAnimationFrame(tick);
        }

        function pluck(string, x, pull) {
            string.x = x;
            string.pull = pull;
            string.start = performance.now();
            if (!animating) {
                animating = true;
                requestAnimationFrame(tick);
            }
        }

        let lastY = null;
        svg.addEventListener('pointermove', event => {
            if (reducedMotion.matches) return;
            const rect = svg.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH;
            const y = event.clientY - rect.top;
            if (lastY !== null) {
                const speed = Math.abs(y - lastY);
                strings.forEach(string => {
                    // Crossed this string since the last event: pull it the way the pointer was moving
                    if ((lastY - string.y) * (y - string.y) < 0) {
                        pluck(string, x, Math.sign(y - lastY) * Math.min(MAX_PULL, 2.5 + speed * 0.6));
                    }
                });
            }
            lastY = y;
        });
        svg.addEventListener('pointerleave', () => {
            lastY = null;
        });

        // Lets other scripts pluck a string: detail { string: index from the top, fraction: 0-1 along it, pull: px }
        svg.addEventListener('pluck', event => {
            const { string: index, fraction, pull } = event.detail;
            if (reducedMotion.matches || !strings[index]) return;
            pluck(strings[index], fraction * VIEW_WIDTH, Math.max(-MAX_PULL, Math.min(MAX_PULL, pull)));
        });
    }

    // Easter egg: tapping "Astrodon" in the footer copyright, typing "astrodon" or the
    // Konami code sends a little dinosaur along the top string. The module is small;
    // three.js itself only loads when the dinosaur is summoned.
    function setupAstrodonEgg() {
        const loadEgg = () => import('/assets/js/astrodon-egg.js');
        document.getElementById('footer-astrodon')?.addEventListener('click', () => {
            loadEgg().then(egg => egg.walkAstrodon());
        });
        const whenIdle = window.requestIdleCallback || (callback => setTimeout(callback, 2000));
        whenIdle(() => loadEgg().then(egg => egg.installAstrodonEgg()));
    }

    // Footer "Join our mailing list" link: opens the Kit signup form in a modal
    function setupSignupModal() {
        const uid = 'c8c41a4f69';
        const link = document.getElementById('signup-link');
        const dialog = document.getElementById('signup-dialog');
        const content = document.getElementById('signup-content');

        function loadForm() {
            const script = document.createElement('script');
            script.async = true;
            script.dataset.uid = uid;
            script.src = `https://astrodon-quartet.kit.com/${uid}/index.js`;
            script.onerror = function() {
                content.innerHTML = '<p class="p-8 pr-12 text-gray-600">The signup form couldn\'t load. Please email us at <a href="mailto:contact@astrodonquartet.com" class="underline">contact@astrodonquartet.com</a> and we\'ll add you to the list.</p>';
            };
            content.replaceChildren(script);
        }

        link.addEventListener('click', function() {
            // Pages that already show the form inline jump to it and blink an outline around it
            const inlineForm = document.querySelector(`main [data-uid="${uid}"]`);
            if (inlineForm) {
                inlineForm.scrollIntoView({ block: 'center' });
                inlineForm.querySelector('input[type="email"], input[name="email_address"]')?.focus();
                // Removing the class and forcing a reflow restarts the animation on repeat clicks
                inlineForm.classList.remove('signup-highlight');
                void inlineForm.offsetWidth;
                inlineForm.classList.add('signup-highlight');
                return;
            }

            if (!content.querySelector(`[data-uid="${uid}"]`)) {
                loadForm();
            }
            dialog.showModal();
        });

        document.getElementById('signup-close').addEventListener('click', function() {
            dialog.close();
        });

        // Clicking the backdrop closes the modal
        dialog.addEventListener('click', function(event) {
            if (event.target === dialog) {
                dialog.close();
            }
        });
    }

    // Load components when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            loadNavbar();
            loadFooter();
        });
    } else {
        loadNavbar();
        loadFooter();
    }
})();
