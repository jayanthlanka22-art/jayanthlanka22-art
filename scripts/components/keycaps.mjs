/**
 * Full-Width Flush 5-Keycap Hardware Connect Dock (228 x 54 each)
 * Geometry: 5 x 228px + 4 x 15px = 1200px (100% flush edge-to-edge at width="19.1%")
 *
 * Outputs:
 *   assets/pill-{portfolio,linkedin,x,instagram,email}-{dark,light}.svg
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getTheme,
  FONT_DISPLAY,
  FONT_MONO,
  escXml,
  validateSvg,
} from '../lib/design_tokens.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const ASSETS_DIR = path.join(REPO_ROOT, 'assets');

export const KEYCAP_W = 228;
export const KEYCAP_H = 54;

export const KEYCAP_SPECS = Object.freeze([
  Object.freeze({
    key: 'portfolio',
    index: '01',
    label: 'PORTFOLIO',
    sub: 'vercel.app',
    primary: true,
  }),
  Object.freeze({
    key: 'linkedin',
    index: '02',
    label: 'LINKEDIN',
    sub: 'jayanth-lanka',
    primary: false,
  }),
  Object.freeze({
    key: 'x',
    index: '03',
    label: 'X',
    sub: '@Kazuya_lanka',
    primary: false,
  }),
  Object.freeze({
    key: 'instagram',
    index: '04',
    label: 'INSTAGRAM',
    sub: '@Kazuya_lanka',
    primary: false,
  }),
  Object.freeze({
    key: 'email',
    index: '05',
    label: 'EMAIL',
    sub: 'gmail.com',
    primary: false,
  }),
]);

/**
 * Render bespoke 16x16 monochrome geometric vector glyph centered on an exact 0..16 coordinate grid.
 */
function renderGlyph(key, t) {
  const glyphCol = key === 'portfolio'
    ? t.accent
    : (t.isDark ? t.titaniumLight : t.inkPrimary);

  switch (key) {
    case 'portfolio':
      // Architectural 3D globe and meridian wireframe sphere
      return [
        `<circle cx="8" cy="8" r="6.6" fill="none" stroke="${glyphCol}" stroke-width="1.35"/>`,
        `<ellipse cx="8" cy="8" rx="3.05" ry="6.6" fill="none" stroke="${glyphCol}" stroke-width="1.1"/>`,
        `<line x1="1.5" y1="8" x2="14.5" y2="8" stroke="${glyphCol}" stroke-width="1.1"/>`,
        `<path d="M 2.65 4.7 Q 8 6.15 13.35 4.7" fill="none" stroke="${glyphCol}" stroke-width="0.95" stroke-opacity="0.78"/>`,
        `<path d="M 2.65 11.3 Q 8 9.85 13.35 11.3" fill="none" stroke="${glyphCol}" stroke-width="0.95" stroke-opacity="0.78"/>`,
      ].join('\n        ');

    case 'linkedin':
      // Precision solid geometric "in" mark (centered optically at 8, 8)
      return [
        `<circle cx="3.1" cy="3.1" r="1.4" fill="${glyphCol}"/>`,
        `<rect x="1.9" y="5.85" width="2.4" height="8.15" rx="0.45" fill="${glyphCol}"/>`,
        `<path d="M 6.3 5.85 H 8.6 V 7.1 C 9.15 6.22 10.15 5.65 11.4 5.65 C 13.35 5.65 14.4 6.95 14.4 9.1 V 14.0 H 12.0 V 9.55 C 12.0 8.4 11.55 7.7 10.55 7.7 C 9.55 7.7 8.7 8.4 8.7 9.65 V 14.0 H 6.3 Z" fill="${glyphCol}"/>`,
      ].join('\n        ');

    case 'x':
      // Sharp geometric X mark with hollow primary bar cleanly masking the counter-slash
      return [
        `<polygon points="12.5,2 14.1,2 3.5,14 1.9,14" fill="${glyphCol}"/>`,
        `<polygon points="1.8,2 5.4,2 14.2,14 10.6,14" fill="${glyphCol}"/>`,
        `<polygon points="3.55,3.15 5.25,3.15 12.45,12.85 10.75,12.85" fill="${t.wellBg}"/>`,
      ].join('\n        ');

    case 'instagram':
      // Sharp rounded-frame optical lens mark
      return [
        `<rect x="1.75" y="1.75" width="12.5" height="12.5" rx="3.4" fill="none" stroke="${glyphCol}" stroke-width="1.45"/>`,
        `<circle cx="8" cy="8" r="3.05" fill="none" stroke="${glyphCol}" stroke-width="1.45"/>`,
        `<circle cx="11.65" cy="4.35" r="0.95" fill="${glyphCol}"/>`,
      ].join('\n        ');

    case 'email':
      // Minimal machined envelope mark
      return [
        `<rect x="1.5" y="3.0" width="13.0" height="10.0" rx="1.9" fill="none" stroke="${glyphCol}" stroke-width="1.4"/>`,
        `<path d="M 2.2 4.1 L 8.0 8.85 L 13.8 4.1" fill="none" stroke="${glyphCol}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>`,
      ].join('\n        ');

    default:
      return '';
  }
}

