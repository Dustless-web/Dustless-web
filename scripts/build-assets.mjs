// Procedural monochrome + vermilion SVG generator for github.com/Dustless-web
// Matches the elevated ASCII spatial aesthetic of https://avinashs.vercel.app
// Run: node scripts/build-assets.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, '..', 'assets');
fs.mkdirSync(ASSETS_DIR, { recursive: true });

const MONO = "'SFMono-Regular', 'JetBrains Mono', 'Cascadia Mono', 'Consolas', 'Liberation Mono', 'Menlo', monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const THEMES = {
    dark: {
        bg: '#0b0b0b',
        panel: '#101010',
        border: '#262626',
        topRim: '#383838',
        hairline: '#1f1f1e',
        ink: '#eeeeec',
        secondary: '#aeaeaa',
        muted: '#7c7c78',
        faint: '#333330',
        accent: '#e85d3f',
        accentSoft: 'rgba(232, 93, 63, 0.22)',
        loOpacity: 0.34,
        midOpacity: 0.68,
        barPalette: ['#e85d3f', '#eeeeec', '#949490', '#636360', '#41413f', '#2c2c2a']
    },
    light: {
        bg: '#f7f7f5',
        panel: '#efefec',
        border: '#d6d6d2',
        topRim: '#ffffff',
        hairline: '#e1e1dd',
        ink: '#141413',
        secondary: '#454542',
        muted: '#696965',
        faint: '#c6c6c1',
        accent: '#c84426',
        accentSoft: 'rgba(200, 68, 38, 0.18)',
        loOpacity: 0.42,
        midOpacity: 0.72,
        barPalette: ['#c84426', '#141413', '#575754', '#82827e', '#b0b0ac', '#d0d0cc']
    }
};

function escXml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function cornerTicks(w, h, color) {
    const o = 11;
    const s = 4;
    const pts = [
        [o, o],
        [w - o, o],
        [o, h - o],
        [w - o, h - o]
    ];
    return pts
        .map(
            ([x, y]) =>
                `<path d="M${x - s} ${y}H${x + s}M${x} ${y - s}V${y + s}" stroke="${color}" stroke-width="0.9"/>`
        )
        .join('');
}

