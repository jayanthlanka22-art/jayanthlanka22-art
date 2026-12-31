/**
 * Authentic Blender Pro Shader-Node Pipeline (1200 x 284)
 * Section 05 // STUDIO PIPELINE
 * Outputs: assets/pipeline-dark.svg, assets/pipeline-light.svg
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
  renderHeaderBar,
  validateSvg,
} from '../lib/design_tokens.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../../assets');

const W = 1200;
const H = 284;
const RX = 14;

// Symmetrical 3-node layout: 47 + 326 + 64 + 326 + 64 + 326 + 47 = 1200
const NODE_W = 326;
const NODE_Y = 58;
const NODE_H = 200;
const NODE_HEADER_H = 34;

const NODE_X = [47, 437, 827];
const SOCK_Y = [118, 155, 192];

/**
 * Render the 1200 x 284 Blender Shader-Node Studio Pipeline SVG.
 *
 * @param {boolean} [dark=true]
 * @returns {string}
 */
export function renderPipelineSvg(dark = true) {
  const t = getTheme(dark);
  const idPrefix = 'pipeline';

  const nodeHeaderBg = t.isDark ? '#181B23' : '#F1F3F7';
  const dotMatrixFill = t.isDark ? '#242936' : '#D5DCE6';
  const silverSocket = t.isDark ? '#9BA4B5' : '#64748B';
  const node2Cap = t.isDark ? '#CBD5E1' : '#334155';
  const node3Cap = t.isDark ? '#787E8C' : '#6B7280';

  const nodes = [
    {
      x: NODE_X[0],
      code: 'NODE 01',
      title: '3D & PBR ART',
      cap: t.accent,
      accentCode: true,
      rows: [
        ['Blender 5.x', 'Hard-Surface & UVs', true],
        ['Cycles Baking', 'ORM · Normal · Emissive', false],
        ['Look-Dev', 'Shader Nodes & Lighting', false],
        ['Motion & Edit', 'Turntables & Shorts', false],
      ],
      inSockets: [],
      outSockets: [
        { y: SOCK_Y[0], c: t.accent, primary: true },
        { y: SOCK_Y[1], c: silverSocket, primary: false },
        { y: SOCK_Y[2], c: silverSocket, primary: false },
      ],
    },
    {
      x: NODE_X[1],
      code: 'NODE 02',
      title: 'REAL-TIME ENGINE',
      cap: node2Cap,
      accentCode: false,
      rows: [
        ['Google Filament', 'Vulkan · GLES 3 · ACES', true],
        ['glTF 2.0 / gltfio', 'Instanced PBR Rigs', false],
        ['Three.js & R3F', 'WebGL Shaders & Scenes', false],
        ['Android 120 Hz', 'Kotlin · Zero-GC Pools', false],
      ],
      inSockets: [
        { y: SOCK_Y[0], c: t.accent, primary: true },
        { y: SOCK_Y[1], c: silverSocket, primary: false },
        { y: SOCK_Y[2], c: silverSocket, primary: false },
      ],
      outSockets: [
        { y: SOCK_Y[0], c: t.accent, primary: true },
        { y: SOCK_Y[1], c: silverSocket, primary: false },
        { y: SOCK_Y[2], c: silverSocket, primary: false },
      ],
    },
    {
      x: NODE_X[2],
      code: 'NODE 03',
      title: 'FULL-STACK SYSTEMS',
      cap: node3Cap,
      accentCode: false,
      rows: [
        ['TypeScript & React', 'Vite · Tailwind · Motion', true],
        ['Node.js & Express', 'REST · Socket.IO · Zod', false],
        ['Java & Python', 'OOP Systems & Algos', false],
        ['MongoDB & Prisma', 'SQL · JWT Auth Flows', false],
      ],
      inSockets: [
        { y: SOCK_Y[0], c: t.accent, primary: true },
        { y: SOCK_Y[1], c: silverSocket, primary: false },
        { y: SOCK_Y[2], c: silverSocket, primary: false },
      ],
      outSockets: [],
    },
  ];

  // Channel 1: x=373..437 (64px) | Channel 2: x=763..827 (64px)
  const c1L = NODE_X[0] + NODE_W; // 373
  const c1R = NODE_X[1]; // 437
  const c1M = (c1L + c1R) / 2; // 405
  const c2L = NODE_X[1] + NODE_W; // 763
  const c2R = NODE_X[2]; // 827
  const c2M = (c2L + c2R) / 2; // 795

  // 6 organic S-curve cubic Bezier noodles (all gradients strictly userSpaceOnUse)
  const noodles = [
    {
      id: 'pl-n1',
      d: `M ${c1L} ${SOCK_Y[0]} C ${c1M} ${SOCK_Y[0]}, ${c1M} ${SOCK_Y[1]}, ${c1R} ${SOCK_Y[1]}`,
      grad: 'pl-noodle-hot-1',
      orb: t.accent,
      core: t.accentPeak,
      primary: true,
      dur: '2.4s',
      begin: '0s',
    },
    {
      id: 'pl-n2',
      d: `M ${c1L} ${SOCK_Y[1]} C ${c1M} ${SOCK_Y[1]}, ${c1M} ${SOCK_Y[0]}, ${c1R} ${SOCK_Y[0]}`,
      grad: 'pl-noodle-mono-1',
      orb: t.titaniumLight,
      core: t.titaniumLight,
      primary: false,
      dur: '2.9s',
      begin: '-0.8s',
    },
    {
      id: 'pl-n3',
      d: `M ${c1L} ${SOCK_Y[2]} C ${c1L + 22} ${SOCK_Y[2] - 10}, ${c1R - 22} ${SOCK_Y[2] + 10}, ${c1R} ${SOCK_Y[2]}`,
      grad: 'pl-noodle-mono-1',
      orb: t.titaniumMid,
      core: t.titaniumLight,
      primary: false,
      dur: '2.6s',
      begin: '-1.4s',
    },
    {
      id: 'pl-n4',
      d: `M ${c2L} ${SOCK_Y[0]} C ${c2M} ${SOCK_Y[0]}, ${c2M} ${SOCK_Y[1]}, ${c2R} ${SOCK_Y[1]}`,
      grad: 'pl-noodle-hot-2',
      orb: t.accent,
      core: t.accentPeak,
      primary: true,
      dur: '2.4s',
      begin: '-0.45s',
    },
    {
      id: 'pl-n5',
      d: `M ${c2L} ${SOCK_Y[1]} C ${c2M} ${SOCK_Y[1]}, ${c2M} ${SOCK_Y[0]}, ${c2R} ${SOCK_Y[0]}`,
      grad: 'pl-noodle-mono-2',
      orb: t.titaniumLight,
      core: t.titaniumLight,
      primary: false,
      dur: '2.9s',
      begin: '-1.35s',
    },
    {
      id: 'pl-n6',
      d: `M ${c2L} ${SOCK_Y[2]} C ${c2L + 22} ${SOCK_Y[2] - 10}, ${c2R - 22} ${SOCK_Y[2] + 10}, ${c2R} ${SOCK_Y[2]}`,
      grad: 'pl-noodle-mono-2',
      orb: t.titaniumMid,
      core: t.titaniumLight,
      primary: false,
      dur: '2.6s',
      begin: '-0.2s',
    },
  ];

  // Crisp port micro-labels cleanly placed in open channel space beside edge sockets (zero overlap!)
  const portLabels = [
    { x: c1L + 8, y: SOCK_Y[0] - 11, w: 30, align: 'start', text: 'MESH', accent: true },
    { x: c1R - 8, y: SOCK_Y[1] + 16, w: 24, align: 'end', text: 'PBR', accent: false },
    { x: c2L + 8, y: SOCK_Y[0] - 11, w: 30, align: 'start', text: 'GLTF', accent: true },
    { x: c2R - 8, y: SOCK_Y[1] + 16, w: 24, align: 'end', text: 'API', accent: false },
  ];

  const defsNoodlePaths = noodles.map((n) => `    <path id="${n.id}" d="${n.d}"/>`).join('\n');

  const noodlesXml = noodles
    .map(
      (n) => `    <path d="${n.d}" fill="none" stroke="url(#${n.grad})" stroke-width="${n.primary ? '4.8' : '3.4'}" stroke-opacity="${n.primary ? (t.isDark ? '0.22' : '0.14') : t.isDark ? '0.12' : '0.10'}" stroke-linecap="round"/>
    <path d="${n.d}" fill="none" stroke="url(#${n.grad})" stroke-width="${n.primary ? '2.1' : '1.45'}" stroke-linecap="round"/>
    <path d="${n.d}" fill="none" stroke="${n.primary ? (t.isDark ? '#FFFFFF' : t.accentPeak) : t.titaniumLight}" stroke-width="0.9" stroke-opacity="${n.primary ? (t.isDark ? '0.46' : '0.68') : '0.30'}" stroke-dasharray="3 9" class="pl-noodle-flow"/>`
    )
    .join('\n');

  const orbsXml = noodles
    .map(
      (n) => `    <g>
      <circle r="${n.primary ? '4.8' : '3.5'}" fill="${n.orb}" fill-opacity="0.34">
        <animateMotion dur="${n.dur}" begin="${n.begin}" repeatCount="indefinite"><mpath href="#${n.id}"/></animateMotion>
      </circle>
      <circle r="${n.primary ? '2.2' : '1.6'}" fill="${n.primary ? t.accent : n.core}">
        <animateMotion dur="${n.dur}" begin="${n.begin}" repeatCount="indefinite"><mpath href="#${n.id}"/></animateMotion>
      </circle>
    </g>`
    )
    .join('\n');

  const portLabelsXml = portLabels
    .map((p) => {
      const rxBg = p.align === 'start' ? p.x - 3 : p.x - p.w + 3;
      const col = p.accent ? t.accent : t.inkMuted;
      return `    <g>
      <rect x="${rxBg}" y="${p.y - 8.2}" width="${p.w}" height="11" rx="2.5" fill="${t.chassisBg}" fill-opacity="0.90"/>
      <text x="${p.x}" y="${p.y}" text-anchor="${p.align}" fill="${col}" font-size="7.6" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(p.text)}</text>
    </g>`;
    })
    .join('\n');

  // Render node bodies & rows first (under sockets), then sockets on top of noodle endpoints
  const nodeBodiesXml = nodes
    .map((nd) => {
      const rowsHtml = nd.rows
        .map(([left, right, isPrimaryRow], rIdx) => {
          const ry = NODE_Y + NODE_HEADER_H + 11 + rIdx * 37; // 103, 140, 177, 214
          const pipCol = isPrimaryRow ? t.accent : t.inkMuted;
          return `      <rect x="${nd.x + 12}" y="${ry}" width="${NODE_W - 24}" height="30" rx="5" fill="${t.subRow}" stroke="${t.hairlineSubtle}" stroke-width="1"/>
      <rect x="${nd.x + 22}" y="${ry + 13}" width="4" height="4" rx="1" fill="${pipCol}"/>
      <text x="${nd.x + 32}" y="${ry + 18.8}" fill="${t.inkPrimary}" font-size="10.8" font-weight="700" font-family="${FONT_DISPLAY}">${escXml(left)}</text>
      <text x="${nd.x + NODE_W - 20}" y="${ry + 18.8}" text-anchor="end" fill="${t.isDark ? '#98A0AE' : '#4B5563'}" font-size="9.2" font-weight="600" font-family="${FONT_MONO}">${escXml(right)}</text>`;
        })
        .join('\n');

      const headerBottomY = NODE_Y + NODE_HEADER_H;
      return `    <g>
      <!-- Soft studio elevation shadow behind panel -->
      <rect x="${nd.x}" y="${NODE_Y}" width="${NODE_W}" height="${NODE_H}" rx="10" fill="${t.surface}" filter="url(#pl-node-shadow)"/>
      <!-- Crisp node panel body -->
      <rect x="${nd.x}" y="${NODE_Y}" width="${NODE_W}" height="${NODE_H}" rx="10" fill="${t.surface}" stroke="${t.hairline}" stroke-width="1"/>
      <!-- Authentic Blender dark-studio node header -->
      <path d="M ${nd.x + 0.5} ${NODE_Y + 10} A 9.5 9.5 0 0 1 ${nd.x + 10} ${NODE_Y + 0.5} L ${nd.x + NODE_W - 10} ${NODE_Y + 0.5} A 9.5 9.5 0 0 1 ${nd.x + NODE_W - 0.5} ${NODE_Y + 10} L ${nd.x + NODE_W - 0.5} ${headerBottomY} L ${nd.x + 0.5} ${headerBottomY} Z" fill="${nodeHeaderBg}"/>
      <!-- 2px crisp top accent cap -->
      <rect x="${nd.x + 10}" y="${NODE_Y + 0.5}" width="${NODE_W - 20}" height="2" rx="1" fill="${nd.cap}"/>
      <line x1="${nd.x}" y1="${headerBottomY}" x2="${nd.x + NODE_W}" y2="${headerBottomY}" stroke="${t.hairline}" stroke-width="1"/>
      <!-- Authentic Blender collapse chevron -->
      <path d="M ${nd.x + 14} ${NODE_Y + 14.8} L ${nd.x + 21.5} ${NODE_Y + 14.8} L ${nd.x + 17.75} ${NODE_Y + 20.2} Z" fill="${t.inkSecondary}"/>
      <text x="${nd.x + 28}" y="${NODE_Y + 20.8}" fill="${t.inkPrimary}" font-size="11" font-weight="800" letter-spacing="0.6" font-family="${FONT_MONO}">${escXml(nd.title)}</text>
      <text x="${nd.x + NODE_W - 14}" y="${NODE_Y + 20.8}" text-anchor="end" fill="${nd.accentCode ? t.accent : t.inkMuted}" font-size="9.2" font-weight="700" letter-spacing="1.0" font-family="${FONT_MONO}">${escXml(nd.code)}</text>
${rowsHtml}
    </g>`;
    })
    .join('\n');

  const socketsXml = nodes
    .flatMap((nd, idx) => {
      const renderSocket = (sx, sy, col, primary, delay) =>
        `    <circle cx="${sx}" cy="${sy}" r="${primary ? '8' : '6.6'}" fill="${col}" fill-opacity="${primary ? '0.24' : '0.15'}" class="pl-sock-pulse" style="animation-delay:${delay}"/>
    <circle cx="${sx}" cy="${sy}" r="4.6" fill="${col}" stroke="${t.surface}" stroke-width="1.9"/>`;
      return [
        ...nd.inSockets.map((s, si) =>
          renderSocket(nd.x, s.y, s.c, s.primary, `${(idx * 0.4 + si * 0.3).toFixed(2)}s`)
        ),
        ...nd.outSockets.map((s, si) =>
          renderSocket(nd.x + NODE_W, s.y, s.c, s.primary, `${(idx * 0.4 + si * 0.3 + 0.2).toFixed(2)}s`)
        ),
      ];
    })
    .join('\n');

  const shadowOpacity = t.isDark ? '0.46' : '0.09';
  const shadowColor = t.isDark ? '#000000' : '#0F172A';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="05 Studio Pipeline — Authentic Blender Shader-Node Graph">
  <defs>
${renderChassisDefs(idPrefix, W, H, RX, t, { spotCx: 600, spotCy: 155, spotR: 620 })
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}
    <pattern id="pl-dot-matrix" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="1" fill="${dotMatrixFill}"/>
    </pattern>
    <filter id="pl-node-shadow" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="${shadowColor}" flood-opacity="${shadowOpacity}"/>
    </filter>
    <linearGradient id="pl-noodle-hot-1" gradientUnits="userSpaceOnUse" x1="${c1L}" y1="0" x2="${c1R}" y2="0">
      <stop offset="0%" stop-color="${t.accent}"/>
      <stop offset="100%" stop-color="${t.specularRim}"/>
    </linearGradient>
    <linearGradient id="pl-noodle-mono-1" gradientUnits="userSpaceOnUse" x1="${c1L}" y1="0" x2="${c1R}" y2="0">
      <stop offset="0%" stop-color="${t.isDark ? '#8F98A8' : '#64748B'}"/>
      <stop offset="100%" stop-color="${t.isDark ? '#4B5563' : '#94A3B8'}"/>
    </linearGradient>
    <linearGradient id="pl-noodle-hot-2" gradientUnits="userSpaceOnUse" x1="${c2L}" y1="0" x2="${c2R}" y2="0">
      <stop offset="0%" stop-color="${t.accent}"/>
      <stop offset="100%" stop-color="${t.specularRim}"/>
    </linearGradient>
    <linearGradient id="pl-noodle-mono-2" gradientUnits="userSpaceOnUse" x1="${c2L}" y1="0" x2="${c2R}" y2="0">
      <stop offset="0%" stop-color="${t.isDark ? '#8F98A8' : '#64748B'}"/>
      <stop offset="100%" stop-color="${t.isDark ? '#4B5563' : '#94A3B8'}"/>
    </linearGradient>
${defsNoodlePaths}
  </defs>

  <style>
    @keyframes plFlowDash{from{stroke-dashoffset:0}to{stroke-dashoffset:-24}}
    @keyframes plSockPulse{0%,100%{opacity:.22}50%{opacity:.72}}
    .pl-noodle-flow{animation:plFlowDash 2.0s linear infinite}
    .pl-sock-pulse{animation:plSockPulse 2.6s ease-in-out infinite}
  </style>

  <g clip-path="url(#${idPrefix}-clip)">
${renderChassisFill(idPrefix, W, H)
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}
    <rect x="0" y="40" width="${W}" height="${H - 40}" fill="url(#pl-dot-matrix)"/>

    <!-- Unified 40px Studio Console Header -->
${renderHeaderBar(W, '05', 'STUDIO PIPELINE', 'BLENDER NODE GRAPH · LIVE', t, {
  liveDot: true,
  pillWidth: 188,
})
  .split('\n')
  .map((l) => '    ' + l)
  .join('\n')}

    <!-- 3 Authentic Blender Studio Node Panels -->
${nodeBodiesXml}

    <!-- 6 Organic S-Curve Cubic Bezier Noodles -->
${noodlesXml}

    <!-- Staggered Traveling Tungsten and Titanium Signal Orbs -->
${orbsXml}

    <!-- Circular Edge Sockets (rendered cleanly atop noodle terminals) -->
${socketsXml}

    <!-- Port Micro-Labels (MESH, PBR, GLTF, API) -->
${portLabelsXml}
  </g>

${renderChassisFrame(idPrefix, W, H, RX, t, { fiducialInset: 9, fiducialLen: 7 })
  .split('\n')
  .map((l) => '  ' + l)
  .join('\n')}
</svg>
`;
}

/**
 * Generate, validate, and write `pipeline-dark.svg` and `pipeline-light.svg`.
 *
 * @param {string} [outDir=ASSETS_DIR]
 * @returns {Array<{ filename: string, path: string, bytes: number, kb: number }>}
 */
export function writePipelineSvgs(outDir = ASSETS_DIR) {
  fs.mkdirSync(outDir, { recursive: true });
  const results = [];

  for (const dark of [true, false]) {
    const filename = `pipeline-${dark ? 'dark' : 'light'}.svg`;
    const svg = renderPipelineSvg(dark);
    const check = validateSvg(svg, filename, { strictUserSpaceOnUse: true });
    const outPath = path.join(outDir, filename);
    fs.writeFileSync(outPath, svg, 'utf8');
    results.push({ filename, path: outPath, bytes: check.bytes, kb: check.kb });
  }

  return results;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const written = writePipelineSvgs();
  for (const item of written) {
    console.log(`[OK] ${item.filename.padEnd(28, ' ')} ${item.kb.toFixed(2).padStart(6, ' ')} KB`);
  }
}
