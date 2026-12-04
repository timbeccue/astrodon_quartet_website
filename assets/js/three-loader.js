// Loads three.js on demand from a pinned CDN build, once per page.
// Pages only pay for it when a three.js feature actually runs.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js';

let threePromise = null;

export function loadThree() {
    threePromise ??= import(THREE_URL);
    return threePromise;
}

export function webglAvailable() {
    try {
        const canvas = document.createElement('canvas');
        return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
        return false;
    }
}
