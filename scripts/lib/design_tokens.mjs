/**
 * Obsidian & Molten Tungsten Studio — Shared Design System & SVG Geometry Primitives
 * Repository: jayanthlanka22-art/jayanthlanka22-art
 *
 * Zero-dependency ESM foundation imported by all static and live SVG generators.
 * Enforces:
 *   - Unified Obsidian Studio (dark) & Swiss Studio Paper (light) palettes
 *   - Single brand accent (Molten Tungsten: #FF6A1A dark / #E8540D light)
 *   - Zero external URLs, zero <script>, zero <foreignObject>, zero emojis
 *   - Precision 7px corner drafting fiducials, 40px studio headers, 1200x38 slim bars
 *   - Strict XML well-formedness & degenerate objectBoundingBox gradient validation
 */

import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// 1. SHARED FONT STACKS & UNIFIED STUDIO THEME TOKENS
// ============================================================================

export const FONT_DISPLAY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, Helvetica, Arial, sans-serif";

export const FONT_MONO =
  "ui-monospace, 'SFMono-Regular', 'Cascadia Code', 'JetBrains Mono', Consolas, Menlo, monospace";

export const THEME = Object.freeze({
  dark: Object.freeze({
    mode: 'dark',
    isDark: true,

    // Unified Architectural Surfaces (Obsidian Studio)
    chassisBg: '#0B0C0E',
    chassisBgDeep: '#08090B',
    chassisSpot: '#151820',
    surface: '#111318',
    surfaceAlt: '#0E1014',
    subRow: '#161921',
    wellBg: '#1A1D26',
    hairline: '#23262F',
    hairlineSubtle: '#1C1F28',
    fiducial: '#3F4554',
    bevelTop: 'rgba(255,255,255,0.08)',

    // Unified Inks (calibrated >= 5:1 contrast for primary/secondary/muted)
    inkPrimary: '#F4F5F7',
    inkSecondary: '#A1A7B3',
    inkMuted: '#7A8291',
    inkFaint: '#4B5262',

    // ONLY Brand Accent (Molten Tungsten)
    accent: '#FF6A1A',
    accentBright: '#FF8542',
    accentDeep: '#C24914',
    accentSoft: 'rgba(255,106,26,0.12)',
    accentBorder: 'rgba(255,106,26,0.38)',
    accentPeak: '#FFE4C4',

    // Metallic Specular Tones (3D reflections & calibrated gauges only)
    titaniumLight: '#DCE4F0',
    titaniumMid: '#8F98A8',
    titaniumDark: '#3A4150',
    specularRim: '#E8EEF6',

    // Cohesive 5-Stop Ramp (3D voxel skyline & language spectrum)
    ramp: Object.freeze(['#161920', '#2B313E', '#5C3522', '#C84B14', '#FF6A1A']),

    // Shared Font Stacks
    fontDisplay: FONT_DISPLAY,
    fontMono: FONT_MONO,
  }),

  light: Object.freeze({
    mode: 'light',
    isDark: false,

    // Unified Architectural Surfaces (Swiss Studio Paper)
    chassisBg: '#FAFAFB',
    chassisBgDeep: '#F3F5F8',
    chassisSpot: '#F2F4F7',
    surface: '#FFFFFF',
    surfaceAlt: '#F4F5F8',
    subRow: '#F3F4F6',
    wellBg: '#F1F3F7',
    hairline: '#DDE1E9',
    hairlineSubtle: '#E6E9F0',
    fiducial: '#B8C0CE',
    bevelTop: 'rgba(255,255,255,0.92)',

    // Unified Inks
    inkPrimary: '#0E1014',
    inkSecondary: '#4B5563',
    inkMuted: '#646C7A',
    inkFaint: '#9AA3B2',

    // ONLY Brand Accent (Molten Tungsten — Light Calibrated)
    accent: '#E8540D',
    accentBright: '#F2651F',
    accentDeep: '#C23B04',
    accentSoft: 'rgba(232,84,13,0.08)',
    accentBorder: 'rgba(232,84,13,0.32)',
    accentPeak: '#FFF2E8',

    // Metallic Specular Tones (3D reflections & calibrated gauges only)
    titaniumLight: '#334155',
    titaniumMid: '#64748B',
    titaniumDark: '#CBD5E1',
    specularRim: '#475569',

    // Cohesive 5-Stop Ramp (3D voxel skyline & language spectrum)
    ramp: Object.freeze(['#ECEEF2', '#CBD2DC', '#F3B28F', '#EA6A2A', '#D94608']),

    // Shared Font Stacks
    fontDisplay: FONT_DISPLAY,
    fontMono: FONT_MONO,
  }),
});

/**
 * Resolve a THEME object from a boolean (`true` = dark, `false` = light),
 * mode string (`'dark'` | `'light'`), or existing theme object.
 */
