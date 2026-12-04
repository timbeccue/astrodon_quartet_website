/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './*.html',
        './components/*.html',
        './*.js',
        './components/*.js'
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Manrope', 'sans-serif'],
            },
            colors: {
                // Fixed paints sampled from the Graffiti Alley photos: the four strings
                // in the footer and on the About page, and the nav underline.
                alley: {
                    blue: '#2358C4',
                    orchid: '#D162DB',
                    lime: '#B9D53A',
                    yellow: '#F3D52A',
                },
                // Role colours, set by CSS variables in tailwind-input.css so a page can
                // take them from its own photo. accent: things you can act on (the only
                // one dark enough for text on white). mark: "you are here". note: quiet badges.
                accent: 'rgb(var(--accent) / <alpha-value>)',
                mark: 'rgb(var(--mark) / <alpha-value>)',
                note: 'rgb(var(--note) / <alpha-value>)',
            },
        }
    },
    plugins: [],
}
