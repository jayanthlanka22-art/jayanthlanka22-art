/**
 * 4 Animated Clickable 2x2 Bento Project Cards (590 x 220)
 * Outputs:
 *   assets/card-{portfolio,shophub,taskflow,bytestream}-{dark,light}.svg
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FONT_DISPLAY,
  FONT_MONO,
  escXml,
  getTheme,
  renderChassisDefs,
  renderChassisFill,
  renderChassisFrame,
  validateSvg,
} from '../lib/design_tokens.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../../assets');

const W = 590;
const H = 220;
const RX = 12;

export const BENTO_PROJECTS = Object.freeze([
  Object.freeze({
    key: 'portfolio',
    num: '01',
    category: 'WEB · 3D',
    status: 'LIVE ON VERCEL ↗',
    isLive: true,
    title: 'Digital HQ & 3D Portfolio',
    desc1: 'Full-stack studio HQ with Three.js / R3F interactive',
    desc2: 'shaders, telemetry analytics & JWT-secured CMS.',
    tags: Object.freeze(['React', 'TypeScript', 'Three.js', 'Express', 'MongoDB']),
    repo: 'github.com/jayanthlanka22-art/portfolio',
    emblem: 'cube',
  }),
  Object.freeze({
    key: 'shophub',
    num: '02',
    category: 'COMMERCE',
    status: 'LIVE ON RENDER ↗',
    isLive: true,
    title: 'ShopHub E-Commerce',
    desc1: 'Commerce engine with guest-to-auth cart merge, order',
    desc2: 'state machine, httpOnly refresh auth & admin suite.',
    tags: Object.freeze(['React', 'TypeScript', 'Zustand', 'Express', 'MongoDB']),
    repo: 'github.com/jayanthlanka22-art/shophub',
    emblem: 'commerce',
  }),
  Object.freeze({
    key: 'taskflow',
    num: '03',
    category: 'REAL-TIME',
    status: 'OPEN SOURCE ↗',
    isLive: false,
    title: 'TaskFlow Real-Time Kanban',
    desc1: 'Collaborative workspace with Socket.IO multi-tab sync,',
    desc2: 'rotating token reuse detection, RBAC & Zod schemas.',
    tags: Object.freeze(['React', 'TypeScript', 'Socket.IO', 'Express', 'MongoDB']),
    repo: 'github.com/jayanthlanka22-art/taskflow',
    emblem: 'kanban',
  }),
  Object.freeze({
    key: 'bytestream',
    num: '04',
    category: 'PUBLISHING',
    status: 'OPEN SOURCE ↗',
    isLive: false,
    title: 'ByteStream Publishing',
    desc1: 'Layered monorepo CMS with Controller → Service → ORM',
    desc2: 'isolation, in-memory JWT & silent refresh flows.',
    tags: Object.freeze(['React', 'TypeScript', 'Prisma', 'Express', 'Tailwind']),
    repo: 'github.com/jayanthlanka22-art/blogging-platform',
    emblem: 'strata',
  }),
]);

function fmt(n) {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

/**
 * Render bespoke 96 x 72 subtle pure-SMIL animated architectural mini-emblem.
 */