export function getTheme(darkOrTheme = true) {
  if (darkOrTheme && typeof darkOrTheme === 'object' && 'chassisBg' in darkOrTheme) {
    return darkOrTheme;
  }
  if (darkOrTheme === 'light' || darkOrTheme === false) {
    return THEME.light;
  }
  return THEME.dark;
}

// ============================================================================
// 2. XML ESCAPING & PRECISION NUMBER FORMATTING
// ============================================================================

/**
 * Bulletproof XML entity escaping (&, <, >, ", ') plus illegal XML 1.0 control-char strip.
 */
export function escXml(str) {
  return String(str ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmtCoord(n) {
  const rounded = Math.round(Number(n) * 100) / 100;
  if (Object.is(rounded, -0) || rounded === 0) return '0';
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

// ============================================================================
// 3. ARCHITECTURAL CHASSIS GEOMETRY & STUDIO HEADER PRIMITIVES
// ============================================================================

/**
 * Render exact 7px precision corner drafting L-ticks at all 4 corners.
 *
 * @param {number} W - Viewport width
 * @param {number} H - Viewport height
 * @param {string|object} color - Stroke hex/rgba color (or THEME object)
 * @param {number} [inset=8] - Distance from outer edge in px
 * @param {number} [len=7] - Arm length of each L-tick in px
 * @returns {string} SVG <path> element
 */
export function renderFiducials(W, H, color, inset = 8, len = 7) {
  const stroke = typeof color === 'object' && color?.fiducial ? color.fiducial : String(color);
  const x0 = fmtCoord(inset);
  const y0 = fmtCoord(inset);
  const x1 = fmtCoord(W - inset);
  const y1 = fmtCoord(H - inset);
  const x0L = fmtCoord(inset + len);
  const y0L = fmtCoord(inset + len);
  const x1L = fmtCoord(W - inset - len);
  const y1L = fmtCoord(H - inset - len);

  const d =
    `M${x0} ${y0L}V${y0}H${x0L}` +
    `M${x1L} ${y0}H${x1}V${y0L}` +
    `M${x0} ${y1L}V${y1}H${x0L}` +
    `M${x1L} ${y1}H${x1}V${y1L}`;

  return `<path d="${d}" fill="none" stroke="${escXml(stroke)}" stroke-width="1" stroke-linecap="square"/>`;
}

/**
 * Render shared chassis <defs> children:
 *   - `#${idPrefix}-clip` : Rounded outer chassis <clipPath>
 *   - `#${idPrefix}-bg`   : Vertical monochrome obsidian / paper linearGradient (userSpaceOnUse)
 *   - `#${idPrefix}-spot` : Subtle overhead/focal spotlight radialGradient (userSpaceOnUse)
 *   - `#${idPrefix}-accent-spot` (opt-in via `opts.accentSpot`): ultra-subtle warm tungsten wash
 *
 * Returns inner <defs> markup by default so callers can include it inside `<defs>...</defs>`.
 * Pass `opts.wrap = true` to wrap in `<defs>...</defs>`.
 *
 * @param {string} idPrefix
 * @param {number} W
 * @param {number} H
 * @param {number} rx
 * @param {object|boolean|string} theme
 * @param {object} [opts]
 * @returns {string}
 */
export function renderChassisDefs(idPrefix, W, H, rx, theme, opts = {}) {
  const t = getTheme(theme);
  const pid = escXml(idPrefix);

  const spotCx = opts.spotCx ?? opts.spotX ?? W * 0.5;
  const spotCy = opts.spotCy ?? opts.spotY ?? H * 0.35;
  const spotR = opts.spotR ?? Math.max(W, H) * 0.52;
  const spotOpacity = opts.spotOpacity ?? (t.isDark ? 0.9 : 0.78);
  const bgTop = opts.bgTop ?? t.chassisBg;
  const bgBottom = opts.bgBottom ?? t.chassisBgDeep;

  const parts = [
    `<clipPath id="${pid}-clip">`,
    `  <rect x="0.5" y="0.5" width="${fmtCoord(W - 1)}" height="${fmtCoord(H - 1)}" rx="${fmtCoord(rx)}"/>`,
    `</clipPath>`,
    `<linearGradient id="${pid}-bg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${fmtCoord(H)}">`,
    `  <stop offset="0%" stop-color="${escXml(bgTop)}"/>`,
    `  <stop offset="100%" stop-color="${escXml(bgBottom)}"/>`,
    `</linearGradient>`,
    `<radialGradient id="${pid}-spot" gradientUnits="userSpaceOnUse" cx="${fmtCoord(spotCx)}" cy="${fmtCoord(spotCy)}" r="${fmtCoord(spotR)}">`,
    `  <stop offset="0%" stop-color="${escXml(t.chassisSpot)}" stop-opacity="${fmtCoord(spotOpacity)}"/>`,
    `  <stop offset="68%" stop-color="${escXml(t.chassisBg)}" stop-opacity="${t.isDark ? '0.28' : '0.22'}"/>`,
    `  <stop offset="100%" stop-color="${escXml(t.chassisBg)}" stop-opacity="0"/>`,
    `</radialGradient>`,
  ];

  if (opts.accentSpot) {
    const aOpts = typeof opts.accentSpot === 'object' ? opts.accentSpot : {};
    const acx = aOpts.cx ?? W * 0.82;
    const acy = aOpts.cy ?? H * 0.5;
    const ar = aOpts.r ?? Math.min(W, H) * 0.55;
    const aop = aOpts.opacity ?? (t.isDark ? 0.08 : 0.05);
    parts.push(
      `<radialGradient id="${pid}-accent-spot" gradientUnits="userSpaceOnUse" cx="${fmtCoord(acx)}" cy="${fmtCoord(acy)}" r="${fmtCoord(ar)}">`,
      `  <stop offset="0%" stop-color="${escXml(t.accent)}" stop-opacity="${fmtCoord(aop)}"/>`,
      `  <stop offset="60%" stop-color="${escXml(t.accent)}" stop-opacity="${fmtCoord(aop * 0.25)}"/>`,
      `  <stop offset="100%" stop-color="${escXml(t.accent)}" stop-opacity="0"/>`,
      `</radialGradient>`
    );
  }

  const body = parts.join('\n');
  return opts.wrap ? `<defs>\n${body}\n</defs>` : body;
}

/**
 * Convenience helper rendering the base chassis gradient + spotlight fill rects
 * referencing IDs created by `renderChassisDefs(idPrefix, ...)`.
 */
export function renderChassisFill(idPrefix, W, H, opts = {}) {
  const pid = escXml(idPrefix);
  const w = fmtCoord(W);
  const h = fmtCoord(H);
  const lines = [
    `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${pid}-bg)"/>`,
    `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${pid}-spot)"/>`,
  ];
  if (opts.accentSpot) {
    lines.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${pid}-accent-spot)"/>`);
  }
  return lines.join('\n');
}

/**
 * Render exact 1px crisp architectural outer border + corner fiducials + optional subtle top catchlight bevel.
 * Place AFTER the clipped content `<g clip-path="url(#${idPrefix}-clip)">` so frame strokes stay crisp on top.
 *
 * @param {string} idPrefix
 * @param {number} W
 * @param {number} H
 * @param {number} rx
 * @param {object|boolean|string} theme
 * @param {object} [opts]
 * @returns {string}
 */
export function renderChassisFrame(idPrefix, W, H, rx, theme, opts = {}) {
  const t = getTheme(theme);
  const pid = escXml(idPrefix);
  const showBevel = opts.bevel !== false;
  const showFiducials = opts.fiducials !== false;
  const inset = opts.fiducialInset ?? 8;
  const len = opts.fiducialLen ?? 7;
  const borderStroke = opts.borderColor ?? t.hairline;
  const fidColor = opts.fiducialColor ?? t.fiducial;

  const layers = [];

  if (showBevel) {
    const padX = Math.max(rx, 8);
    if (W - padX * 2 > 8) {
      layers.push(
        `  <line x1="${fmtCoord(padX)}" y1="1.5" x2="${fmtCoord(W - padX)}" y2="1.5" stroke="${escXml(t.bevelTop)}" stroke-width="1" stroke-linecap="round"/>`
      );
    }
  }

  if (showFiducials) {
    layers.push(`  ${renderFiducials(W, H, fidColor, inset, len)}`);
  }

  layers.push(
    `  <rect x="0.5" y="0.5" width="${fmtCoord(W - 1)}" height="${fmtCoord(H - 1)}" rx="${fmtCoord(rx)}" fill="none" stroke="${escXml(borderStroke)}" stroke-width="1"/>`
  );

  return `<g id="${pid}-frame">\n${layers.join('\n')}\n</g>`;
}

/**
 * Render exact unified 40px studio console header strip:
 *   - Background strip (`height="40"`, `theme.surfaceAlt`)
 *   - Left tag (`x="28" y="24"`): `<tspan fill="accent">0X</tspan> // SECTION TITLE`
 *   - Right tag (`x="W-28" y="24"`) OR live status dot pill (`opts.liveDot: true`)
 *   - 1px horizontal hairline at `y="40"`
 *
 * @param {number} W
 * @param {string} indexNum - e.g. '00', '01', '02', '03', '05'
 * @param {string} sectionTitle - e.g. 'VIEWPORT · CYCLES PBR'
 * @param {string} rightLabel - Right-side mono tag or live pill text
 * @param {object|boolean|string} theme
 * @param {object} [opts]
 * @returns {string}
 */
export function renderHeaderBar(W, indexNum, sectionTitle, rightLabel, theme, opts = {}) {
  const t = getTheme(theme);
  const wStr = fmtCoord(W);
  const titleText = sectionTitle ? ` // ${escXml(sectionTitle)}` : '';

  let rightBlock = '';
  if (opts.rightXml) {
    rightBlock = `  ${opts.rightXml}`;
  } else if (rightLabel && (opts.liveDot || opts.statusPill)) {
    const labelStr = String(rightLabel);
    const pillW = opts.pillWidth ?? Math.max(92, Math.ceil(labelStr.length * 6.6 + 38));
    const pillX = W - 28 - pillW;
    const dotX = pillX + 13;
    const dotColor = escXml(opts.dotColor ?? t.accent);
    const pillBorder = escXml(opts.pillAccentBorder ? t.accentBorder : t.hairline);
    const animateDot = opts.animateDot !== false;
    const pulseClassAttr = opts.pulseClass ? ` class="${escXml(opts.pulseClass)}"` : '';
    const haloAnim =
      animateDot && !opts.pulseClass
        ? `<animate attributeName="fill-opacity" values="0.14;0.42;0.14" dur="2.2s" repeatCount="indefinite"/>`
        : '';

    rightBlock = [
      `  <g>`,
      `    <rect x="${fmtCoord(pillX)}" y="8" width="${fmtCoord(pillW)}" height="24" rx="12" fill="${escXml(t.surface)}" stroke="${pillBorder}" stroke-width="1"/>`,
      `    <circle cx="${fmtCoord(dotX)}" cy="20" r="5" fill="${dotColor}" fill-opacity="0.24"${pulseClassAttr}>${haloAnim}</circle>`,
      `    <circle cx="${fmtCoord(dotX)}" cy="20" r="2.6" fill="${dotColor}"/>`,
      `    <text x="${fmtCoord(pillX + 24)}" y="23.4" fill="${escXml(t.inkPrimary)}" font-size="9.2" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(labelStr)}</text>`,
      `  </g>`,
    ].join('\n');
  } else if (rightLabel) {
    const rightFill = escXml(opts.rightColor ?? t.inkMuted);
    rightBlock = `  <text x="${fmtCoord(W - 28)}" y="24" text-anchor="end" fill="${rightFill}" font-size="10" font-weight="600" letter-spacing="1.0" font-family="${FONT_MONO}">${escXml(rightLabel)}</text>`;
  }

  return [
    `<g>`,
    `  <rect x="0" y="0" width="${wStr}" height="40" fill="${escXml(opts.bg ?? t.surfaceAlt)}"/>`,
    `  <text x="28" y="24" fill="${escXml(t.inkSecondary)}" font-size="10" font-weight="700" letter-spacing="1.5" font-family="${FONT_MONO}"><tspan fill="${escXml(t.accent)}">${escXml(indexNum)}</tspan>${titleText}</text>`,
    ...(rightBlock ? [rightBlock] : []),
    `  <line x1="0" y1="40" x2="${wStr}" y2="40" stroke="${escXml(opts.hairlineColor ?? t.hairline)}" stroke-width="1"/>`,
    `</g>`,
  ].join('\n');
}

/**
 * Render a standalone slim 1200 x 38 Obsidian / Swiss Paper architectural section bar SVG
 * (e.g. `04 // SELECTED PUBLIC WORKS` or `06 // CONTRIBUTION MATRIX`) so zero raw GitHub
 * Markdown text breaks the studio frame.
 *
 * @param {string} idPrefix
 * @param {string} indexNum
 * @param {string} sectionTitle
 * @param {string} rightLabel
 * @param {boolean|string|object} dark - `true`/`'dark'` for Obsidian, `false`/`'light'` for Swiss Paper
 * @param {object} [opts]
 * @returns {string} Complete standalone SVG document
 */
export function renderSlimSectionBar(idPrefix, indexNum, sectionTitle, rightLabel, dark = true, opts = {}) {
  const t = getTheme(dark);
  const W = opts.width ?? 1200;
  const H = opts.height ?? 38;
  const rx = opts.rx ?? 10;
  const pid = escXml(idPrefix);
  const titleText = sectionTitle ? ` // ${escXml(sectionTitle)}` : '';
  const ariaLabel =
    opts.ariaLabel ??
    `${indexNum} ${sectionTitle}${rightLabel ? ` — ${rightLabel}` : ''}`.trim();

  let rightBlock = '';
  if (opts.rightXml) {
    rightBlock = `    ${opts.rightXml}`;
  } else if (rightLabel && opts.liveDot) {
    const labelStr = String(rightLabel);
    const pillW = opts.pillWidth ?? Math.max(92, Math.ceil(labelStr.length * 6.4 + 36));
    const pillX = W - 28 - pillW;
    const dotX = pillX + 12;
    const dotColor = escXml(opts.dotColor ?? t.accent);
    const animateDot = opts.animateDot !== false;
    const haloAnim = animateDot
      ? `<animate attributeName="fill-opacity" values="0.14;0.42;0.14" dur="2.2s" repeatCount="indefinite"/>`
      : '';
    rightBlock = [
      `    <g>`,
      `      <rect x="${fmtCoord(pillX)}" y="8" width="${fmtCoord(pillW)}" height="22" rx="11" fill="${escXml(t.surface)}" stroke="${escXml(t.hairline)}" stroke-width="1"/>`,
      `      <circle cx="${fmtCoord(dotX)}" cy="19" r="4.5" fill="${dotColor}" fill-opacity="0.24">${haloAnim}</circle>`,
      `      <circle cx="${fmtCoord(dotX)}" cy="19" r="2.4" fill="${dotColor}"/>`,
      `      <text x="${fmtCoord(pillX + 22)}" y="22.2" fill="${escXml(t.inkPrimary)}" font-size="9" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(labelStr)}</text>`,
      `    </g>`,
    ].join('\n');
  } else if (rightLabel) {
    rightBlock = `    <text x="${fmtCoord(W - 28)}" y="22.8" text-anchor="end" fill="${escXml(opts.rightColor ?? t.inkMuted)}" font-size="9.5" font-weight="600" letter-spacing="1.0" font-family="${FONT_MONO}">${escXml(rightLabel)}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmtCoord(W)} ${fmtCoord(H)}" width="100%" role="img" aria-label="${escXml(ariaLabel)}">
  <defs>
${indentLines(renderChassisDefs(idPrefix, W, H, rx, t, { spotCx: W * 0.5, spotCy: H * 0.5, spotR: W * 0.45 }), 4)}
  </defs>
  <g clip-path="url(#${pid}-clip)">
${indentLines(renderChassisFill(idPrefix, W, H), 4)}
    <rect x="0" y="0" width="${fmtCoord(W)}" height="${fmtCoord(H)}" fill="${escXml(t.surfaceAlt)}" fill-opacity="0.62"/>
    <text x="28" y="22.8" fill="${escXml(t.inkSecondary)}" font-size="10" font-weight="700" letter-spacing="1.5" font-family="${FONT_MONO}"><tspan fill="${escXml(t.accent)}">${escXml(indexNum)}</tspan>${titleText}</text>
${rightBlock}
  </g>
${indentLines(renderChassisFrame(idPrefix, W, H, rx, t, { fiducialInset: 8, fiducialLen: 7 }), 2)}
</svg>
`;
}

function indentLines(text, spaces) {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line ? pad + line : line))
    .join('\n');
}

// ============================================================================
// 4. STRICT AUTOMATED SVG SECURITY, XML & GEOMETRY VALIDATOR
// ============================================================================

const ALLOWED_XML_NS_URLS = new Set([
  'http://www.w3.org/2000/svg',
  'https://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xlink',
  'https://www.w3.org/1999/xlink',
  'http://www.w3.org/XML/1998/namespace',
]);

/**
 * Parse opening tag attributes into `{ name, value }` pairs while detecting duplicate attributes
 * and illegal raw `<` inside attribute values.
 */
function parseTagAttributes(attrSource) {
  const attrs = [];
  const seen = new Set();
  const duplicates = [];
  let hasIllegalLt = false;

  const re = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(attrSource)) !== null) {
    const name = m[1];
    const value = m[2] !== undefined ? m[2] : m[3];
    if (seen.has(name)) {
      duplicates.push(name);
    } else {
      seen.add(name);
    }
    if (value.includes('<')) {
      hasIllegalLt = true;
    }
    attrs.push({ name, value });
  }

  return { attrs, map: Object.fromEntries(attrs.map((a) => [a.name, a.value])), duplicates, hasIllegalLt };
}

