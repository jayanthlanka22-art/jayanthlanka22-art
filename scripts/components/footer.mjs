/**
 * Architectural Colophon Wave Footer (1200 x 112)
 * Outputs: assets/footer-dark.svg, assets/footer-light.svg
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FONT_DISPLAY,
  FONT_MONO,
  getTheme,
  renderChassisDefs,
  renderChassisFill,
  renderChassisFrame,
  validateSvg,
} from '../lib/design_tokens.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../../assets');

const W = 1200;
const H = 112;
const RX = 14;

function fmt(n) {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

/**
 * Build a seamlessly periodic 2-harmonic topographic contour wave path.
 * Uses step=10 (exact divisor of periods 400 and 600 and width 1200) so tiling is 0.00px seamless.
 */
function buildHarmonicWavePath({ period, baseY, amp1, amp2, phase1, phase2, width = W, bottomY = H + 4 }) {
  const totalW = width + period;
  const step = 10;
  const pts = [];
  for (let x = 0; x <= totalW; x += step) {
    const theta = (x / period) * Math.PI * 2;
    const y = baseY + amp1 * Math.sin(theta + phase1) + amp2 * Math.sin(2 * theta + phase2);
    pts.push(`${x},${fmt(y)}`);
  }
  const strokePath = `M ${pts[0]} L ${pts.slice(1).join(' L ')}`;
  const fillPath = `${strokePath} L ${totalW},${bottomY} L 0,${bottomY} Z`;
  return { strokePath, fillPath };
}

/**
 * Render the 1200 x 112 Architectural Colophon Wave Footer SVG.
 *
 * @param {boolean} [dark=true]
 * @returns {string}
 */
