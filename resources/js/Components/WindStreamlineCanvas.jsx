import React, { useEffect, useRef } from 'react';
import { interpolateWindAtLatLng, sampleZoomEarthRgb } from '@/Lib/wind';

const HEATMAP_W = 140;
const HEATMAP_H = 90;
const VIEWPORT_COLS = 44;
const VIEWPORT_ROWS = 28;
const MAX_PARTICLE_AGE = 85;
const FRAME_INTERVAL_MS = 50;
const FADE_FILL_STYLE = 'rgba(0, 0, 0, 0.95)';

/**
 * Kanvas Berlapis Ganda Bergaya Zoom Earth:
 * 1. Lapisan Bawah (Heatmap Kecepatan / Hembusan Angin): gradasi warna ungu -> biru -> toska -> kuning -> merah
 *    yang diinterpolasi secara halus dari grid Open-Meteo sehingga kecepatan angin langsung terlihat di seluruh peta.
 * 2. Lapisan Atas (White Streamline Animation): ribuan jejak partikel putih mengalir mengikuti arah vektor angin.
 */
export function WindStreamlineCanvas({
    mapInstance = null,
    isMapReady = false,
    windGrid = null,
    active = false,
    paused = false,
    windMode = 'gust',
}) {
    const heatmapCanvasRef = useRef(null);
    const streamlineCanvasRef = useRef(null);
    const pausedRef = useRef(paused);
    const windModeRef = useRef(windMode);
    const controlsRef = useRef({ start: () => {}, stop: () => {}, redrawHeatmap: () => {} });

    useEffect(() => {
        pausedRef.current = paused;
        if (paused) {
            controlsRef.current.stop();
        } else {
            controlsRef.current.start();
        }
    }, [paused]);

    useEffect(() => {
        windModeRef.current = windMode;
        controlsRef.current.redrawHeatmap();
    }, [windMode]);

    useEffect(() => {
        const heatCanvas = heatmapCanvasRef.current;
        const streamCanvas = streamlineCanvasRef.current;

        if (
            !heatCanvas ||
            !streamCanvas ||
            !mapInstance ||
            !isMapReady ||
            !active ||
            !windGrid ||
            !Array.isArray(windGrid.u)
        ) {
            if (heatCanvas) {
                heatCanvas.getContext('2d')?.clearRect(0, 0, heatCanvas.width, heatCanvas.height);
            }
            if (streamCanvas) {
                streamCanvas.getContext('2d')?.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
            }
            return undefined;
        }

        const heatCtx = heatCanvas.getContext('2d');
        const streamCtx = streamCanvas.getContext('2d');
        if (!heatCtx || !streamCtx) return undefined;

        const offscreen = document.createElement('canvas');
        offscreen.width = HEATMAP_W;
        offscreen.height = HEATMAP_H;
        const offCtx = offscreen.getContext('2d');

        let rafId = null;
        let isInteracting = false;
        let isDocHidden = typeof document !== 'undefined' ? document.hidden : false;
        let width = 0;
        let height = 0;
        let dpr = 1;
        let lastDrawTs = 0;

        const stride = VIEWPORT_COLS + 1;
        const fieldDx = new Float32Array((VIEWPORT_COLS + 1) * (VIEWPORT_ROWS + 1));
        const fieldDy = new Float32Array((VIEWPORT_COLS + 1) * (VIEWPORT_ROWS + 1));
        const fieldValid = new Uint8Array((VIEWPORT_COLS + 1) * (VIEWPORT_ROWS + 1));
        let particles = [];

        const renderHeatmapOverlay = () => {
            if (width <= 0 || height <= 0 || !offCtx) return;

            const imgData = offCtx.createImageData(HEATMAP_W, HEATMAP_H);
            const data = imgData.data;
            const useGust = windModeRef.current === 'gust';

            for (let py = 0; py < HEATMAP_H; py++) {
                const sy = ((py + 0.5) / HEATMAP_H) * height;
                for (let px = 0; px < HEATMAP_W; px++) {
                    const sx = ((px + 0.5) / HEATMAP_W) * width;
                    const ll = mapInstance.containerPointToLatLng([sx, sy]);
                    const sample = interpolateWindAtLatLng(windGrid, ll.lat, ll.lng);
                    const pIdx = (py * HEATMAP_W + px) * 4;

                    if (!sample) {
                        data[pIdx + 3] = 0;
                    } else {
                        const valKmh = useGust ? sample.gustKmh : sample.speedKmh;
                        const [r, g, b] = sampleZoomEarthRgb(valKmh);
                        data[pIdx] = r;
                        data[pIdx + 1] = g;
                        data[pIdx + 2] = b;
                        data[pIdx + 3] = 255;
                    }
                }
            }

            offCtx.putImageData(imgData, 0, 0);
            heatCtx.clearRect(0, 0, width, height);
            heatCtx.imageSmoothingEnabled = true;
            heatCtx.imageSmoothingQuality = 'high';
            heatCtx.drawImage(offscreen, 0, 0, width, height);
        };

        const buildViewportField = () => {
            if (width <= 0 || height <= 0) return;

            const zoom = mapInstance.getZoom() || 5;
            const pxScale = 0.62 * Math.pow(1.05, Math.max(-1, Math.min(6, zoom - 5)));

            for (let gy = 0; gy <= VIEWPORT_ROWS; gy++) {
                const py = (gy / VIEWPORT_ROWS) * height;
                for (let gx = 0; gx <= VIEWPORT_COLS; gx++) {
                    const px = (gx / VIEWPORT_COLS) * width;
                    const ll = mapInstance.containerPointToLatLng([px, py]);
                    const sample = interpolateWindAtLatLng(windGrid, ll.lat, ll.lng);

                    const idx = gy * stride + gx;
                    if (!sample) {
                        fieldDx[idx] = 0;
                        fieldDy[idx] = 0;
                        fieldValid[idx] = 0;
                    } else {
                        fieldDx[idx] = sample.u * pxScale;
                        fieldDy[idx] = -sample.v * pxScale;
                        fieldValid[idx] = 1;
                    }
                }
            }
        };

        const sampleViewport = (x, y) => {
            if (x < 0 || x > width || y < 0 || y > height) {
                return null;
            }
            const gx = (x / width) * VIEWPORT_COLS;
            const gy = (y / height) * VIEWPORT_ROWS;
            const ix = Math.min(VIEWPORT_COLS - 1, Math.max(0, Math.floor(gx)));
            const iy = Math.min(VIEWPORT_ROWS - 1, Math.max(0, Math.floor(gy)));
            const fx = gx - ix;
            const fy = gy - iy;

            const i00 = iy * stride + ix;
            const i10 = i00 + 1;
            const i01 = i00 + stride;
            const i11 = i01 + 1;

            if (!fieldValid[i00] && !fieldValid[i11]) {
                return null;
            }

            const dx0 = fieldDx[i00] + (fieldDx[i10] - fieldDx[i00]) * fx;
            const dx1 = fieldDx[i01] + (fieldDx[i11] - fieldDx[i01]) * fx;
            const vx = dx0 + (dx1 - dx0) * fy;

            const dy0 = fieldDy[i00] + (fieldDy[i10] - fieldDy[i00]) * fx;
            const dy1 = fieldDy[i01] + (fieldDy[i11] - fieldDy[i01]) * fx;
            const vy = dy0 + (dy1 - dy0) * fy;

            return { vx, vy };
        };

        const randomizeParticle = (p, randomAge = false) => {
            for (let attempt = 0; attempt < 10; attempt++) {
                const rx = Math.random() * width;
                const ry = Math.random() * height;
                if (sampleViewport(rx, ry) !== null) {
                    p.x = rx;
                    p.y = ry;
                    p.xt = rx;
                    p.yt = ry;
                    p.age = randomAge ? Math.floor(Math.random() * MAX_PARTICLE_AGE) : 0;
                    p.valid = true;
                    return p;
                }
            }
            p.x = Math.random() * width;
            p.y = Math.random() * height;
            p.xt = p.x;
            p.yt = p.y;
            p.age = randomAge ? Math.floor(Math.random() * MAX_PARTICLE_AGE) : 0;
            p.valid = false;
            return p;
        };

        const seedParticles = () => {
            const isSmall = width < 640;
            const multiplier = isSmall ? 1 / 440 : 1 / 320;
            const count = Math.min(2600, Math.max(350, Math.round(width * height * multiplier)));
            particles = new Array(count);
            for (let i = 0; i < count; i++) {
                particles[i] = randomizeParticle({ x: 0, y: 0, xt: 0, yt: 0, age: 0, valid: false }, true);
            }
        };

        const evolveAndDrawStep = () => {
            if (width <= 0 || height <= 0) return;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                if (p.age >= MAX_PARTICLE_AGE) {
                    randomizeParticle(p, false);
                }

                const s = sampleViewport(p.x, p.y);
                if (!s) {
                    randomizeParticle(p, false);
                    p.valid = false;
                    continue;
                }

                const stepMag = Math.hypot(s.vx, s.vy);
                let stepX = s.vx;
                let stepY = s.vy;
                if (stepMag > 0.001 && stepMag < 0.72) {
                    const boost = 0.72 / stepMag;
                    stepX *= boost;
                    stepY *= boost;
                }

                const xt = p.x + stepX;
                const yt = p.y + stepY;

                if (xt < 0 || xt > width || yt < 0 || yt > height) {
                    randomizeParticle(p, false);
                    p.valid = false;
                } else {
                    p.xt = xt;
                    p.yt = yt;
                    p.valid = true;
                    p.age += 1;
                }
            }

            streamCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            streamCtx.globalCompositeOperation = 'destination-in';
            streamCtx.globalAlpha = 1;
            streamCtx.fillStyle = FADE_FILL_STYLE;
            streamCtx.fillRect(0, 0, width, height);

            // Garis streamline putih bersih dengan bayangan halus seperti Zoom Earth
            streamCtx.globalCompositeOperation = 'source-over';
            streamCtx.beginPath();
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                if (!p.valid) continue;
                streamCtx.moveTo(p.x, p.y);
                streamCtx.lineTo(p.xt, p.yt);
                p.x = p.xt;
                p.y = p.yt;
            }

            streamCtx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
            streamCtx.lineWidth = 1.25;
            streamCtx.lineCap = 'round';
            streamCtx.stroke();
        };

        const syncViewportAndRestart = () => {
            const container = mapInstance.getContainer();
            if (!container) return;
            const rect = container.getBoundingClientRect();
            const nextW = Math.round(rect.width);
            const nextH = Math.round(rect.height);
            if (nextW <= 0 || nextH <= 0) return;

            dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
            width = nextW;
            height = nextH;

            heatCanvas.width = width;
            heatCanvas.height = height;
            heatCanvas.style.width = `${width}px`;
            heatCanvas.style.height = `${height}px`;

            streamCanvas.width = Math.round(width * dpr);
            streamCanvas.height = Math.round(height * dpr);
            streamCanvas.style.width = `${width}px`;
            streamCanvas.style.height = `${height}px`;

            streamCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            streamCtx.clearRect(0, 0, width, height);

            renderHeatmapOverlay();
            buildViewportField();
            seedParticles();

            const warmUpSteps = pausedRef.current ? 32 : 10;
            for (let s = 0; s < warmUpSteps; s++) {
                evolveAndDrawStep();
            }
        };

        const stopLoop = () => {
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            lastDrawTs = 0;
        };

        const loop = (ts) => {
            if (pausedRef.current || isInteracting || isDocHidden) {
                rafId = null;
                return;
            }

            if (ts - lastDrawTs >= FRAME_INTERVAL_MS) {
                lastDrawTs = ts;
                evolveAndDrawStep();
            }

            rafId = requestAnimationFrame(loop);
        };

        const startLoop = () => {
            if (pausedRef.current || isInteracting || isDocHidden) {
                stopLoop();
                return;
            }
            if (rafId === null) {
                rafId = requestAnimationFrame(loop);
            }
        };

        controlsRef.current = {
            start: startLoop,
            stop: stopLoop,
            redrawHeatmap: renderHeatmapOverlay,
        };

        const onInteractionStart = () => {
            isInteracting = true;
            stopLoop();
            heatCtx.clearRect(0, 0, width, height);
            streamCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            streamCtx.clearRect(0, 0, width, height);
        };

        const onInteractionEnd = () => {
            isInteracting = false;
            syncViewportAndRestart();
            startLoop();
        };

        const onVisibilityChange = () => {
            isDocHidden = document.hidden;
            if (isDocHidden) {
                stopLoop();
            } else {
                startLoop();
            }
        };

        syncViewportAndRestart();
        startLoop();

        mapInstance.on('movestart', onInteractionStart);
        mapInstance.on('zoomstart', onInteractionStart);
        mapInstance.on('moveend', onInteractionEnd);
        mapInstance.on('zoomend', onInteractionEnd);
        mapInstance.on('resize', onInteractionEnd);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            stopLoop();
            controlsRef.current = { start: () => {}, stop: () => {}, redrawHeatmap: () => {} };
            mapInstance.off('movestart', onInteractionStart);
            mapInstance.off('zoomstart', onInteractionStart);
            mapInstance.off('moveend', onInteractionEnd);
            mapInstance.off('zoomend', onInteractionEnd);
            mapInstance.off('resize', onInteractionEnd);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            heatCtx.clearRect(0, 0, heatCanvas.width, heatCanvas.height);
            streamCtx.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
        };
    }, [mapInstance, isMapReady, windGrid, active]);

    return (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-20">
            <canvas
                ref={heatmapCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ opacity: 0.48 }}
            />
            <canvas
                ref={streamlineCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ filter: 'drop-shadow(0 1px 2px rgba(15, 23, 42, 0.55))' }}
            />
        </div>
    );
}
