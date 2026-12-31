#!/usr/bin/env node
/**
 * 06 // CONTRIBUTION MATRIX — Chassis-Framed Live Platane/snk SVG Wrapper
 * Dimensions: 1200 x 216 (rx="14")
 * Design System: Obsidian Studio (Dark) / Swiss Studio Paper (Light)
 *
 * Wraps raw animated `Platane/snk/svg-only@v3` SVGs inside our exact unified
 * 1200 x 216 architectural chassis while preserving 100% of Platane/snk's CSS
 * @keyframes, custom properties (--cs, --c0..--c4), and live contribution grid.
 *
 * Features:
 *   - 100% idempotent: never double-frames an already-framed SVG (cleanly extracts
 *     and re-frames the nested inner `<svg data-snk-inner="true">` if re-run).
 *   - Strips external `https://github.com/Platane/snk` from `<desc>` so strict
 *     zero-external-URL `validateSvg()` passes cleanly.
 *   - Zero CSS leakage onto outer chassis (outer elements use inline attributes only).
 *   - Automatically consumes and cleans up `assets/generated/.tmp-snake-{dark,light}.svg`
 *     in GitHub Actions, or supports `--raw-dark` / `--raw-light` / `--seed` flags locally.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getTheme,
  FONT_MONO,
  escXml,
  renderChassisDefs,
  renderChassisFill,
  renderChassisFrame,
  renderHeaderBar,
  validateSvg,
} from './lib/design_tokens.mjs';

import { fetchGitHubStudioData } from './lib/github_data.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(REPO_ROOT, 'assets', 'generated');

const FRAMED_MARKER = 'data-studio-framed="snake-v4"';

function f1(n) {
  return Number(n).toFixed(1);
}

/**
 * Extract the inner Platane/snk `<svg>...</svg>` if the input was already framed,
 * ensuring complete idempotency across repeated runs.
 */
function unwrapIfAlreadyFramed(svgText) {
  const cleaned = String(svgText || '').replace(/^\uFEFF/, '').trim();
  if (!cleaned.includes(FRAMED_MARKER)) {
    return cleaned;
  }

  const innerStartMatch = cleaned.match(/<svg\b[^>]*data-snk-inner="true"[^>]*>/i);
  if (!innerStartMatch) {
    return cleaned;
  }

  const startIdx = innerStartMatch.index;
  const openTagEnd = startIdx + innerStartMatch[0].length;

  // Walk nested <svg> / </svg> tags to find the matching closing tag
  const tagRe = /<\/?svg\b[^>]*>/gi;
  tagRe.lastIndex = openTagEnd;
  let depth = 1;
  let m;
  while ((m = tagRe.exec(cleaned)) !== null) {
    if (m[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        return cleaned.slice(startIdx, m.index + m[0].length).trim();
      }
    } else if (!m[0].endsWith('/>')) {
      depth += 1;
    }
  }
  return cleaned;
}

/**
 * Tighten redundant outer empty padding on standard Platane/snk `viewBox="-16 -32 880 192"`
 * without ever clipping the snake (which travels to y=-16) or bottom progress bar (y=144..156).
 */
function normalizeSnakeViewBox(rawViewBox) {
  if (!rawViewBox) return '-10 -22 868 182';
  const parts = rawViewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return rawViewBox;
  }
  const [vx, vy, vw, vh] = parts;
  // Standard Platane/snk geometry: x=-16, y=-32, w~864..896, h=192
  // Keep comfortable top headroom (-22) so the snake head never kisses the recessed bay top border
  if (vx === -16 && vy === -32 && vh === 192 && vw >= 800) {
    return `${vx + 6} ${vy + 10} ${vw - 12} ${vh - 10}`;
  }
  return rawViewBox;
}

/**
 * Sanitize and prepare a raw Platane/snk `<svg>` for clean nested embedding inside
 * the central recessed bay (`x="208" y="49" width="784" height="154"`).
 */