function renderAnimatedEmblem(kind, t) {
  const monoStrong = t.isDark ? t.titaniumLight : '#1E2430';
  const monoMid = t.isDark ? t.titaniumMid : '#64748B';
  const monoFaint = t.isDark ? '#2D3240' : '#D0D6E2';
  const innerStroke = t.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(15,23,42,0.04)';

  const frameReticle = [
    `<rect x="0" y="0" width="96" height="72" rx="8" fill="${t.wellBg}" stroke="${t.hairlineSubtle}" stroke-width="1"/>`,
    `<rect x="1" y="1" width="94" height="70" rx="7" fill="none" stroke="${innerStroke}" stroke-width="1"/>`,
    `<path d="M5 9V5H9M87 5H91V9M5 63V67H9M87 67H91V63" fill="none" stroke="${t.fiducial}" stroke-width="0.75" stroke-opacity="0.55" stroke-linecap="square"/>`,
  ].join('\n      ');

  if (kind === 'cube') {
    // Isometric 3D wireframe cube with pulsing tungsten active vertex + orbiting coordinate dot
    const orbitPath = 'M 14 36 A 34 12 -14 1 0 82 36 A 34 12 -14 1 0 14 36';
    return `${frameReticle}
      <!-- Subtle drafting crosshairs -->
      <line x1="10" y1="36" x2="86" y2="36" stroke="${monoFaint}" stroke-width="0.7" stroke-dasharray="2 3"/>
      <line x1="48" y1="7" x2="48" y2="65" stroke="${monoFaint}" stroke-width="0.7" stroke-dasharray="2 3"/>
      <!-- Orbital coordinate track -->
      <path d="${orbitPath}" fill="none" stroke="${monoFaint}" stroke-width="0.85" stroke-dasharray="2.5 3"/>
      <!-- Subtle top/left plane shading -->
      <polygon points="48,14 67,25 48,36 29,25" fill="${t.surface}" fill-opacity="${t.isDark ? '0.68' : '0.72'}"/>
      <polygon points="29,25 48,36 48,58 29,47" fill="${t.subRow}" fill-opacity="${t.isDark ? '0.45' : '0.55'}"/>
      <!-- Hidden isometric rear edges -->
      <path d="M48 14V36M48 36L29 47M48 36L67 47" fill="none" stroke="${monoMid}" stroke-width="0.85" stroke-dasharray="2 2" stroke-opacity="0.78"/>
      <!-- Outer isometric wireframe cube -->
      <polygon points="48,14 67,25 67,47 48,58 29,47 29,25" fill="none" stroke="${monoStrong}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M29 25L48 36L67 25M48 36V58" fill="none" stroke="${monoStrong}" stroke-width="1.1" stroke-linejoin="round"/>
      <!-- Inner tungsten isometric core facet -->
      <polygon points="48,25 56.5,30 48,35 39.5,30" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1"/>
      <!-- Corner vertices -->
      <circle cx="67" cy="25" r="1.5" fill="${monoStrong}"/>
      <circle cx="29" cy="25" r="1.5" fill="${monoStrong}"/>
      <circle cx="48" cy="58" r="1.5" fill="${monoMid}"/>
      <!-- Subtly pulsing tungsten active vertex -->
      <circle cx="48" cy="14" r="4.8" fill="${t.accent}" fill-opacity="0.24">
        <animate attributeName="r" values="3.8;6.2;3.8" dur="2.6s" repeatCount="indefinite"/>
        <animate attributeName="fill-opacity" values="0.32;0.10;0.32" dur="2.6s" repeatCount="indefinite"/>
      </circle>
      <circle cx="48" cy="14" r="2.3" fill="${t.accent}"/>
      <!-- Gently orbiting coordinate dot -->
      <circle r="3.4" fill="${t.accent}" fill-opacity="0.24">
        <animateMotion dur="5.6s" repeatCount="indefinite" path="${orbitPath}"/>
      </circle>
      <circle r="1.75" fill="${t.accentBright}">
        <animateMotion dur="5.6s" repeatCount="indefinite" path="${orbitPath}"/>
      </circle>`;
  }

  if (kind === 'commerce') {
    // 3 isometric stacked commerce layers + tungsten status beacon stepping through order-state nodes
    return `${frameReticle}
      <!-- Vertical registration axis -->
      <line x1="43" y1="9" x2="43" y2="63" stroke="${monoFaint}" stroke-width="0.75" stroke-dasharray="2 2"/>
      <!-- Layer 3 (bottom): Order FSM -->
      <polygon points="43,41 68,51 43,61 18,51" fill="${t.subRow}" stroke="${monoMid}" stroke-width="1.05" stroke-linejoin="round"/>
      <polygon points="43,41 68,51 43,61 18,51" fill="none" stroke="${t.accent}" stroke-width="1.15" stroke-linejoin="round" stroke-opacity="0">
        <animate attributeName="stroke-opacity" values="0;0;0;0;0.82;0.82;0" keyTimes="0;0.24;0.33;0.58;0.67;0.92;1" dur="3.6s" repeatCount="indefinite"/>
      </polygon>
      <!-- Layer 2 (middle): Cart Merge -->
      <polygon points="43,26 68,36 43,46 18,36" fill="${t.surface}" stroke="${monoStrong}" stroke-width="1.05" stroke-linejoin="round"/>
      <polygon points="43,26 68,36 43,46 18,36" fill="none" stroke="${t.accent}" stroke-width="1.15" stroke-linejoin="round" stroke-opacity="0">
        <animate attributeName="stroke-opacity" values="0;0;0.82;0.82;0;0;0" keyTimes="0;0.24;0.33;0.58;0.67;0.92;1" dur="3.6s" repeatCount="indefinite"/>
      </polygon>
      <!-- Layer 1 (top): Checkout State -->
      <polygon points="43,11 68,21 43,31 18,21" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1.15" stroke-linejoin="round"/>
      <circle cx="43" cy="21" r="1.8" fill="${t.accent}"/>
      <!-- Order-state node rail on right -->
      <line x1="78" y1="21" x2="78" y2="51" stroke="${monoMid}" stroke-width="0.95"/>
      <circle cx="78" cy="21" r="2.2" fill="${t.surface}" stroke="${monoStrong}" stroke-width="1"/>
      <circle cx="78" cy="36" r="2.2" fill="${t.surface}" stroke="${monoStrong}" stroke-width="1"/>
      <circle cx="78" cy="51" r="2.2" fill="${t.surface}" stroke="${monoMid}" stroke-width="1"/>
      <!-- Stepping tungsten order-state beacon -->
      <circle cx="78" cy="21" r="5" fill="${t.accent}" fill-opacity="0.26">
        <animate attributeName="cy" values="21;21;36;36;51;51;21" keyTimes="0;0.24;0.33;0.58;0.67;0.92;1" dur="3.6s" repeatCount="indefinite"/>
      </circle>
      <circle cx="78" cy="21" r="2.4" fill="${t.accent}">
        <animate attributeName="cy" values="21;21;36;36;51;51;21" keyTimes="0;0.24;0.33;0.58;0.67;0.92;1" dur="3.6s" repeatCount="indefinite"/>
      </circle>`;
  }

  if (kind === 'kanban') {
    // 3 minimalist Kanban columns with one tungsten highlight card smoothly sliding between lanes + sync bus
    const syncPath = 'M 21 60 C 36 67, 60 67, 75 60';
    return `${frameReticle}
      <!-- 3 Minimalist Kanban Columns -->
      <rect x="10" y="10" width="22" height="45" rx="3" fill="${t.subRow}" stroke="${monoFaint}" stroke-width="0.9"/>
      <rect x="37" y="10" width="22" height="45" rx="3" fill="${t.subRow}" stroke="${monoFaint}" stroke-width="0.9"/>
      <rect x="64" y="10" width="22" height="45" rx="3" fill="${t.subRow}" stroke="${monoFaint}" stroke-width="0.9"/>
      <!-- Column lane headers -->
      <line x1="13" y1="14" x2="22" y2="14" stroke="${monoMid}" stroke-width="1.2" stroke-linecap="round"/>
      <line x1="40" y1="14" x2="50" y2="14" stroke="${t.accent}" stroke-width="1.2" stroke-linecap="round"/>
      <line x1="67" y1="14" x2="77" y2="14" stroke="${monoStrong}" stroke-width="1.2" stroke-linecap="round"/>
      <!-- Column 1 static cards -->
      <rect x="13" y="18" width="16" height="8" rx="1.6" fill="${t.surface}" stroke="${monoMid}" stroke-width="0.95"/>
      <rect x="13" y="29" width="16" height="8" rx="1.6" fill="${t.surface}" stroke="${monoMid}" stroke-width="0.95"/>
      <rect x="13" y="40" width="16" height="8" rx="1.6" fill="none" stroke="${monoFaint}" stroke-width="0.95"/>
      <!-- Column 2 lower static cards (top slot open for sliding active card) -->
      <rect x="40" y="29" width="16" height="8" rx="1.6" fill="${t.surface}" stroke="${monoMid}" stroke-width="0.95"/>
      <rect x="40" y="40" width="16" height="8" rx="1.6" fill="none" stroke="${monoFaint}" stroke-width="0.95"/>
      <!-- Column 3 lower static cards (top slot open as landing dock) -->
      <rect x="67" y="29" width="16" height="8" rx="1.6" fill="${t.surface}" stroke="${monoStrong}" stroke-width="0.95"/>
      <rect x="67" y="40" width="16" height="8" rx="1.6" fill="${t.surface}" stroke="${monoMid}" stroke-width="0.95"/>
      <!-- Subtle dotted landing target in Col 3 top slot -->
      <rect x="67" y="18" width="16" height="8" rx="1.6" fill="none" stroke="${monoMid}" stroke-opacity="0.55" stroke-width="0.85" stroke-dasharray="2 2"/>
      <!-- Live Socket.IO sliding tungsten Kanban card (Col 2 <-> Col 3) -->
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;27 0;27 0;0 0" keyTimes="0;0.28;0.48;0.78;1" calcMode="spline" keySplines="0.4 0 0.2 1;0.4 0 0.2 1;0.4 0 0.2 1;0.4 0 0.2 1" dur="4.2s" repeatCount="indefinite"/>
        <rect x="40" y="18" width="16" height="8" rx="1.6" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1.15"/>
        <line x1="43" y1="22" x2="51" y2="22" stroke="${t.accent}" stroke-width="1.1" stroke-linecap="round"/>
      </g>
      <!-- Real-time Socket.IO sync bus -->
      <path d="${syncPath}" fill="none" stroke="${t.accent}" stroke-width="0.95" stroke-opacity="0.6" stroke-dasharray="2 2.5"/>
      <circle r="3.4" fill="${t.accent}" fill-opacity="0.24">
        <animateMotion dur="2.6s" repeatCount="indefinite" path="${syncPath}"/>
      </circle>
      <circle r="1.8" fill="${t.accent}">
        <animateMotion dur="2.6s" repeatCount="indefinite" path="${syncPath}"/>
      </circle>`;
  }

  // 'strata': 3 clean layered architecture strata (SPA -> API -> ORM) with vertical request-pulse packet
  const reqPath = 'M 24 15.5 L 24 56.5';
  const resPath = 'M 72 56.5 L 72 15.5';
  return `${frameReticle}
      <!-- Vertical request and response buses -->
      <line x1="24" y1="15.5" x2="24" y2="56.5" stroke="${t.accent}" stroke-width="1.05" stroke-opacity="0.65"/>
      <line x1="72" y1="15.5" x2="72" y2="56.5" stroke="${monoMid}" stroke-width="0.9" stroke-dasharray="2 2" stroke-opacity="0.72"/>
      <!-- Stratum 1: SPA -->
      <rect x="14" y="9" width="68" height="13" rx="3" fill="${t.surface}" stroke="${monoStrong}" stroke-width="1.05"/>
      <text x="48" y="18" text-anchor="middle" fill="${monoStrong}" font-size="7.4" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">SPA</text>
      <!-- Stratum 2: API (Molten tungsten active layer) -->
      <rect x="14" y="29.5" width="68" height="13" rx="3" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1.1"/>
      <text x="48" y="38.5" text-anchor="middle" fill="${t.accent}" font-size="7.4" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">API</text>
      <!-- Stratum 3: ORM -->
      <rect x="14" y="50" width="68" height="13" rx="3" fill="${t.subRow}" stroke="${monoMid}" stroke-width="1.05"/>
      <text x="48" y="59" text-anchor="middle" fill="${monoMid}" font-size="7.4" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">ORM</text>
      <!-- Static bus junction nodes -->
      <circle cx="24" cy="15.5" r="1.8" fill="${monoStrong}"/>
      <circle cx="24" cy="36" r="2.1" fill="${t.accent}"/>
      <circle cx="24" cy="56.5" r="1.8" fill="${monoMid}"/>
      <circle cx="72" cy="15.5" r="1.5" fill="${monoMid}"/>
      <circle cx="72" cy="36" r="1.5" fill="${monoMid}"/>
      <circle cx="72" cy="56.5" r="1.5" fill="${monoMid}"/>
      <!-- Animated tungsten request pulse (SPA -> API -> ORM) -->
      <circle r="4" fill="${t.accent}" fill-opacity="0.26">
        <animateMotion dur="2.2s" repeatCount="indefinite" path="${reqPath}"/>
      </circle>
      <circle r="2" fill="${t.accentBright}">
        <animateMotion dur="2.2s" repeatCount="indefinite" path="${reqPath}"/>
      </circle>
      <!-- Subtle titanium response pulse (ORM -> API -> SPA); negative begin prevents t=0 origin artifact -->
      <circle r="1.5" fill="${monoStrong}" fill-opacity="0.85">
        <animateMotion dur="2.2s" begin="-1.1s" repeatCount="indefinite" path="${resPath}"/>
      </circle>`;
}

