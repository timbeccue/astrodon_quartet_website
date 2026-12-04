// Easter egg: a small low-poly Astrodon (Maryland's state dinosaur, and the
// quartet's namesake) walks along the top string of the footer, stops halfway
// to look at you, and wanders off. Each footfall twangs the string.
//
// Summoned by tapping "Astrodon" in the footer copyright, the Konami code
// (↑ ↑ ↓ ↓ ← → ← → B A) or typing "astrodon"; components.js wires all three.
// three.js only loads when it's summoned. Skipped under prefers-reduced-motion.

import { loadThree, webglAvailable } from './three-loader.js';

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
const WORD = 'astrodon';
const CANVAS_HEIGHT = 170;     // room above the string for the neck
const SPEED = 80;              // px per second
const STRIDE = 0.95;           // seconds per gait cycle
const LEG_SWING = 0.42;        // radians each leg swings either side of upright
const PAUSE = 2.6;             // seconds spent looking at the visitor
const TOP_STRING_Y = 8 / 40;   // the top footer string's height in the svg's viewBox
const YAW = -0.35;             // turns the dinosaur a little toward the viewer

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let walking = false;

const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = t => Math.min(1, Math.max(0, t));

// Tube along a curve whose radius tapers from r0 to r1 (the neck and tail)
function taperedTube(THREE, points, r0, r1, material, segments = 10, radial = 7) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)));
    const geometry = new THREE.TubeGeometry(curve, segments, 1, radial, false);
    const position = geometry.attributes.position;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const centre = curve.getPointAt(t);
        const radius = r0 + (r1 - r0) * t;
        for (let j = 0; j <= radial; j++) {
            const index = i * (radial + 1) + j;
            position.setXYZ(
                index,
                centre.x + (position.getX(index) - centre.x) * radius,
                centre.y + (position.getY(index) - centre.y) * radius,
                centre.z + (position.getZ(index) - centre.z) * radius
            );
        }
    }
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
}

function ellipsoid(THREE, [rx, ry, rz], material, detail = [10, 7]) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, ...detail), material);
    mesh.scale.set(rx, ry, rz);
    return mesh;
}

// Built facing +x with its feet on y = 0, in CSS pixels
function buildAstrodon(THREE) {
    const skin = new THREE.MeshStandardMaterial({ color: 0x8fb339, roughness: 0.85, flatShading: true });
    const spots = new THREE.MeshStandardMaterial({ color: 0x6d8f27, roughness: 0.9, flatShading: true });
    const dark = new THREE.MeshBasicMaterial({ color: 0x1f2937 });

    const dino = new THREE.Group();
    const body = new THREE.Group();
    dino.add(body);

    const torso = ellipsoid(THREE, [40, 22, 19], skin);
    torso.position.set(0, 56, 0);
    torso.rotation.z = 0.12;
    body.add(torso);
    [[-8, 66, 15, 5], [10, 70, 14, 4], [-22, 60, 15, 3.5], [6, 74, -12, 4.5], [-14, 66, -15, 4]].forEach(([x, y, z, r]) => {
        const spot = ellipsoid(THREE, [r, r, 1.6], spots, [6, 4]);
        spot.position.set(x, y, z);
        spot.lookAt(x, y, z * 3);
        body.add(spot);
    });

    // Neck, with the head at its tip, pivots at the shoulders so it can lift and sway
    const neck = new THREE.Group();
    neck.position.set(28, 66, 0);
    neck.add(taperedTube(THREE, [[-4, -6], [10, 18], [22, 50], [30, 78]], 11, 5, skin));
    body.add(neck);

    const head = new THREE.Group();
    head.position.set(30, 80, 0);
    neck.add(head);
    const skull = ellipsoid(THREE, [11, 6.5, 6.5], skin, [8, 6]);
    skull.position.set(6, 0, 0);
    skull.rotation.z = -0.25;
    head.add(skull);
    const eyes = [5.6, -5.6].map(z => {
        const eye = ellipsoid(THREE, [1.4, 1.4, 1.4], dark, [6, 4]);
        eye.position.set(8, 2.8, z);
        head.add(eye);
        return eye;
    });

    const tail = new THREE.Group();
    tail.position.set(-36, 54, 0);
    tail.add(taperedTube(THREE, [[4, 2], [-28, -6], [-60, -6], [-92, 4]], 13, 1.5, skin, 12));
    body.add(tail);

    // Legs pivot at hip and shoulder; the walk is a lateral-sequence gait like sauropod trackways
    const legs = [
        { x: 24, y: 52, z: 11, length: 52, top: 6.5, bottom: 5.5, phase: 0.25 },   // left front
        { x: 24, y: 52, z: -11, length: 52, top: 6.5, bottom: 5.5, phase: 0.75 },  // right front
        { x: -24, y: 46, z: 12, length: 46, top: 8, bottom: 6, phase: 0 },         // left hind
        { x: -24, y: 46, z: -12, length: 46, top: 8, bottom: 6, phase: 0.5 }       // right hind
    ].map(leg => {
        const pivot = new THREE.Group();
        pivot.position.set(leg.x, leg.y, leg.z);
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(leg.top, leg.bottom, leg.length, 7), skin);
        limb.position.y = -leg.length / 2;
        pivot.add(limb);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(leg.bottom + 1.5, leg.bottom + 2, 4, 7), skin);
        foot.position.y = -leg.length + 2;
        pivot.add(foot);
        dino.add(pivot);
        return { ...leg, pivot, lastPhase: leg.phase };
    });

    dino.rotation.set(0.2, YAW, 0);
    return { dino, body, neck, head, tail, legs, eyes };
}