/**
 * Render a single machined hardware keycap SVG (228 x 54).
 */
export function renderKeycapSvg(spec, dark = true) {
  const t = getTheme(dark);
  const pid = `kc-${spec.key}-${t.mode}`;

  // Subtle anodized surface shading (top highlight to bottom machined falloff)
  const capTop = t.isDark
    ? (spec.primary ? '#171A23' : '#14171F')
    : '#FFFFFF';
  const capMid = t.isDark
    ? '#111319'
    : '#FAFBFD';
  const capBot = t.isDark
    ? '#0C0E13'
    : '#F1F4F8';

  const bottomShadowStroke = t.isDark ? 'rgba(0,0,0,0.62)' : 'rgba(14,16,20,0.10)';
  const wellTopShadow = t.isDark ? 'rgba(0,0,0,0.42)' : 'rgba(14,16,20,0.07)';
  const wellBotHighlight = t.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.92)';
  const outerBorder = spec.primary ? t.accentBorder : t.hairline;
  const wellBorder = spec.primary
    ? (t.isDark ? 'rgba(255,106,26,0.24)' : 'rgba(232,84,13,0.22)')
    : t.hairlineSubtle;

  // Machined 14px x 2.5px horizontal tungsten LED indicator slit (ONLY on 01 PORTFOLIO)
  const ledDefs = spec.primary
    ? `
    <radialGradient id="${pid}-led-glow" gradientUnits="userSpaceOnUse" cx="209" cy="39" r="17">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.26' : '0.12'}"/>
      <stop offset="46%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.07' : '0.025'}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>`
    : '';

  const ledSlitXml = spec.primary
    ? `
    <!-- Machined 14px x 2.5px Tungsten LED Indicator Slit (Primary CTA Hierarchy) -->
    <circle cx="209" cy="39" r="17" fill="url(#${pid}-led-glow)"/>
    <rect x="201" y="36.75" width="16" height="4.5" rx="2.25" fill="${t.isDark ? '#07080A' : '#E6E9F0'}" stroke="${t.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(14,16,20,0.09)'}" stroke-width="0.6"/>
    <rect x="202" y="37.75" width="14" height="2.5" rx="1.25" fill="${t.accent}"/>
    <rect x="205.5" y="38.25" width="7" height="0.9" rx="0.45" fill="${t.accentPeak}" fill-opacity="${t.isDark ? '0.80' : '0.70'}"/>`
    : '';

  // Subtle recessed key index engraving (01..05)
  const indexFill = spec.primary
    ? (t.isDark ? t.inkMuted : t.inkSecondary)
    : t.inkFaint;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${KEYCAP_W} ${KEYCAP_H}" width="${KEYCAP_W}" height="${KEYCAP_H}" role="img" aria-label="${escXml(spec.index)} ${escXml(spec.label)} — ${escXml(spec.sub)}">
  <defs>
    <clipPath id="${pid}-clip">
      <rect x="0.5" y="0.5" width="227" height="53" rx="11"/>
    </clipPath>
    <linearGradient id="${pid}-face" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="54">
      <stop offset="0%" stop-color="${capTop}"/>
      <stop offset="56%" stop-color="${capMid}"/>
      <stop offset="100%" stop-color="${capBot}"/>
    </linearGradient>
    <linearGradient id="${pid}-skirt" gradientUnits="userSpaceOnUse" x1="0" y1="48" x2="0" y2="54">
      <stop offset="0%" stop-color="${t.isDark ? '#000000' : '#0E1014'}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${t.isDark ? '#000000' : '#0E1014'}" stop-opacity="${t.isDark ? '0.24' : '0.04'}"/>
    </linearGradient>${ledDefs}
  </defs>

  <g clip-path="url(#${pid}-clip)">
    <!-- Machined Keycap Face -->
    <rect x="0" y="0" width="228" height="54" fill="url(#${pid}-face)"/>
    <rect x="0" y="48" width="228" height="6" fill="url(#${pid}-skirt)"/>

    <!-- Inner Top Specular Catchlight Bevel and Bottom Inner Rim Shadow -->
    <line x1="11.5" y1="1.5" x2="216.5" y2="1.5" stroke="${t.bevelTop}" stroke-width="1" stroke-linecap="round"/>
    <line x1="11.5" y1="52.5" x2="216.5" y2="52.5" stroke="${bottomShadowStroke}" stroke-width="1" stroke-linecap="round"/>

    <!-- Recessed 32x32 Keywell (x=11, y=11, rx=7) -->
    <rect x="11.5" y="11.5" width="31" height="31" rx="7" fill="${t.wellBg}" stroke="${wellBorder}" stroke-width="1"/>
    <line x1="16" y1="12.5" x2="38" y2="12.5" stroke="${wellTopShadow}" stroke-width="1" stroke-linecap="round"/>
    <line x1="16" y1="41.5" x2="38" y2="41.5" stroke="${wellBotHighlight}" stroke-width="1" stroke-linecap="round"/>

    <!-- Bespoke 16px Monochrome Geometric Vector Glyph (centered at 27, 27) -->
    <g transform="translate(19, 19)">
      ${renderGlyph(spec.key, t)}
    </g>

    <!-- Optically Centered Label and Mono Sub-Label -->
    <text x="53" y="24" fill="${t.inkPrimary}" font-size="12" font-weight="800" letter-spacing="0.8" font-family="${FONT_DISPLAY}">${escXml(spec.label)}</text>
    <text x="53" y="39" fill="${t.inkMuted}" font-size="10" font-weight="600" letter-spacing="0.2" font-family="${FONT_MONO}">${escXml(spec.sub)}</text>

    <!-- Top-Right Recessed Hardware Key Index -->
    <text x="216" y="15.5" text-anchor="end" fill="${indexFill}" font-size="8" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(spec.index)}</text>${ledSlitXml}
  </g>

  <!-- Crisp 1px Outer Machined Perimeter -->
  <rect x="0.5" y="0.5" width="227" height="53" rx="11" fill="none" stroke="${outerBorder}" stroke-width="1"/>