/**
 * Render one 590 x 220 animated Bento Project Card SVG.
 *
 * @param {object} proj
 * @param {boolean} [dark=true]
 * @returns {string}
 */
export function renderBentoCardSvg(proj, dark = true) {
  const t = getTheme(dark);
  const idPrefix = `card-${proj.key}`;

  // 5 crisp monochrome tech pills on ONE single horizontal line (y=138, balanced dynamic widths)
  let px = 24;
  const pillsXml = proj.tags
    .map((tag) => {
      const w = Math.max(56, Math.round(tag.length * 6.8 + 24));
      const markup = `<g transform="translate(${px}, 138)">
      <rect x="0" y="0" width="${w}" height="24" rx="5" fill="${t.surface}" stroke="${t.hairline}" stroke-width="1"/>
      <line x1="5" y1="1" x2="${w - 5}" y2="1" stroke="${t.bevelTop}" stroke-width="0.8" stroke-linecap="round"/>
      <text x="${fmt(w / 2)}" y="15.5" text-anchor="middle" fill="${t.inkSecondary}" font-size="10" font-weight="700" letter-spacing="0.3" font-family="${FONT_MONO}">${escXml(tag)}</text>
    </g>`;
      px += w + 8;
      return markup;
    })
    .join('\n    ');

  // Top micro-header right status (pulsing tungsten dot for live deployments, muted ink for open source)
  const statusTextWidth = Math.ceil(proj.status.length * 6.35);
  const liveDotX = 566 - statusTextWidth - 9;
  const statusXml = proj.isLive
    ? `<circle cx="${liveDotX}" cy="18.6" r="4.8" fill="${t.accent}" fill-opacity="0.22">
      <animate attributeName="fill-opacity" values="0.14;0.42;0.14" dur="2.2s" repeatCount="indefinite"/>
    </circle>
    <circle cx="${liveDotX}" cy="18.6" r="2.4" fill="${t.accent}"/>
    <text x="566" y="22" text-anchor="end" fill="${t.inkPrimary}" font-size="9.4" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">${escXml(proj.status)}</text>`
    : `<text x="566" y="22" text-anchor="end" fill="${t.inkMuted}" font-size="9.4" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">${escXml(proj.status)}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escXml(proj.title)} — ${escXml(proj.category)}">
  <defs>
${renderChassisDefs(idPrefix, W, H, RX, t, { spotCx: 495, spotCy: 84, spotR: 320 })
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}
  </defs>

  <g clip-path="url(#${idPrefix}-clip)">
${renderChassisFill(idPrefix, W, H)
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}

    <!-- Top Micro-Header Strip (y=0..36) -->
    <rect x="0" y="0" width="${W}" height="36" fill="${t.surfaceAlt}"/>
    <line x1="0" y1="36" x2="${W}" y2="36" stroke="${t.hairline}" stroke-width="1"/>
    <text x="24" y="22" fill="${t.inkSecondary}" font-size="9.6" font-weight="700" letter-spacing="1.4" font-family="${FONT_MONO}"><tspan fill="${t.accent}">${escXml(proj.num)}</tspan> / ${escXml(proj.category)}</text>
    ${statusXml}

    <!-- Left Editorial Column (x=24, strictly within max 420px clearance before emblem at x=470) -->
    <text x="24" y="69" fill="${t.inkPrimary}" font-size="19" font-weight="800" letter-spacing="-0.4" font-family="${FONT_DISPLAY}">${escXml(proj.title)}</text>
    <text x="24" y="93" fill="${t.inkSecondary}" font-size="12.2" font-weight="500" font-family="${FONT_DISPLAY}">${escXml(proj.desc1)}</text>
    <text x="24" y="111" fill="${t.inkSecondary}" font-size="12.2" font-weight="500" font-family="${FONT_DISPLAY}">${escXml(proj.desc2)}</text>

    <!-- Bespoke Animated Mini-Emblem (96 x 72 at x=470, y=50) -->
    <g transform="translate(470, 50)">
      ${renderAnimatedEmblem(proj.emblem, t)}
    </g>

    <!-- 5 Monochrome Tech Pills on Single Horizontal Line (y=138) -->
    ${pillsXml}

    <!-- Bottom Architectural Hairline Footer (y=178..220) -->
    <rect x="0" y="178" width="${W}" height="42" fill="${t.surfaceAlt}"/>
    <line x1="0" y1="178" x2="${W}" y2="178" stroke="${t.hairline}" stroke-width="1"/>
    <text x="24" y="202.5" fill="${t.inkMuted}" font-size="10" font-weight="600" letter-spacing="0.2" font-family="${FONT_MONO}">${escXml(proj.repo)}</text>
    <text x="566" y="202.5" text-anchor="end" fill="${t.accent}" font-size="10" font-weight="800" letter-spacing="1.0" font-family="${FONT_MONO}">EXPLORE ↗</text>
  </g>

${renderChassisFrame(idPrefix, W, H, RX, t, { fiducialInset: 7, fiducialLen: 6 })
  .split('\n')
  .map((l) => '  ' + l)
  .join('\n')}
</svg>
`;
}