function pluckFooterString(svg, fraction, pull) {
    svg?.dispatchEvent(new CustomEvent('pluck', { detail: { string: 0, fraction, pull } }));
}

export async function walkAstrodon() {
    if (walking || reducedMotion.matches || !webglAvailable()) return;
    const footer = document.querySelector('footer');
    const strings = document.getElementById('footer-strings');
    if (!footer || !strings) return;
    walking = true;

    try {
        const THREE = await loadThree();

        // Bring the footer into view first if the visitor is further up the page
        if (footer.getBoundingClientRect().top > window.innerHeight - 80) {
            footer.scrollIntoView({ behavior: 'smooth', block: 'end' });
            await new Promise(resolve => setTimeout(resolve, 700));
        }

        if (getComputedStyle(footer).position === 'static') footer.style.position = 'relative';
        const width = footer.clientWidth;
        // SVG elements have no offsetTop, so measure against the footer's box
        const stringsBox = strings.getBoundingClientRect();
        const stringTop = stringsBox.top - footer.getBoundingClientRect().top - footer.clientTop + stringsBox.height * TOP_STRING_Y;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, CANVAS_HEIGHT);
        renderer.setClearColor(0x000000, 0);
        const canvas = renderer.domElement;
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, {
            position: 'absolute', left: '0', top: `${stringTop - CANVAS_HEIGHT}px`,
            width: `${width}px`, height: `${CANVAS_HEIGHT}px`, pointerEvents: 'none', zIndex: '10'
        });
        footer.appendChild(canvas);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(0, width, CANVAS_HEIGHT, 0, 1, 2000);
        camera.position.z = 500;
        scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a7a, 2.2));
        const sun = new THREE.DirectionalLight(0xffffff, 2);
        sun.position.set(-1, 2, 2);
        scene.add(sun);

        const parts = buildAstrodon(THREE);
        const { dino, body, neck, head, tail, legs, eyes } = parts;
        scene.add(dino);

        const startX = -150;
        const endX = width + 170;
        const pauseX = width * (width > 600 ? 0.42 : 0.5);

        let x = startX;
        let gait = 0;
        let stride = 1;          // 1 while walking, eases to 0 to stand still
        let pauseStart = null;   // seconds; set once the pause begins
        let paused = false;
        let last = null;

        await new Promise(resolve => {
            function frame(nowMs) {
                const now = nowMs / 1000;
                const dt = last === null ? 0 : Math.min(0.05, now - last);
                last = now;

                // Stop halfway, look at the visitor, then carry on
                if (pauseStart === null && x >= pauseX) {
                    pauseStart = now;
                    paused = true;
                }
                const pauseTime = pauseStart === null ? 0 : now - pauseStart;
                if (paused && pauseTime > PAUSE) paused = false;
                stride += ((paused ? 0 : 1) - stride) * Math.min(1, dt * 6);

                x += SPEED * stride * dt;
                gait += (dt * stride) / STRIDE;

                dino.position.x = x;
                body.position.y = 1.4 * Math.sin(gait * 4 * Math.PI) * stride;
                neck.rotation.z = 0.04 * Math.sin(gait * 2 * Math.PI) * stride;
                tail.rotation.y = 0.18 * Math.sin(gait * 2 * Math.PI + 1) * stride + 0.12 * Math.sin(now * 2.2) * (1 - stride);
                tail.rotation.z = 0.05 * Math.sin(gait * 2 * Math.PI);

                legs.forEach(leg => {
                    const phase = (gait + leg.phase) % 1;
                    leg.pivot.rotation.z = LEG_SWING * Math.sin(phase * 2 * Math.PI) * stride;
                    // Foot comes down at the front of its swing
                    if (stride > 0.5 && leg.lastPhase < 0.25 && phase >= 0.25) {
                        const footX = x + leg.x * Math.cos(YAW);
                        if (footX > 0 && footX < width) pluckFooterString(strings, footX / width, leg.x < 0 ? 2.5 : 1.8);
                    }
                    leg.lastPhase = phase;
                });

                // The look: lift the neck a little, turn the head to face out of the page, blink
                const look = pauseStart === null ? 0 : ease(clamp01(pauseTime / 0.5)) * (1 - ease(clamp01((pauseTime - 2) / 0.5)));
                neck.rotation.z += 0.1 * look;
                head.rotation.y = -1.25 * look;
                head.rotation.z = 0.15 * look;
                const blinking = pauseTime > 1.1 && pauseTime < 1.24;
                eyes.forEach(eye => eye.scale.setY(blinking ? 0.15 : 1.4));

                renderer.render(scene, camera);
                if (x < endX) requestAnimationFrame(frame);
                else resolve();
            }
            requestAnimationFrame(frame);
        });

        scene.traverse(object => {
            object.geometry?.dispose();
            object.material?.dispose();
        });
        renderer.dispose();
        canvas.remove();
    } finally {
        walking = false;
    }
}

// Konami code or typing "astrodon" anywhere outside a form field
export function installAstrodonEgg() {
    let konamiIndex = 0;
    let typed = '';
    document.addEventListener('keydown', event => {
        const target = event.target;
        if (target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
        const key = event.key.toLowerCase();

        if (key === KONAMI[konamiIndex]) konamiIndex += 1;
        else if (key === 'arrowup') konamiIndex = konamiIndex === 2 ? 2 : 1;   // ↑ ↑ ↑ still leaves ↑ ↑ typed
        else konamiIndex = 0;
        if (konamiIndex === KONAMI.length) {
            konamiIndex = 0;
            walkAstrodon();
        }

        if (key.length === 1) {
            typed = (typed + key).slice(-WORD.length);
            if (typed === WORD) {
                typed = '';
                walkAstrodon();
            }
        }
    });
}