/**
 * Inspect an SVG path `d` string to determine whether its bounding box is degenerate
 * (0-width vertical or 0-height horizontal flat path).
 */
function isPathDegenerate(d) {
  if (!d || typeof d !== 'string') return false;
  const tokens = d.match(/[AaCcHhLlMmQqSsTtVvZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) return false;

  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const record = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  let cmd = '';
  let i = 0;
  const readNum = () => (i < tokens.length && !/^[A-Za-z]$/.test(tokens[i]) ? Number(tokens[i++]) : NaN);

  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) {
      cmd = tokens[i++];
      if (cmd === 'Z' || cmd === 'z') {
        cx = startX;
        cy = startY;
        record(cx, cy);
      }
      continue;
    }
    if (!cmd) break;

    switch (cmd) {
      case 'M': {
        cx = readNum();
        cy = readNum();
        startX = cx;
        startY = cy;
        record(cx, cy);
        cmd = 'L';
        break;
      }
      case 'm': {
        cx += readNum();
        cy += readNum();
        startX = cx;
        startY = cy;
        record(cx, cy);
        cmd = 'l';
        break;
      }
      case 'L':
      case 'T': {
        cx = readNum();
        cy = readNum();
        record(cx, cy);
        break;
      }
      case 'l':
      case 't': {
        cx += readNum();
        cy += readNum();
        record(cx, cy);
        break;
      }
      case 'H': {
        cx = readNum();
        record(cx, cy);
        break;
      }
      case 'h': {
        cx += readNum();
        record(cx, cy);
        break;
      }
      case 'V': {
        cy = readNum();
        record(cx, cy);
        break;
      }
      case 'v': {
        cy += readNum();
        record(cx, cy);
        break;
      }
      case 'C': {
        const x1 = readNum(), y1 = readNum();
        const x2 = readNum(), y2 = readNum();
        cx = readNum(); cy = readNum();
        record(x1, y1); record(x2, y2); record(cx, cy);
        break;
      }
      case 'c': {
        const x1 = cx + readNum(), y1 = cy + readNum();
        const x2 = cx + readNum(), y2 = cy + readNum();
        cx += readNum(); cy += readNum();
        record(x1, y1); record(x2, y2); record(cx, cy);
        break;
      }
      case 'S':
      case 'Q': {
        const x1 = readNum(), y1 = readNum();
        cx = readNum(); cy = readNum();
        record(x1, y1); record(cx, cy);
        break;
      }
      case 's':
      case 'q': {
        const x1 = cx + readNum(), y1 = cy + readNum();
        cx += readNum(); cy += readNum();
        record(x1, y1); record(cx, cy);
        break;
      }
      case 'A': {
        const rx = Math.abs(readNum()), ry = Math.abs(readNum());
        readNum(); readNum(); readNum();
        const nx = readNum(), ny = readNum();
        record(cx, cy);
        record(nx, ny);
        if (rx > 0 && ry > 0) {
          record((cx + nx) / 2, (cy + ny) / 2 + ry * 0.1);
          record((cx + nx) / 2 + rx * 0.1, (cy + ny) / 2);
        }
        cx = nx; cy = ny;
        break;
      }
      case 'a': {
        const rx = Math.abs(readNum()), ry = Math.abs(readNum());
        readNum(); readNum(); readNum();
        const nx = cx + readNum(), ny = cy + readNum();
        record(cx, cy);
        record(nx, ny);
        if (rx > 0 && ry > 0) {
          record((cx + nx) / 2, (cy + ny) / 2 + ry * 0.1);
          record((cx + nx) / 2 + rx * 0.1, (cy + ny) / 2);
        }
        cx = nx; cy = ny;
        break;
      }
      default:
        i++;
        break;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return false;
  return maxX - minX < 1e-6 || maxY - minY < 1e-6;
}

function isPolylineDegenerate(pointsStr) {
  if (!pointsStr) return false;
  const nums = pointsStr.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!nums || nums.length < 4) return true;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = Number(nums[i]);
    const y = Number(nums[i + 1]);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return maxX - minX < 1e-6 || maxY - minY < 1e-6;
}