/**
 * Render all 4 Bento Project Card SVGs for the requested theme mode.
 *
 * @param {boolean} [dark=true]
 * @returns {Array<{ key: string, filename: string, svg: string }>}
 */
export function renderBentoCardSvgs(dark = true) {
  const suffix = dark ? 'dark' : 'light';
  return BENTO_PROJECTS.map((proj) => ({
    key: proj.key,
    filename: `card-${proj.key}-${suffix}.svg`,
    svg: renderBentoCardSvg(proj, dark),
  }));
}

/**
 * Generate, validate, and write all 8 Bento card SVGs (4 projects x dark/light).
 *
 * @param {string} [outDir=ASSETS_DIR]
 * @returns {Array<{ filename: string, path: string, bytes: number, kb: number }>}
 */
export function writeBentoCardSvgs(outDir = ASSETS_DIR) {
  fs.mkdirSync(outDir, { recursive: true });
  const results = [];

  for (const dark of [true, false]) {
    for (const card of renderBentoCardSvgs(dark)) {
      const check = validateSvg(card.svg, card.filename, { strictUserSpaceOnUse: true });
      const outPath = path.join(outDir, card.filename);
      fs.writeFileSync(outPath, card.svg, 'utf8');
      results.push({ filename: card.filename, path: outPath, bytes: check.bytes, kb: check.kb });
    }
  }

  return results;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const written = writeBentoCardSvgs();
  for (const item of written) {
    console.log(`[OK] ${item.filename.padEnd(32, ' ')} ${item.kb.toFixed(2).padStart(6, ' ')} KB`);
  }
}
