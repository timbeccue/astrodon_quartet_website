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
            const response = await fetch('/components/navbar');
            const html = await response.text();
            document.body.insertAdjacentHTML('afterbegin', html);
            // Drops the placeholder space in tailwind-input.css now the real navbar is here
            document.body.classList.add('navbar-loaded');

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
                    const isOpen = !mobileMenu.classList.toggle('hidden');
                    mobileMenuButton.setAttribute('aria-expanded', String(isOpen));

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
            const response = await fetch('/components/footer');
            const html = await response.text();
            document.body.insertAdjacentHTML('beforeend', html);
            setupSignupModal();
            setupAstrodonEgg();
        } catch (error) {
            console.error('Error loading footer:', error);
        }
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