// ==========================================================================
// 1. HERO BANNER WITH MATHEMATICAL ANIMATED ASCII EYE
// ==========================================================================
function generateAsciiEyeLayers(cx, cy, rx, ry) {
    const ramp = " .',;:clodxkO0KXNWM";
    // Match exact monospace glyph aspect ratio (9px font -> ~5.42px advance)
    const fontSize = 9;
    const cellW = 5.42;
    const cellH = 8.1;
    const cols = Math.ceil((rx * 2.5) / cellW);
    const rows = Math.ceil((ry * 2.7) / cellH);
    const startX = cx - (cols * cellW) / 2;
    const startY = cy - (rows * cellH) / 2;

    const irisR = 0.5;
    const pupilR = 0.22;

    const lidRows = [];
    const irisRows = [];

    for (let r = 0; r < rows; r++) {
        const py = startY + r * cellH + cellH * 0.5;
        const ny = (py - cy) / ry;

        const lidRuns = [];
        const irisRuns = [];

        const pushRun = (runs, cls, ch) => {
            if (runs.length && runs[runs.length - 1].cls === cls) {
                runs[runs.length - 1].text += ch;
            } else {
                runs.push({ cls, text: ch });
            }
        };

        for (let c = 0; c < cols; c++) {
            const px = startX + c * cellW + cellW * 0.5;
            const nx = (px - cx) / rx;
            const ax = Math.abs(nx);

            let lidChar = ' ';
            let lidCls = 'sp';
            let irisChar = ' ';
            let irisCls = 'sp';

            if (ax <= 1.2 && Math.abs(ny) <= 1.38) {
                const u = ax < 1 ? ax : 1;
                const arch = Math.pow(1 - u * u, 0.78);
                const topLid = -arch * 0.86;
                const botLid = arch * 0.74;

                // Iris + pupil + specular catchlight (moves inside almond clip)
                const ix = nx * 1.72;
                const iy = ny * 0.92;
                const dist = Math.hypot(ix, iy);
                if (dist < pupilR) {
                    const catchlight = Math.hypot(ix + 0.085, iy + 0.08) < 0.078;
                    if (catchlight) {
                        irisChar = 'W';
                        irisCls = 'hi';
                    }
                } else if (dist < irisR) {
                    const tRing = (dist - pupilR) / (irisR - pupilR);
                    const radial = Math.sin(Math.atan2(iy, ix) * 14) * 0.08;
                    const upperBoost = iy < 0 ? -iy * 0.2 : 0;
                    const lum = Math.max(0.26, Math.min(1, 0.9 - tRing * 0.34 + radial + upperBoost));
                    const idx = Math.max(1, Math.min(ramp.length - 1, Math.floor(lum * ramp.length)));
                    irisChar = ramp[idx];
                    irisCls = tRing > 0.24 && tRing < 0.78 ? 'acc' : lum > 0.65 ? 'hi' : 'mid';
                }

                // Eyelids, lashes, and smooth almond contour
                if (ax < 0.96 && ny > topLid && ny < botLid) {
                    const edgeDist = Math.min(ny - topLid, botLid - ny);
                    let lum = 0;
                    if (ax > 0.62 && edgeDist > 0.05) {
                        lum = Math.max(0, (0.95 - ax) * 1.15) * 0.56;
                    } else if (ny < topLid + 0.14) {
                        lum = 0.22;
                    }
                    if (lum >= 0.09) {
                        const idx = Math.max(1, Math.min(ramp.length - 1, Math.floor(lum * ramp.length)));
                        lidChar = ramp[idx];
                        lidCls = 'lo';
                    }
                } else {
                    const distTop = ny <= topLid ? topLid - ny : 99;
                    const distBot = ny >= botLid ? ny - botLid : 99;
                    let lum = 0;
                    if (ax <= 1.04 && distTop < 0.52) {
                        lum = Math.exp(-Math.pow(distTop * 4.3, 1.55)) * (1 - ax * 0.38) * 0.98;
                    } else if (ax <= 1.02 && distBot < 0.45) {
                        lum = Math.exp(-Math.pow(distBot * 4.6, 1.5)) * (1 - ax * 0.42) * 0.7;
                    } else if (nx < -0.92 && nx > -1.18 && ny > -0.14 && ny < 0.4) {
                        if (Math.sin((ny + nx * 0.6) * 18) > 0.42) lum = (1.18 + nx) * 1.15;
                    }
                    if (lum >= 0.09) {
                        const idx = Math.max(1, Math.min(ramp.length - 1, Math.floor(lum * ramp.length)));
                        lidChar = ramp[idx];
                        lidCls = lum > 0.62 ? 'hi' : lum > 0.32 ? 'mid' : 'lo';
                    }
                }
            }

            pushRun(lidRuns, lidCls, lidChar);
            pushRun(irisRuns, irisCls, irisChar);
        }

        const renderRow = (runs, y) => {
            if (runs.every((run) => run.cls === 'sp')) return '';
            const tspans = runs
                .map((run) =>
                    run.cls === 'sp'
                        ? escXml(run.text)
                        : `<tspan class="${run.cls}">${escXml(run.text)}</tspan>`
                )
                .join('');
            return `<text x="${startX.toFixed(1)}" y="${y.toFixed(1)}" xml:space="preserve">${tspans}</text>`;
        };

        const lineY = startY + r * cellH + cellH * 0.82;
        const lRow = renderRow(lidRuns, lineY);
        const iRow = renderRow(irisRuns, lineY);
        if (lRow) lidRows.push(lRow);
        if (iRow) irisRows.push(iRow);
    }

    // Build exact almond clipPath matching topLid / botLid equations
    const topPts = [];
    const botPts = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
        const nx = -0.95 + (1.9 * i) / steps;
        const ax = Math.abs(nx);
        const arch = Math.pow(Math.max(0, 1 - ax * ax), 0.78);
        const x = cx + nx * rx;
        topPts.push(`${x.toFixed(1)},${(cy - arch * 0.85 * ry).toFixed(1)}`);
        botPts.unshift(`${x.toFixed(1)},${(cy + arch * 0.73 * ry).toFixed(1)}`);
    }
    const almondPath = `M${topPts[0]} L${topPts.slice(1).join(' L')} L${botPts.join(' L')} Z`;

    return {
        fontSize,
        lidSvg: lidRows.join('\n    '),
        irisSvg: irisRows.join('\n    '),
        almondPath
    };
}