function snippetAt(text, index, radius = 24) {
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + radius);
  const line = text.slice(0, index).split('\n').length;
  return `line ${line}: "${text.slice(start, end).replace(/\s+/g, ' ')}"`;
}

/**
 * Strict automated SVG verifier for GitHub Camo safety, XML well-formedness,
 * byte-budget compliance, and degenerate objectBoundingBox gradient prevention.
 *
 * Throws a clear, actionable Error detailing every violation if any check fails.
 *
 * @param {string} svgString
 * @param {string} [filename='inline.svg']
 * @param {object} [opts]
 * @param {number} [opts.maxBytes=250000]
 * @param {boolean} [opts.allowEmoji=false]
 * @param {boolean} [opts.strictUserSpaceOnUse=false]
 * @returns {{ ok: true, filename: string, bytes: number, kb: number }}
 */
export function validateSvg(svgString, filename = 'inline.svg', opts = { maxBytes: 250000 }) {
  const maxBytes = opts?.maxBytes ?? 250000;
  const allowEmoji = Boolean(opts?.allowEmoji);
  const strictUserSpaceOnUse = Boolean(opts?.strictUserSpaceOnUse);
  const errors = [];

  if (typeof svgString !== 'string' || svgString.trim().length === 0) {
    throw new Error(`[validateSvg] ${filename}: SVG input must be a non-empty string`);
  }

  const trimmed = svgString.trim().replace(/^<\?xml\s+[^?]*\?>\s*/i, '');
  if (!/^<svg[\s>]/i.test(trimmed) || !/<\/svg>$/i.test(trimmed)) {
    errors.push('Root document must start with <svg ...> and end with </svg>');
  }

  if (!/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(trimmed)) {
    errors.push('Root <svg> missing xmlns="http://www.w3.org/2000/svg"');
  }

  // 1. Byte size budget
  const bytes = Buffer.byteLength(svgString, 'utf8');
  if (bytes > maxBytes) {
    errors.push(
      `Byte size ${bytes.toLocaleString('en-US')} B (${(bytes / 1024).toFixed(1)} KB) exceeds maxBytes limit of ${maxBytes.toLocaleString('en-US')} B (${(maxBytes / 1024).toFixed(1)} KB)`
    );
  }

  // 2. Security & forbidden elements / CSS / URI checks
  if (/<script\b/i.test(svgString)) {
    errors.push('Forbidden <script> element detected (GitHub strips scripts and treats them as unsafe)');
  }
  if (/<foreignObject\b/i.test(svgString)) {
    errors.push('Forbidden <foreignObject> element detected (blocked by GitHub SVG sanitization)');
  }
  if (/@import\b/i.test(svgString)) {
    errors.push('Forbidden CSS @import rule detected (external fonts/styles are blocked on GitHub)');
  }
  if (/javascript\s*:/i.test(svgString)) {
    errors.push('Forbidden javascript: URI detected');
  }

  // External http(s):// references (whitelist standard W3C XML namespaces only)
  const urlRe = /https?:\/\/[^\s"'<>()]+/gi;
  let urlMatch;
  while ((urlMatch = urlRe.exec(svgString)) !== null) {
    const cleaned = urlMatch[0].replace(/[;,.)]+$/, '');
    if (!ALLOWED_XML_NS_URLS.has(cleaned)) {
      errors.push(`Forbidden external URL reference (${snippetAt(svgString, urlMatch.index)}): ${cleaned}`);
    }
  }

  // 3. Unescaped '&' check across ENTIRE file (explicitly including XML comments!)
  const bareAmpRe = /&(?!(?:amp|lt|gt|quot|apos|#[0-9]+|#x[0-9a-fA-F]+);)/g;
  let ampMatch;
  while ((ampMatch = bareAmpRe.exec(svgString)) !== null) {
    errors.push(`Unescaped '&' outside valid XML entity (${snippetAt(svgString, ampMatch.index)})`);
    if (errors.length > 25) break;
  }

  // XML 1.0 forbids '--' inside comments
  const commentRe = /<!--([\s\S]*?)-->/g;
  let cMatch;
  while ((cMatch = commentRe.exec(svgString)) !== null) {
    if (cMatch[1].includes('--') || cMatch[1].endsWith('-')) {
      errors.push(`Invalid '--' sequence inside XML comment (${snippetAt(svgString, cMatch.index)})`);
    }
  }

  // Optional zero-emoji enforcement (default strict)
  if (!allowEmoji && /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(svgString)) {
    errors.push('Forbidden emoji/pictograph detected (studio typography uses vector icons only)');
  }

  // 4. Parse all XML tags: check balanced stack, inline on* handlers, duplicate attrs,
  //    NaN/undefined/Infinity values, and degenerate objectBoundingBox gradients.
  const withoutComments = svgString
    .replace(/^<\?xml\s+[^?]*\?>/i, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  if (withoutComments.includes('<!--')) {
    errors.push('Unclosed XML comment ("<!--" without matching "-->")');
  }
  const tagScanSource = withoutComments.replace(/<style\b([^>]*)>[\s\S]*?<\/style>/gi, '<style$1></style>');

  const tagRe = /<\/?([A-Za-z_][\w:.-]*)((?:\s+(?:[^"'<>/]|"[^"]*"|'[^']*'|\/(?!>))*)?)\s*(\/?)>/g;
  const textOnly = tagScanSource.replace(tagRe, '');
  if (textOnly.includes('<')) {
    errors.push('Unescaped "<" character detected inside XML text content');
  }
  const stack = [];
  const obbLinearGradIds = new Set();
  const referencedElements = [];

  let tm;
  while ((tm = tagRe.exec(tagScanSource)) !== null) {
    const full = tm[0];
    const tagName = tm[1];
    const attrSource = tm[2] || '';
    const selfClosing = tm[3] === '/';
    const isClosing = full.startsWith('</');

    if (isClosing) {
      const top = stack.pop();
      if (top !== tagName) {
        errors.push(`Mismatched XML closing tag </${tagName}> (expected </${top || 'NONE'}>)`);
        break;
      }
      continue;
    }

    if (!selfClosing) {
      stack.push(tagName);
    }

    const { attrs, map, duplicates, hasIllegalLt } = parseTagAttributes(attrSource);

    if (duplicates.length > 0) {
      errors.push(`Duplicate attribute(s) [${duplicates.join(', ')}] on <${tagName}>`);
    }
    if (hasIllegalLt) {
      errors.push(`Unescaped '<' inside attribute value on <${tagName}>`);
    }

    for (const { name, value } of attrs) {
      if (/^on[a-z]+$/i.test(name)) {
        errors.push(`Forbidden inline event handler attribute "${name}=..." on <${tagName}>`);
      }
      if (/\b(?:NaN|Infinity|undefined)\b/.test(value)) {
        errors.push(`Invalid computed value "${value}" in ${name} on <${tagName}>`);
      }
    }

    // Check gradients for objectBoundingBox violations
    if (tagName === 'linearGradient' || tagName === 'radialGradient') {
      const gu = map.gradientUnits;
      const gid = map.id;
      if (gu && gu.toLowerCase() === 'objectboundingbox') {
        errors.push(
          `Forbidden explicit gradientUnits="objectBoundingBox" on <${tagName}${gid ? ` id="${gid}"` : ''}>; use gradientUnits="userSpaceOnUse"`
        );
      } else if (!gu || gu !== 'userSpaceOnUse') {
        if (strictUserSpaceOnUse) {
          errors.push(
            `<${tagName}${gid ? ` id="${gid}"` : ''}> missing gradientUnits="userSpaceOnUse"`
          );
        }
        if (tagName === 'linearGradient' && gid) {
          obbLinearGradIds.add(gid);
        }
      }
    }

    // Record elements referencing url(#...) for degenerate OBB gradient check
    const refSources = [map.stroke, map.fill, map.style].filter(Boolean).join(' ');
    if (refSources.includes('url(#')) {
      const refs = [];
      const refRe = /url\(#([^)\s'"]+)\)/g;
      let rm;
      while ((rm = refRe.exec(refSources)) !== null) {
        refs.push(rm[1]);
      }
      if (refs.length > 0) {
        referencedElements.push({ tagName, map, refs });
      }
    }
  }

  if (stack.length > 0) {
    errors.push(`Unclosed XML tag(s) remaining at end of SVG: ${stack.join(', ')}`);
  }

  // Cross-check implicit objectBoundingBox <linearGradient> against degenerate geometry
  if (obbLinearGradIds.size > 0) {
    for (const el of referencedElements) {
      for (const refId of el.refs) {
        if (!obbLinearGradIds.has(refId)) continue;

        if (el.tagName === 'line') {
          const x1 = Number(el.map.x1 ?? 0);
          const y1 = Number(el.map.y1 ?? 0);
          const x2 = Number(el.map.x2 ?? 0);
          const y2 = Number(el.map.y2 ?? 0);
          if (Math.abs(x1 - x2) < 1e-6 || Math.abs(y1 - y2) < 1e-6) {
            const axis = Math.abs(x1 - x2) < 1e-6 ? '0-width vertical' : '0-height horizontal';
            errors.push(
              `Degenerate objectBoundingBox <linearGradient id="${refId}"> referenced by ${axis} <line> (renders invisible in SVG); set gradientUnits="userSpaceOnUse" or replace with <rect>`
            );
          } else {
            errors.push(
              `Implicit objectBoundingBox <linearGradient id="${refId}"> referenced by <line>; set gradientUnits="userSpaceOnUse" or replace with <rect>`
            );
          }
        } else if (el.tagName === 'path' && isPathDegenerate(el.map.d)) {
          errors.push(
            `Degenerate objectBoundingBox <linearGradient id="${refId}"> referenced by flat <path d="${el.map.d}"> (0-width or 0-height bbox renders invisible); set gradientUnits="userSpaceOnUse" or replace with <rect>`
          );
        } else if (el.tagName === 'polyline' && isPolylineDegenerate(el.map.points)) {
          errors.push(
            `Degenerate objectBoundingBox <linearGradient id="${refId}"> referenced by flat <polyline>; set gradientUnits="userSpaceOnUse" or replace with <rect>`
          );
        } else if (el.tagName === 'rect') {
          const w = Number(el.map.width ?? 0);
          const h = Number(el.map.height ?? 0);
          if (w <= 0 || h <= 0) {
            errors.push(
              `Degenerate objectBoundingBox <linearGradient id="${refId}"> referenced by 0-area <rect>; set gradientUnits="userSpaceOnUse" and non-zero width/height`
            );
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `[validateSvg] FAILED for "${filename}" (${errors.length} violation${errors.length === 1 ? '' : 's'}):\n` +
        errors.map((e) => `  - ${e}`).join('\n')
    );
  }

  return {
    ok: true,
    filename,
    bytes,
    kb: Number((bytes / 1024).toFixed(2)),
  };
}

// ============================================================================
// 5. BATCH FILE VERIFICATION HELPER
// ============================================================================

/**
 * Read and strictly validate one or more SVG files on disk using `validateSvg`.
 *
 * @param {string|string[]} filePaths
 * @param {object} [opts] - Passed through to `validateSvg`; set `throwOnError: false` to return failures
 * @returns {{ ok: boolean, count: number, totalBytes: number, results: Array<object> }}
 */
export function runXmlVerify(filePaths, opts = {}) {
  const list = Array.isArray(filePaths) ? filePaths : [filePaths];
  const throwOnError = opts.throwOnError !== false;
  const results = [];
  const failures = [];
  let totalBytes = 0;

  for (const fp of list) {
    const absPath = path.resolve(fp);
    const label = path.basename(absPath);
    try {
      const content = fs.readFileSync(absPath, 'utf8');
      const res = validateSvg(content, label, opts);
      totalBytes += res.bytes;
      results.push({ ...res, path: absPath });
    } catch (err) {
      failures.push({ path: absPath, filename: label, error: err.message });
      results.push({ ok: false, path: absPath, filename: label, error: err.message });
    }
  }

  if (failures.length > 0 && throwOnError) {
    throw new Error(
      `[runXmlVerify] ${failures.length}/${list.length} SVG file(s) failed validation:\n\n` +
        failures.map((f) => f.error).join('\n\n')
    );
  }

  return {
    ok: failures.length === 0,
    count: list.length,
    totalBytes,
    results,
  };
}