</svg>
`;
}

/**
 * Render all 5 hardware keycap SVGs for the specified mode.
 * Returns a `{ filename: svgString }` map (e.g. `{ 'pill-portfolio-dark.svg': '<svg...' }`).
 */
export function renderKeycapSvgs(dark = true) {
  const t = getTheme(dark);
  const out = {};
  for (const spec of KEYCAP_SPECS) {
    const filename = `pill-${spec.key}-${t.mode}.svg`;
    const svg = renderKeycapSvg(spec, t);
    validateSvg(svg, filename, { maxBytes: 16384 });
    out[filename] = svg;
  }
  return out;
}

// ============================================================================
// Direct CLI Runner: writes and validates all 10 keycap SVGs (dark + light)
// ============================================================================

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  let count = 0;
  let totalBytes = 0;

  for (const dark of [true, false]) {
    const map = renderKeycapSvgs(dark);
    for (const [filename, svg] of Object.entries(map)) {
      const dest = path.join(ASSETS_DIR, filename);
      fs.writeFileSync(dest, svg, 'utf8');
      const res = validateSvg(svg, filename, { maxBytes: 16384 });
      count += 1;
      totalBytes += res.bytes;
      console.log(`[keycaps] wrote ${filename} (${res.bytes} B)`);
    }
  }

  console.log(`[keycaps] OK — ${count} SVGs validated (${(totalBytes / 1024).toFixed(2)} KB total)`);
}