export function renderFooterSvg(dark = true) {
  const t = getTheme(dark);
  const idPrefix = 'footer';

  // All 3 topographic contour waves remain strictly in y=[76.8..94.1] (within y=76..95, clearing both text & bottom fiducials!)
  const w1 = buildHarmonicWavePath({
    period: 600,
    baseY: 82.0,
    amp1: 3.8,
    amp2: 1.4,
    phase1: 0.25,
    phase2: 1.1,
  });
  const w2 = buildHarmonicWavePath({
    period: 400,
    baseY: 86.5,
    amp1: 3.2,
    amp2: 1.2,
    phase1: 1.75,
    phase2: 0.45,
  });
  const w3 = buildHarmonicWavePath({
    period: 600,
    baseY: 90.5,
    amp1: 2.6,
    amp2: 1.0,
    phase1: 3.4,
    phase2: 2.15,
  });

  const waveMono1 = t.isDark ? '#707887' : '#8A94A6';
  const waveMono2 = t.isDark ? '#3F4554' : '#BAC2D0';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Crafted in 3D, Code and Motion — Jayanth Lanka">
  <defs>
${renderChassisDefs(idPrefix, W, H, RX, t, { spotCx: 600, spotCy: 28, spotR: 540 })
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}
    <linearGradient id="ft-top-hairline" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="1080" y2="0">
      <stop offset="0%" stop-color="${t.titaniumMid}" stop-opacity="0"/>
      <stop offset="26%" stop-color="${t.titaniumMid}" stop-opacity="${t.isDark ? '0.52' : '0.48'}"/>
      <stop offset="46%" stop-color="${t.accent}" stop-opacity="0.95"/>
      <stop offset="50%" stop-color="${t.accentBright}" stop-opacity="1"/>
      <stop offset="54%" stop-color="${t.accent}" stop-opacity="0.95"/>
      <stop offset="74%" stop-color="${t.titaniumMid}" stop-opacity="${t.isDark ? '0.52' : '0.48'}"/>
      <stop offset="100%" stop-color="${t.titaniumMid}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ft-wave-mask-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">
      <stop offset="0%" stop-color="#000000"/>
      <stop offset="2.83%" stop-color="#000000"/>
      <stop offset="8.5%" stop-color="#FFFFFF"/>
      <stop offset="91.5%" stop-color="#FFFFFF"/>
      <stop offset="97.17%" stop-color="#000000"/>
      <stop offset="100%" stop-color="#000000"/>
    </linearGradient>
    <mask id="ft-wave-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#ft-wave-mask-grad)"/>
    </mask>
    <linearGradient id="ft-wave-tungsten" gradientUnits="userSpaceOnUse" x1="0" y1="76" x2="0" y2="104">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.12' : '0.09'}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ft-wave-mono" gradientUnits="userSpaceOnUse" x1="0" y1="81" x2="0" y2="104">
      <stop offset="0%" stop-color="${waveMono1}" stop-opacity="${t.isDark ? '0.10' : '0.08'}"/>
      <stop offset="100%" stop-color="${waveMono1}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes ftSlide600{from{transform:translateX(0)}to{transform:translateX(-600px)}}
    @keyframes ftSlide400Rev{from{transform:translateX(-400px)}to{transform:translateX(0)}}
    .ft-wave-1{animation:ftSlide600 11.5s linear infinite}
    .ft-wave-2{animation:ftSlide400Rev 9.0s linear infinite}
    .ft-wave-3{animation:ftSlide600 15.5s linear infinite}
  </style>

  <g clip-path="url(#${idPrefix}-clip)">
${renderChassisFill(idPrefix, W, H)
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}

    <!-- Clean 2px Tapered Titanium and Molten Tungsten Top Hairline -->
    <rect x="120" y="0.5" width="960" height="2" rx="1" fill="url(#ft-top-hairline)"/>

    <!-- 3 Seamlessly Tiled Topographic Contour Waves Strictly Within y=76..95 with Tapered Edge-Fade Mask -->
    <g mask="url(#ft-wave-mask)">
      <g class="ft-wave-3">
        <path d="${w3.strokePath}" fill="none" stroke="${waveMono2}" stroke-width="1" stroke-opacity="0.54"/>
      </g>
      <g class="ft-wave-2">
        <path d="${w2.fillPath}" fill="url(#ft-wave-mono)"/>
        <path d="${w2.strokePath}" fill="none" stroke="${waveMono1}" stroke-width="1.15" stroke-opacity="0.60"/>
      </g>
      <g class="ft-wave-1">
        <path d="${w1.fillPath}" fill="url(#ft-wave-tungsten)"/>
        <path d="${w1.strokePath}" fill="none" stroke="${t.accent}" stroke-width="1.4" stroke-opacity="${t.isDark ? '0.80' : '0.74'}"/>
      </g>
    </g>

    <!-- Centered Architectural Colophon -->
    <text x="600" y="38" text-anchor="middle" fill="${t.inkPrimary}" font-size="12.5" font-weight="800" letter-spacing="2.8" font-family="${FONT_DISPLAY}">CRAFTED IN 3D, CODE &amp; MOTION</text>
    <text x="600" y="58" text-anchor="middle" fill="${t.inkMuted}" font-size="10" font-weight="600" letter-spacing="1.25" font-family="${FONT_MONO}">JAYANTH LANKA <tspan fill="${t.accent}">·</tspan> OPEN FOR 3D, GAME DEV &amp; FULL-STACK ROLES</text>
  </g>

${renderChassisFrame(idPrefix, W, H, RX, t, { bevel: false, fiducialInset: 9, fiducialLen: 7 })
  .split('\n')
  .map((l) => '  ' + l)
  .join('\n')}
</svg>
`;
}

/**
 * Generate, validate, and write `footer-dark.svg` and `footer-light.svg`.
 *
 * @param {string} [outDir=ASSETS_DIR]
 * @returns {Array<{ filename: string, path: string, bytes: number, kb: number }>}
 */
export function writeFooterSvgs(outDir = ASSETS_DIR) {
  fs.mkdirSync(outDir, { recursive: true });
  const results = [];

  for (const dark of [true, false]) {
    const filename = `footer-${dark ? 'dark' : 'light'}.svg`;
    const svg = renderFooterSvg(dark);
    const check = validateSvg(svg, filename, { strictUserSpaceOnUse: true });
    const outPath = path.join(outDir, filename);
    fs.writeFileSync(outPath, svg, 'utf8');
    results.push({ filename, path: outPath, bytes: check.bytes, kb: check.kb });
  }

  return results;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const written = writeFooterSvgs();
  for (const item of written) {
    console.log(`[OK] ${item.filename.padEnd(28, ' ')} ${item.kb.toFixed(2).padStart(6, ' ')} KB`);
  }
}