function prepareNestedSnakeSvg(rawSvg) {
  const source = unwrapIfAlreadyFramed(rawSvg)
    .replace(/^<\?xml\s+[^?]*\?>\s*/i, '')
    .trim();

  const openMatch = source.match(/^<svg\b([^>]*)>/i);
  if (!openMatch || !/<\/svg>\s*$/i.test(source)) {
    throw new Error('Input is not a valid standalone <svg>...</svg> document');
  }

  const rawAttrs = openMatch[1];
  const innerBody = source
    .slice(openMatch[0].length, source.lastIndexOf('</svg>'))
    // Strip external URL in Platane/snk credit <desc> so strict zero-external-URL validation passes
    .replace(
      /<desc>([\s\S]*?)https?:\/\/github\.com\/Platane\/snk([\s\S]*?)<\/desc>/gi,
      '<desc>$1Platane/snk$2</desc>'
    )
    .replace(/https?:\/\/[^\s"'<>()]+/gi, (url) => {
      if (/^https?:\/\/www\.w3\.org\/2000\/svg$/i.test(url)) return url;
      return url.replace(/^https?:\/\//i, '');
    });

  const vbMatch = rawAttrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  const viewBox = normalizeSnakeViewBox(vbMatch ? vbMatch[1] : '-16 -32 880 192');

  return (
    `<svg x="208" y="53" width="784" height="146" viewBox="${escXml(viewBox)}" ` +
    `preserveAspectRatio="xMidYMid meet" data-snk-inner="true" xmlns="http://www.w3.org/2000/svg">` +
    `${innerBody}</svg>`
  );
}

/**
 * Build the outer 1200 x 216 Obsidian / Swiss Studio Paper architectural chassis around
 * the nested live Platane/snk SVG (or seed matrix SVG).
 *
 * CRITICAL: Zero shared CSS classes on outer elements so Platane/snk's `.c`, `.s`, `.u`
 * stylesheet rules can NEVER leak onto our studio chassis!
 */
function buildFramedChassis(nestedInnerSvg, dark = true, opts = {}) {
  const theme = getTheme(dark);
  const mode = theme.mode;
  const idPrefix = `snk-${mode}`;
  const W = 1200;
  const H = 216;
  const RX = 14;
  const rightTag = opts.rightLabel || 'PLATANE/SNK · 6H AUTO-SYNC';
  const username = opts.username || 'jayanthlanka22-art';

  // Exact Platane/snk palette swatches matching profile-studio.yml workflow args
  const matrixSwatches = theme.isDark
    ? ['#161920', '#3D2417', '#7C3414', '#C24914', '#FF6A1A']
    : ['#ECEEF2', '#FAD9C5', '#F4A476', '#EA6A2A', '#E8540D'];
  const snakeColor = theme.isDark ? '#FF6A1A' : '#E8540D';
  const snakeHeadFill = theme.isDark ? '#FFE4C4' : '#FFF2E8';
  const stageBg = theme.isDark ? '#090A0D' : '#FFFFFF';
  const stageStroke = theme.hairlineSubtle;

  // Left instrumentation flank (x = 28..190, width = 162px)
  const leftFlankSvg = `
    <g>
      <rect x="28" y="48" width="162" height="156" rx="8" fill="${theme.surface}" stroke="${theme.hairline}" stroke-width="1"/>
      <line x1="36" y1="49" x2="182" y2="49" stroke="${theme.bevelTop}" stroke-width="1"/>
      <text x="42" y="68" fill="${theme.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="1.15" font-family="${FONT_MONO}">MATRIX SPEC</text>
      <line x1="42" y1="76" x2="176" y2="76" stroke="${theme.hairlineSubtle}" stroke-width="1"/>

      <text x="42" y="96" fill="${theme.inkMuted}" font-size="7.8" font-weight="600" letter-spacing="0.85" font-family="${FONT_MONO}">TOPOLOGY</text>
      <text x="176" y="96" text-anchor="end" fill="${theme.inkPrimary}" font-size="8.8" font-weight="700" font-family="${FONT_MONO}">53W × 7D</text>

      <text x="42" y="119" fill="${theme.inkMuted}" font-size="7.8" font-weight="600" letter-spacing="0.85" font-family="${FONT_MONO}">RUNTIME</text>
      <text x="176" y="119" text-anchor="end" fill="${theme.inkSecondary}" font-size="8.6" font-weight="700" font-family="${FONT_MONO}">CSS KEYFRAME</text>

      <text x="42" y="142" fill="${theme.inkMuted}" font-size="7.8" font-weight="600" letter-spacing="0.85" font-family="${FONT_MONO}">CADENCE</text>
      <text x="176" y="142" text-anchor="end" fill="${theme.inkSecondary}" font-size="8.6" font-weight="700" font-family="${FONT_MONO}">6H ACTIONS</text>

      <line x1="42" y1="158" x2="176" y2="158" stroke="${theme.hairlineSubtle}" stroke-width="1"/>
      <rect x="42" y="169" width="134" height="22" rx="4" fill="${theme.accentSoft}" stroke="${theme.accentBorder}" stroke-width="1"/>
      <circle cx="53" cy="180" r="2.6" fill="${theme.accent}"/>
      <text x="62" y="183.1" fill="${theme.accent}" font-size="7.9" font-weight="700" letter-spacing="0.7" font-family="${FONT_MONO}">LIVE SYNC · ACTIVE</text>
    </g>`;

  // Right instrumentation flank (x = 1010..1172, width = 162px)
  const swatchRects = matrixSwatches
    .map((hex, i) => {
      const sx = 1046 + i * 16;
      return `<rect x="${sx}" y="90" width="11" height="11" rx="2.4" fill="${hex}" stroke="${theme.hairline}" stroke-width="0.6"/>`;
    })
    .join('');

  // Miniature segmented tungsten snake emblem in right flank
  const miniSnakeSvg = `
      <rect x="1024" y="139" width="10" height="10" rx="3.2" fill="${snakeHeadFill}" stroke="${snakeColor}" stroke-width="1.1"/>
      <rect x="1036.5" y="140" width="8.5" height="8.5" rx="2.6" fill="${snakeColor}" fill-opacity="0.92"/>
      <rect x="1047.5" y="140.8" width="7.2" height="7.2" rx="2.2" fill="${snakeColor}" fill-opacity="0.68"/>
      <rect x="1057" y="141.5" width="6.0" height="6.0" rx="1.8" fill="${snakeColor}" fill-opacity="0.44"/>
      <text x="1158" y="147.2" text-anchor="end" fill="${theme.inkPrimary}" font-size="8.2" font-weight="700" letter-spacing="0.55" font-family="${FONT_MONO}">TUNGSTEN</text>`;

  const rightFlankSvg = `
    <g>
      <rect x="1010" y="48" width="162" height="156" rx="8" fill="${theme.surface}" stroke="${theme.hairline}" stroke-width="1"/>
      <line x1="1018" y1="49" x2="1164" y2="49" stroke="${theme.bevelTop}" stroke-width="1"/>
      <text x="1024" y="68" fill="${theme.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="1.15" font-family="${FONT_MONO}">ACTIVITY SCALE</text>
      <line x1="1024" y1="76" x2="1158" y2="76" stroke="${theme.hairlineSubtle}" stroke-width="1"/>

      <text x="1024" y="99" fill="${theme.inkMuted}" font-size="7.5" font-weight="700" letter-spacing="0.5" font-family="${FONT_MONO}">0</text>
      ${swatchRects}
      <text x="1158" y="99" text-anchor="end" fill="${theme.inkMuted}" font-size="7.5" font-weight="700" letter-spacing="0.5" font-family="${FONT_MONO}">MAX</text>

      <text x="1024" y="128" fill="${theme.inkMuted}" font-size="7.8" font-weight="600" letter-spacing="0.85" font-family="${FONT_MONO}">ACTIVE VECTOR</text>
      ${miniSnakeSvg}

      <line x1="1024" y1="162" x2="1158" y2="162" stroke="${theme.hairlineSubtle}" stroke-width="1"/>
      <text x="1024" y="178" fill="${theme.inkMuted}" font-size="7.6" font-weight="600" letter-spacing="0.7" font-family="${FONT_MONO}">SWEEP PROGRESS</text>
      <rect x="1024" y="185" width="134" height="4" rx="2" fill="${theme.wellBg}"/>
      <rect x="1024" y="185" width="96" height="4" rx="2" fill="${matrixSwatches[2]}"/>
      <rect x="1120" y="185" width="38" height="4" rx="2" fill="${snakeColor}"/>
    </g>`;

  // Recessed central matrix stage housing the live animated nested Platane/snk SVG
  const centralStageSvg = `
    <g>
      <rect x="200" y="48" width="800" height="156" rx="8" fill="${stageBg}" stroke="${stageStroke}" stroke-width="1"/>
      <line x1="208" y1="49" x2="992" y2="49" stroke="${theme.bevelTop}" stroke-width="0.9"/>
      ${nestedInnerSvg}
    </g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" ${FRAMED_MARKER} aria-label="06 Contribution Matrix — Live Animated Contribution Snake for ${escXml(username)}">
  <defs>
    ${renderChassisDefs(idPrefix, W, H, RX, theme, { spotCx: 600, spotCy: 108, spotR: 640 })}
  </defs>

  <g clip-path="url(#${idPrefix}-clip)">
    ${renderChassisFill(idPrefix, W, H)}
    ${renderHeaderBar(W, '06', 'CONTRIBUTION MATRIX', rightTag, theme)}
    ${leftFlankSvg}
    ${centralStageSvg}
    ${rightFlankSvg}
  </g>

  ${renderChassisFrame(idPrefix, W, H, RX, theme)}
</svg>
`;

  validateSvg(svg, `snake-${mode}.svg`);
  return svg;
}

/**
 * Wrap a raw `Platane/snk` SVG string inside our exact 1200 x 216 architectural chassis.
 * Idempotent: safely re-frames an already-framed SVG without double-wrapping.
 *
 * @param {string} rawSvg
 * @param {boolean} [dark=true]
 * @param {object} [opts]
 * @returns {string} Validated 1200 x 216 framed SVG
 */
export function frameSnakeSvg(rawSvg, dark = true, opts = {}) {
  const nestedInner = prepareNestedSnakeSvg(rawSvg);
  return buildFramedChassis(nestedInner, dark, opts);
}

/**
 * Generate an accurately-framed seed contribution snake SVG when raw `Platane/snk`
 * outputs are not yet available locally (overwritten by real `Platane/snk` in CI).
 *
 * @param {object} data - Output of `fetchGitHubStudioData()`
 * @param {boolean} [dark=true]
 * @returns {string} Validated 1200 x 216 framed seed SVG
 */
export function renderSeedSnakeSvg(data, dark = true) {
  const theme = getTheme(dark);
  const palette = theme.isDark
    ? ['#161920', '#3D2417', '#7C3414', '#C24914', '#FF6A1A']
    : ['#ECEEF2', '#FAD9C5', '#F4A476', '#EA6A2A', '#E8540D'];
  const snakeColor = theme.isDark ? '#FF6A1A' : '#E8540D';
  const snakeHead = theme.isDark ? '#FFE4C4' : '#FFF2E8';
  const weeks = data?.weeks || [];
  const numWeeks = Math.max(weeks.length, 53);
  const peak = Math.max(Number(data?.peakDay?.count || 1), 1);

  const cells = [];
  for (let c = 0; c < weeks.length; c++) {
    for (const d of weeks[c].contributionDays || []) {
      const count = Number(d.contributionCount || 0);
      let tier = 0;
      if (count > 0) {
        if (count >= Math.max(10, Math.ceil(peak * 0.68))) tier = 4;
        else if (count >= Math.max(5, Math.ceil(peak * 0.36))) tier = 3;
        else if (count >= 2) tier = 2;
        else tier = 1;
      }
      cells.push(
        `<rect x="${2 + c * 16}" y="${2 + Number(d.weekday) * 16}" width="12" height="12" rx="2" fill="${palette[tier]}"/>`
      );
    }
  }

  const pathPts = [];
  for (let r = 0; r < 7; r++) {
    const y = 8 + r * 16;
    const xL = 8;
    const xR = 8 + (numWeeks - 1) * 16;
    if (r % 2 === 0) {
      pathPts.push(`${r === 0 ? 'M' : 'L'} ${xL} ${y} L ${xR} ${y}`);
    } else {
      pathPts.push(`L ${xR} ${y} L ${xL} ${y}`);
    }
  }
  const snakePathD = pathPts.join(' ');

  const segs = [0, 1, 2, 3]
    .map((i) => {
      const sz = i === 0 ? 14 : 12.2 - i * 1.4;
      const off = (-sz / 2).toFixed(1);
      const fill = i === 0 ? snakeHead : snakeColor;
      const stroke = i === 0 ? ` stroke="${snakeColor}" stroke-width="1.2"` : '';
      const op = (1 - i * 0.16).toFixed(2);
      return `<rect x="${off}" y="${off}" width="${f1(sz)}" height="${f1(sz)}" rx="3.6" fill="${fill}"${stroke} opacity="${op}"><animateMotion dur="18s" begin="-${(i * 0.14).toFixed(2)}s" repeatCount="indefinite" path="${snakePathD}"/></rect>`;
    })
    .join('');

  const seedRaw = `<svg viewBox="-16 -32 880 192" width="880" height="192" xmlns="http://www.w3.org/2000/svg"><desc>Seed matrix preview</desc><g>${cells.join('')}</g><rect x="0" y="144" width="712" height="12" fill="${palette[1]}"/><rect x="712" y="144" width="136" height="12" fill="${palette[4]}"/><g>${segs}</g></svg>`;
  return frameSnakeSvg(seedRaw, dark, { username: data?.username || 'jayanthlanka22-art' });
}

// ============================================================================
// CLI Argument Parser & Entrypoint
// ============================================================================

function parseCliArgs(argv) {
  const args = {
    rawDark: null,
    rawLight: null,
    outDir: OUT_DIR,
    seed: false,
    keepTemp: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--raw-dark' && argv[i + 1]) args.rawDark = path.resolve(argv[++i]);
    else if (a === '--raw-light' && argv[i + 1]) args.rawLight = path.resolve(argv[++i]);
    else if (a === '--out-dir' && argv[i + 1]) args.outDir = path.resolve(argv[++i]);
    else if (a === '--seed') args.seed = true;
    else if (a === '--keep-temp') args.keepTemp = true;
  }
  return args;
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  const args = parseCliArgs(process.argv.slice(2));
  fs.mkdirSync(args.outDir, { recursive: true });

  let seedData = null;

  for (const dark of [true, false]) {
    const mode = dark ? 'dark' : 'light';
    const explicitRaw = dark ? args.rawDark : args.rawLight;
    const tmpRaw = path.join(args.outDir, `.tmp-snake-${mode}.svg`);
    const outPath = path.join(args.outDir, `snake-${mode}.svg`);

    let framedSvg = '';
    let sourceLabel = '';

    if (args.seed) {
      if (!seedData) seedData = await fetchGitHubStudioData();
      framedSvg = renderSeedSnakeSvg(seedData, dark);
      sourceLabel = 'live-seed';
    } else if (explicitRaw && fs.existsSync(explicitRaw)) {
      framedSvg = frameSnakeSvg(fs.readFileSync(explicitRaw, 'utf8'), dark);
      sourceLabel = path.basename(explicitRaw);
    } else if (fs.existsSync(tmpRaw)) {
      framedSvg = frameSnakeSvg(fs.readFileSync(tmpRaw, 'utf8'), dark);
      sourceLabel = path.basename(tmpRaw);
      if (!args.keepTemp) {
        fs.unlinkSync(tmpRaw);
      }
    } else if (fs.existsSync(outPath)) {
      framedSvg = frameSnakeSvg(fs.readFileSync(outPath, 'utf8'), dark);
      sourceLabel = `${path.basename(outPath)} (idempotent re-frame)`;
    } else {
      if (!seedData) seedData = await fetchGitHubStudioData();
      framedSvg = renderSeedSnakeSvg(seedData, dark);
      sourceLabel = 'live-seed (fallback)';
    }

    fs.writeFileSync(outPath, framedSvg, 'utf8');
    const kb = (Buffer.byteLength(framedSvg, 'utf8') / 1024).toFixed(1);
    console.log(`[OK] ${path.relative(REPO_ROOT, outPath)} (${kb} KB) <- ${sourceLabel}`);
  }
}