function buildHeroSvg(mode) {
    const t = THEMES[mode];
    const w = 880;
    const h = 236;
    const eyeCx = 706;
    const eyeCy = 112;
    const eyeRx = 112;
    const eyeRy = 54;
    const eye = generateAsciiEyeLayers(eyeCx, eyeCy, eyeRx, eyeRy);

    const dots = [];
    for (let y = 26; y <= h - 24; y += 22) {
        for (let x = 550; x <= w - 24; x += 22) {
            const dx = (x - eyeCx) / (eyeRx * 1.15);
            const dy = (y - eyeCy) / (eyeRy * 1.25);
            if (dx * dx + dy * dy < 1.05) continue;
            dots.push(`<circle cx="${x}" cy="${y}" r="0.9" fill="${t.faint}" opacity="0.9"/>`);
        }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Avinash Sangisetti — AI Engineer and Full Stack Developer">
  <style>
    .mono { font-family: ${MONO}; }
    .sans { font-family: ${SANS}; }
    .ascii text { font-family: ${MONO}; font-size: ${eye.fontSize}px; }
    .hi { fill: ${t.ink}; opacity: 0.95; }
    .mid { fill: ${t.ink}; opacity: ${t.midOpacity}; }
    .lo { fill: ${t.ink}; opacity: ${t.loOpacity}; }
    .acc { fill: ${t.accent}; opacity: 0.95; }

    @keyframes gaze {
      0%, 16%   { transform: translate(0px, 0px); }
      24%, 40%  { transform: translate(-22px, 2px); }
      48%, 62%  { transform: translate(20px, -3px); }
      70%, 82%  { transform: translate(-12px, -6px); }
      90%, 100% { transform: translate(0px, 0px); }
    }
    @keyframes blinkLidTop {
      0%, 44%, 49%, 94%, 100% { transform: translateY(-60px); }
      46.5%, 96.5%            { transform: translateY(0px); }
    }
    @keyframes blinkLidBot {
      0%, 44%, 49%, 94%, 100% { transform: translateY(55px); }
      46.5%, 96.5%            { transform: translateY(0px); }
    }
    @keyframes blinkLine {
      0%, 45.2%, 47.8%, 95.2%, 97.8%, 100% { opacity: 0; }
      46.5%, 96.5%                         { opacity: 0.9; }
    }
    @keyframes pulseRing {
      0%   { r: 3.5; opacity: 0.75; }
      70%  { r: 10; opacity: 0; }
      100% { r: 10; opacity: 0; }
    }
    .iris-move { animation: gaze 11s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .blink-top { animation: blinkLidTop 7.4s ease-in-out infinite; }
    .blink-bot { animation: blinkLidBot 7.4s ease-in-out infinite; }
    .blink-lash { animation: blinkLine 7.4s ease-in-out infinite; }
    .status-ring { animation: pulseRing 2.6s cubic-bezier(0.2, 0.8, 0.2, 1) infinite; }
  </style>

  <defs>
    <clipPath id="almond-clip">
      <path d="${eye.almondPath}"/>
    </clipPath>
    <clipPath id="frame-clip">
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6"/>
    </clipPath>
  </defs>

  <g clip-path="url(#frame-clip)">
    <rect x="0" y="0" width="${w}" height="${h}" fill="${t.bg}"/>
    <line x1="0" y1="1" x2="${w}" y2="1" stroke="${t.topRim}" stroke-width="1" opacity="0.6"/>

    <line x1="530" y1="22" x2="530" y2="${h - 22}" stroke="${t.hairline}" stroke-width="1"/>
    <circle cx="530" cy="22" r="1.5" fill="${t.muted}"/>
    <circle cx="530" cy="${h - 22}" r="1.5" fill="${t.muted}"/>

    ${dots.join('\n    ')}

    <text x="36" y="46" class="mono" font-size="10.5" letter-spacing="1.5" fill="${t.muted}">01 // BENGALURU, IN · 12.97°N 77.59°E</text>
    <text x="36" y="99" class="sans" font-size="36" font-weight="600" letter-spacing="-0.8" fill="${t.ink}">Avinash Sangisetti</text>
    <text x="36" y="129" class="sans" font-size="15.5" font-weight="500" fill="${t.secondary}">AI Engineer &amp; Full Stack Developer</text>
    <text x="36" y="157" class="sans" font-size="12.5" fill="${t.muted}">Building AI pipelines, on-device ML &amp; distributed systems.</text>

    <line x1="36" y1="181" x2="494" y2="181" stroke="${t.hairline}" stroke-width="1"/>

    <circle cx="42" cy="202" r="3.5" fill="none" stroke="${t.accent}" stroke-width="1.2" class="status-ring"/>
    <circle cx="42" cy="202" r="3.2" fill="${t.accent}"/>
    <text x="55" y="205.5" class="mono" font-size="10" letter-spacing="1.1" fill="${t.secondary}">OPEN TO WORK  ·  FREELANCE '25—NOW  ·  KSIT CS '27</text>

    <g class="ascii">
      ${eye.lidSvg}
    </g>

    <g clip-path="url(#almond-clip)">
      <g class="ascii iris-move">
        ${eye.irisSvg}
      </g>
      <rect class="blink-top" x="570" y="54" width="270" height="58" fill="${t.bg}"/>
      <rect class="blink-bot" x="570" y="112" width="270" height="54" fill="${t.bg}"/>
      <text class="mono blink-lash" x="${eyeCx}" y="${eyeCy + 3}" text-anchor="middle" font-size="9.5" letter-spacing="0.4" fill="${t.ink}">·,:;clodxkO0OO0kxdocl;:,·</text>
    </g>

    <text x="${eyeCx}" y="205.5" text-anchor="middle" class="mono" font-size="9" letter-spacing="1.3" fill="${t.muted}">OPTIC.ASCII  ·  AVINASHS.VERCEL.APP</text>

    ${cornerTicks(w, h, t.faint)}
  </g>

  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>`;
}

// ==========================================================================
// 2. FOUR ARCHITECTURAL PROJECT BLUEPRINT CARDS (2x2 GRID)
// ==========================================================================
const CARDS = [
    {
        slug: 'resq',
        index: '01 // EDGE AI',
        title: 'ResQ',
        line1: 'Offline peer-to-peer mesh networking',
        line2: 'for autonomous disaster triage.',
        stack: 'Kotlin · Mesh · Edge ML',
        graphic: (t) => `
      <line x1="330" y1="54" x2="364" y2="79" stroke="${t.muted}" stroke-width="0.9" stroke-dasharray="2.5 2.5"/>
      <line x1="396" y1="50" x2="364" y2="79" stroke="${t.muted}" stroke-width="0.9" stroke-dasharray="2.5 2.5"/>
      <line x1="326" y1="106" x2="364" y2="79" stroke="${t.muted}" stroke-width="0.9" stroke-dasharray="2.5 2.5"/>
      <line x1="398" y1="108" x2="364" y2="79" stroke="${t.muted}" stroke-width="0.9" stroke-dasharray="2.5 2.5"/>
      <line x1="330" y1="54" x2="396" y2="50" stroke="${t.hairline}" stroke-width="0.8"/>
      <line x1="326" y1="106" x2="398" y2="108" stroke="${t.hairline}" stroke-width="0.8"/>

      <circle cx="330" cy="54" r="3.2" fill="${t.bg}" stroke="${t.ink}" stroke-width="1.2"/>
      <circle cx="396" cy="50" r="3.2" fill="${t.bg}" stroke="${t.ink}" stroke-width="1.2"/>
      <circle cx="326" cy="106" r="3.2" fill="${t.bg}" stroke="${t.ink}" stroke-width="1.2"/>
      <circle cx="398" cy="108" r="3.2" fill="${t.bg}" stroke="${t.ink}" stroke-width="1.2"/>

      <circle cx="364" cy="79" r="5" fill="${t.bg}" stroke="${t.accent}" stroke-width="1.4"/>
      <circle cx="364" cy="79" r="2" fill="${t.accent}"/>

      <circle r="2.2" fill="${t.accent}">
        <animateMotion dur="3.4s" repeatCount="indefinite" path="M330,54 L364,79 L398,108 L364,79 Z"/>
      </circle>
      <circle r="1.9" fill="${t.ink}">
        <animateMotion dur="4.2s" repeatCount="indefinite" path="M396,50 L364,79 L326,106 L364,79 Z"/>
      </circle>`
    },
    {
        slug: 'sguardian',
        index: '02 // ON-DEVICE ML',
        title: 'SGuardian',
        line1: 'Local TensorFlow Lite fall detection',
        line2: 'with instant GPS emergency SMS alerts.',
        stack: 'Kotlin · TensorFlow Lite · Android',
        graphic: (t) => `
      <style>
        @keyframes waveDraw {
          0%   { stroke-dashoffset: 180; }
          65%  { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes spikePulse {
          0%, 40%, 100% { opacity: 0.25; }
          55%, 75%      { opacity: 1; }
        }
        .wave-line { stroke-dasharray: 180; animation: waveDraw 3.6s ease-out infinite; }
        .spike-dot { animation: spikePulse 3.6s ease-in-out infinite; }
      </style>
      <line x1="316" y1="80" x2="408" y2="80" stroke="${t.hairline}" stroke-width="0.9"/>
      <line x1="316" y1="60" x2="408" y2="60" stroke="${t.hairline}" stroke-width="0.6" stroke-dasharray="2 3"/>
      <line x1="316" y1="100" x2="408" y2="100" stroke="${t.hairline}" stroke-width="0.6" stroke-dasharray="2 3"/>

      <polyline class="wave-line" fill="none" stroke="${t.ink}" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round"
        points="316,80 328,80 334,76 340,83 347,79 354,80 361,51 368,103 374,69 380,84 388,79 396,80 408,80"/>

      <circle class="spike-dot" cx="361" cy="51" r="4.5" fill="none" stroke="${t.accent}" stroke-width="1.1"/>
      <circle class="spike-dot" cx="361" cy="51" r="2.2" fill="${t.accent}"/>
      <text x="372" y="54" class="mono" font-size="7.5" fill="${t.accent}" letter-spacing="0.6">3.4G</text>`
    },
    {
        slug: 'basanti',
        index: '03 // MSME AI',
        title: 'Basanti',
        line1: 'Predictive AI advisory system built',
        line2: 'for Kirana retailers & micro-businesses.',
        stack: 'Python · Predictive ML · Analytics',
        graphic: (t) => `
      <style>
        @keyframes barFloat {
          0%, 100% { transform: scaleY(1); }
          50%      { transform: scaleY(0.84); }
        }
        .b-anim { transform-origin: 0px 108px; animation: barFloat 4s ease-in-out infinite; }
        .b-d2 { animation-delay: -1.1s; }
        .b-d3 { animation-delay: -2.2s; }
      </style>
      <line x1="318" y1="108" x2="406" y2="108" stroke="${t.muted}" stroke-width="0.9"/>
      <rect class="b-anim" x="322" y="88" width="8" height="20" rx="1" fill="${t.faint}"/>
      <rect class="b-anim b-d2" x="334" y="79" width="8" height="29" rx="1" fill="${t.muted}" opacity="0.65"/>
      <rect class="b-anim b-d3" x="346" y="84" width="8" height="24" rx="1" fill="${t.muted}" opacity="0.8"/>
      <rect class="b-anim" x="358" y="69" width="8" height="39" rx="1" fill="${t.secondary}"/>
      <rect class="b-anim b-d2" x="370" y="61" width="8" height="47" rx="1" fill="${t.ink}" opacity="0.85"/>
      <rect class="b-anim b-d3" x="382" y="50" width="8" height="58" rx="1" fill="${t.accent}"/>
      <rect x="394" y="45" width="8" height="63" rx="1" fill="none" stroke="${t.accent}" stroke-width="1" stroke-dasharray="2 2"/>
      <path d="M326 84 L350 78 L374 56 L398 44" fill="none" stroke="${t.ink}" stroke-width="0.9" stroke-dasharray="2 2" opacity="0.5"/>`
    },
    {
        slug: 'portfolio',
        index: '04 // SPATIAL WEB',
        title: 'avinashs.vercel.app',
        line1: 'Monochrome ASCII spatial portfolio',
        line2: 'with live GitHub sync & Web Audio.',
        stack: 'Vanilla JS · Canvas · Web Audio · SW',
        graphic: (t) => `
      <style>
        @keyframes panCam {
          0%, 20%   { transform: translate(0px, 0px); }
          25%, 45%  { transform: translate(44px, 0px); }
          50%, 70%  { transform: translate(44px, 31px); }
          75%, 95%  { transform: translate(0px, 31px); }
          100%      { transform: translate(0px, 0px); }
        }
        .cam-box { animation: panCam 7.2s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
      </style>
      <rect x="320" y="48" width="40" height="27" rx="2" fill="none" stroke="${t.border}" stroke-width="1"/>
      <rect x="364" y="48" width="40" height="27" rx="2" fill="none" stroke="${t.border}" stroke-width="1"/>
      <rect x="320" y="79" width="40" height="27" rx="2" fill="none" stroke="${t.border}" stroke-width="1"/>
      <rect x="364" y="79" width="40" height="27" rx="2" fill="none" stroke="${t.border}" stroke-width="1"/>

      <text x="326" y="60" class="mono" font-size="7.5" fill="${t.muted}">01</text>
      <text x="370" y="60" class="mono" font-size="7.5" fill="${t.muted}">02</text>
      <text x="326" y="91" class="mono" font-size="7.5" fill="${t.muted}">03</text>
      <text x="370" y="91" class="mono" font-size="7.5" fill="${t.muted}">04</text>

      <g class="cam-box">
        <rect x="320" y="48" width="40" height="27" rx="2" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1.3"/>
      </g>`
    }
];

function buildCardSvg(card, mode) {
    const t = THEMES[mode];
    const w = 434;
    const h = 152;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escXml(card.title)} — ${escXml(card.stack)}">
  <style>
    .mono { font-family: ${MONO}; }
    .sans { font-family: ${SANS}; }
  </style>

  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1"/>
  <line x1="6" y1="1" x2="${w - 6}" y2="1" stroke="${t.topRim}" stroke-width="1" opacity="0.55"/>

  <text x="22" y="30" class="mono" font-size="9.5" letter-spacing="1.2" fill="${t.muted}">${escXml(card.index)}</text>
  <text x="412" y="30" text-anchor="end" class="mono" font-size="11.5" fill="${t.secondary}">↗</text>

  <text x="22" y="61" class="sans" font-size="19.5" font-weight="600" letter-spacing="-0.4" fill="${t.ink}">${escXml(card.title)}</text>
  <text x="22" y="84" class="sans" font-size="12" fill="${t.secondary}">${escXml(card.line1)}</text>
  <text x="22" y="101" class="sans" font-size="12" fill="${t.secondary}">${escXml(card.line2)}</text>

  <line x1="22" y1="117" x2="294" y2="117" stroke="${t.hairline}" stroke-width="1"/>
  <circle cx="26" cy="133" r="2.7" fill="${t.accent}"/>
  <text x="36" y="136.5" class="mono" font-size="9.5" letter-spacing="0.4" fill="${t.muted}">${escXml(card.stack)}</text>

  <rect x="308" y="38" width="106" height="80" rx="4" fill="${t.panel}" stroke="${t.hairline}" stroke-width="1"/>
  ${card.graphic(t)}
</svg>`;
}

// ==========================================================================
// 3. SWISS-GRID TELEMETRY & STACK SPEC SHEET
// ==========================================================================
function buildSpecSvg(mode) {
    const t = THEMES[mode];
    const w = 880;
    const h = 172;

    const langs = [
        { name: 'Python', pct: 29 },
        { name: 'TypeScript', pct: 24 },
        { name: 'JavaScript', pct: 18 },
        { name: 'Kotlin', pct: 12 },
        { name: 'HTML/CSS', pct: 12 },
        { name: 'Java', pct: 5 }
    ];

    const barX = 28;
    const barY = 44;
    const barW = 824;
    const barH = 7;
    const gap = 2.5;
    const usableW = barW - gap * (langs.length - 1);

    let cursorX = barX;
    const barRects = langs
        .map((lang, i) => {
            const segW = (lang.pct / 100) * usableW;
            const rect = `<rect x="${cursorX.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="${barH}" rx="1.5" fill="${t.barPalette[i]}"/>`;
            cursorX += segW + gap;
            return rect;
        })
        .join('\n  ');

    const legendItems = langs
        .map((lang, i) => {
            const lx = 28 + i * 138;
            return `<rect x="${lx}" y="62.5" width="7" height="7" rx="1.2" fill="${t.barPalette[i]}"/>
  <text x="${lx + 12}" y="69.5" class="mono" font-size="10" fill="${t.secondary}">${escXml(lang.name)} <tspan fill="${t.muted}">${lang.pct}%</tspan></text>`;
        })
        .join('\n  ');

    const cols = [
        { head: '01 / AI & ML', l1: 'PyTorch · TensorFlow Lite', l2: 'OpenAI · Whisper · RAG · Pinecone' },
        { head: '02 / INFRASTRUCTURE', l1: 'Go · gRPC · Docker · K8s', l2: 'Redis · Kafka · AWS · Node.js' },
        { head: '03 / LANGUAGES', l1: 'Python · Go · TypeScript', l2: 'Kotlin · Java · C++' },
        { head: '04 / INTERFACE', l1: 'React · Next.js · WebSockets', l2: 'HTML5 Canvas · Web Audio · SW' }
    ];

    const colSvg = cols
        .map((col, i) => {
            const x = 28 + i * 212;
            const divider =
                i > 0
                    ? `<line x1="${x - 14}" y1="100" x2="${x - 14}" y2="152" stroke="${t.hairline}" stroke-width="1"/>`
                    : '';
            return `${divider}
  <text x="${x}" y="111" class="mono" font-size="9.5" letter-spacing="1.1" fill="${t.muted}">${escXml(col.head)}</text>
  <text x="${x}" y="131" class="sans" font-size="11.5" font-weight="500" fill="${t.ink}">${escXml(col.l1)}</text>
  <text x="${x}" y="148" class="sans" font-size="11" fill="${t.secondary}">${escXml(col.l2)}</text>`;
        })
        .join('\n  ');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Repository language distribution and engineering stack">
  <style>
    .mono { font-family: ${MONO}; }
    .sans { font-family: ${SANS}; }
  </style>

  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1"/>
  <line x1="6" y1="1" x2="${w - 6}" y2="1" stroke="${t.topRim}" stroke-width="1" opacity="0.55"/>

  <text x="28" y="30" class="mono" font-size="9.5" letter-spacing="1.3" fill="${t.muted}">02 // REPOSITORY COMPOSITION</text>
  <text x="${w - 28}" y="30" text-anchor="end" class="mono" font-size="9.5" letter-spacing="1.1" fill="${t.muted}">19 ORIGINAL REPOS  ·  GITHUB.COM/DUSTLESS-WEB</text>

  ${barRects}
  ${legendItems}

  <line x1="28" y1="86" x2="${w - 28}" y2="86" stroke="${t.hairline}" stroke-width="1"/>

  ${colSvg}
</svg>`;
}

for (const mode of ['dark', 'light']) {
    fs.writeFileSync(path.join(ASSETS_DIR, `hero-${mode}.svg`), buildHeroSvg(mode), 'utf8');
    fs.writeFileSync(path.join(ASSETS_DIR, `spec-${mode}.svg`), buildSpecSvg(mode), 'utf8');
    for (const card of CARDS) {
        fs.writeFileSync(
            path.join(ASSETS_DIR, `card-${card.slug}-${mode}.svg`),
            buildCardSvg(card, mode),
            'utf8'
        );
    }
}

console.log('Generated SVG assets in', ASSETS_DIR);
