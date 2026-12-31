/**
 * 01 // FLAGSHIP ENGINE — IronFlight64 Aerospace Blueprint (1200 x 308)
 * Private repo teaser (NEVER links to any private repo!).
 *
 * Outputs:
 *   assets/ironflight-dark.svg
 *   assets/ironflight-light.svg
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getTheme,
  FONT_DISPLAY,
  FONT_MONO,
  escXml,
  renderChassisDefs,
  renderChassisFill,
  renderChassisFrame,
  renderHeaderBar,
  validateSvg,
} from '../lib/design_tokens.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const ASSETS_DIR = path.join(REPO_ROOT, 'assets');

export const IF_W = 1200;
export const IF_H = 308;

function fmt(n) {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
}

const TELEMETRY_CELLS = Object.freeze([
  Object.freeze({ code: 'A1', value: '61',       label: 'STUDIO .GLB ASSETS',   accentDot: true }),
  Object.freeze({ code: 'A2', value: '120 Hz',   label: 'VULKAN + ACES BLOOM',  accentDot: true }),
  Object.freeze({ code: 'A3', value: '6 SUITS',  label: 'ARTICULATED GLTF RIGS', accentDot: false }),
  Object.freeze({ code: 'A4', value: '5 BIOMES', label: 'MULTI-PHASE BOSSES',   accentDot: false }),
]);

/**
 * Render the 01 // FLAGSHIP ENGINE IronFlight64 Aerospace Blueprint SVG (1200 x 308).
 */
export function renderIronFlightSvg(dark = true) {
  const t = getTheme(dark);
  const pid = `if64-${t.mode}`;

  // Right Aerospace Targeting Radar Panel geometry (x=804..1168, y=56..290)
  const rx0 = 804;
  const rx1 = 1168;
  const ry0 = 56;
  const ry1 = 290;
  const cx = 986;
  const cy = 173;

  // 36 calibrated degree azimuth ticks around r=92 range ring
  // Major ticks every 30 deg (r=86..94.5), minor ticks every 10 deg (r=89..93)
  const ticksXml = [];
  for (let i = 0; i < 36; i++) {
    const rad = (i * 10 * Math.PI) / 180;
    const isMajor = i % 3 === 0;
    const isCardinal = i % 9 === 0;
    const rIn = isMajor ? 86 : 89;
    const rOut = isMajor ? 94.5 : 93;
    const x1 = cx + Math.cos(rad) * rIn;
    const y1 = cy + Math.sin(rad) * rIn;
    const x2 = cx + Math.cos(rad) * rOut;
    const y2 = cy + Math.sin(rad) * rOut;
    const stroke = isMajor
      ? (isCardinal ? t.accent : t.titaniumLight)
      : t.titaniumMid;
    const op = isCardinal ? '0.92' : (isMajor ? '0.72' : '0.42');
    const sw = isCardinal ? '1.5' : (isMajor ? '1.25' : '0.9');
    ticksXml.push(
      `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="butt"/>`
    );
  }

  // 10 machined segmented titanium turbine/aperture blades inside r=44 core ring (r=26..37)
  const bladesXml = [];
  for (let i = 0; i < 10; i++) {
    const a0 = ((i * 36 + 6) * Math.PI) / 180;
    const a1 = ((i * 36 + 30) * Math.PI) / 180;
    const rIn = 26;
    const rOut = 37;
    const p1 = `${fmt(cx + Math.cos(a0) * rIn)},${fmt(cy + Math.sin(a0) * rIn)}`;
    const p2 = `${fmt(cx + Math.cos(a0) * rOut)},${fmt(cy + Math.sin(a0) * rOut)}`;
    const p3 = `${fmt(cx + Math.cos(a1) * rOut)},${fmt(cy + Math.sin(a1) * rOut)}`;
    const p4 = `${fmt(cx + Math.cos(a1) * rIn)},${fmt(cy + Math.sin(a1) * rIn)}`;
    const bladeFill = t.isDark ? t.titaniumMid : t.titaniumLight;
    const bladeEdge = t.isDark ? t.specularRim : t.inkPrimary;
    bladesXml.push(
      `<polygon points="${p1} ${p2} ${p3} ${p4}" fill="${bladeFill}" fill-opacity="${t.isDark ? '0.74' : '0.68'}" stroke="${bladeEdge}" stroke-width="0.6" stroke-opacity="0.34"/>`
    );
  }

  // 56-degree rotating molten tungsten radar sweep sector (r=91.5, strictly inside r=92 ring)
  // Leading beam at 0 deg (3 o'clock), fading tail trailing CCW to -56 deg as group rotates CW
  const sweepR = 91.5;
  const sweepDeg = 56;
  const sweepRad = (sweepDeg * Math.PI) / 180;
  const sxEnd = cx + Math.cos(-sweepRad) * sweepR;
  const syEnd = cy + Math.sin(-sweepRad) * sweepR;
  const radarWedgePath =
    `M ${cx} ${cy} L ${fmt(cx + sweepR)} ${cy} A ${sweepR} ${sweepR} 0 0 0 ${fmt(sxEnd)} ${fmt(syEnd)} Z`;

  // Secondary tighter hot leading wedge (16 deg) for authentic phosphor-persistence falloff
  const hotRad = (16 * Math.PI) / 180;
  const hxEnd = cx + Math.cos(-hotRad) * sweepR;
  const hyEnd = cy + Math.sin(-hotRad) * sweepR;
  const hotWedgePath =
    `M ${cx} ${cy} L ${fmt(cx + sweepR)} ${cy} A ${sweepR} ${sweepR} 0 0 0 ${fmt(hxEnd)} ${fmt(hyEnd)} Z`;

  // 3 Synchronized Target Lock-On Reticles (T-01, T-02, T-03)
  // Geometry verified:
  //   - Reticles sit at r=77 inside open ring band [68, 86], half-size b=5 -> radial span [72, 82]
  //   - Backing pills (40 x 17, rx=3) sit at symmetric 22px interior margin inside 804..1168 bezel
  //     and >32px radial clearance outside r=94.5 outermost ticks (ZERO ring/tick/bezel crossing!)
  //   - Delays synchronized to CW 4.8s sweep beam arrival angle!
  const targets = [
    {
      label: 'T-01',
      deg: -35,
      r: 77,
      primary: true,
      delay: '-0.66s',
      px: 1106,
      py: 116,
      side: 'right',
    },
    {
      label: 'T-02',
      deg: -148,
      r: 77,
      primary: false,
      delay: '-2.16s',
      px: 826,
      py: 116,
      side: 'left',
    },
    {
      label: 'T-03',
      deg: 142,
      r: 77,
      primary: true,
      delay: '-3.10s',
      px: 826,
      py: 222,
      side: 'left',
    },
  ];

  const pillW = 40;
  const pillH = 17;

  const targetsXml = targets.map((tg) => {
    const rad = (tg.deg * Math.PI) / 180;
    const tx = cx + Math.cos(rad) * tg.r;
    const ty = cy + Math.sin(rad) * tg.r;
    const col = tg.primary ? t.accent : t.titaniumLight;
    const pillStroke = tg.primary ? t.accentBorder : t.hairline;
    const b = 5.2;
    const leg = 2.6;

    const brackets =
      `M${fmt(tx - b)} ${fmt(ty - b + leg)}V${fmt(ty - b)}H${fmt(tx - b + leg)}` +
      `M${fmt(tx + b - leg)} ${fmt(ty - b)}H${fmt(tx + b)}V${fmt(ty - b + leg)}` +
      `M${fmt(tx - b)} ${fmt(ty + b - leg)}V${fmt(ty + b)}H${fmt(tx - b + leg)}` +
      `M${fmt(tx + b - leg)} ${fmt(ty + b)}H${fmt(tx + b)}V${fmt(ty + b - leg)}`;

    // Clean short dashed leader line from reticle outer edge directly to pill edge
    const lx1 = tg.side === 'right' ? tx + b + 2 : tx - b - 2;
    const ly1 = ty;
    const lx2 = tg.side === 'right' ? tg.px : tg.px + pillW;
    const ly2 = tg.py + pillH / 2;

    return `
      <g class="target-blip" style="animation-delay:${tg.delay}">
        <line x1="${fmt(lx1)}" y1="${fmt(ly1)}" x2="${fmt(lx2)}" y2="${fmt(ly2)}" stroke="${col}" stroke-width="0.95" stroke-opacity="0.68" stroke-dasharray="2.5 2.5"/>
        <circle cx="${fmt(lx2)}" cy="${fmt(ly2)}" r="1.35" fill="${col}"/>
        <path d="${brackets}" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="square"/>
        <circle cx="${fmt(tx)}" cy="${fmt(ty)}" r="2.1" fill="${col}"/>
        <rect x="${tg.px}" y="${tg.py}" width="${pillW}" height="${pillH}" rx="3" fill="${t.chassisBg}" fill-opacity="0.95" stroke="${pillStroke}" stroke-width="1"/>
        <text x="${tg.px + pillW / 2}" y="${tg.py + 11.4}" text-anchor="middle" fill="${col}" font-size="8.4" font-weight="700" letter-spacing="0.7" font-family="${FONT_MONO}">${tg.label}</text>
      </g>`;
  }).join('');

  // Continuous Flush 4-Column Machined Telemetry Bar (x=36, y=156, width=736, height=72, rx=10)
  // 4 exact 184px compartments separated by 1px vertical hairline dividers
  const cellW = 184;
  const barH = 72;
  const cellsXml = TELEMETRY_CELLS.map((cell, idx) => {
    const x0 = idx * cellW;
    const divider = idx > 0
      ? `<line x1="${x0}" y1="0" x2="${x0}" y2="${barH}" stroke="${t.hairline}" stroke-width="1"/>`
      : '';
    const accentPip = cell.accentDot
      ? `<rect x="${x0 + 148}" y="11.2" width="3" height="3" rx="0.6" fill="${t.accent}"/>`
      : '';
    return [
      divider,
      accentPip,
      `<text x="${x0 + 170}" y="15.5" text-anchor="end" fill="${t.inkFaint}" font-size="8" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(cell.code)}</text>`,
      `<text x="${x0 + 16}" y="39" fill="${t.inkPrimary}" font-size="22" font-weight="800" letter-spacing="-0.4" font-family="${FONT_DISPLAY}">${escXml(cell.value)}</text>`,
      `<text x="${x0 + 16}" y="58" fill="${t.inkMuted}" font-size="8.6" font-weight="700" letter-spacing="0.75" font-family="${FONT_MONO}">${escXml(cell.label)}</text>`,
    ].filter(Boolean).join('\n        ');
  }).join('\n        ');

  // Delicate aerospace corner brackets around the 804..1168, 56..290 radar panel
  const bLen = 12;
  const radarBrackets =
    `M${rx0} ${ry0 + bLen}V${ry0}H${rx0 + bLen}` +
    `M${rx1 - bLen} ${ry0}H${rx1}V${ry0 + bLen}` +
    `M${rx0} ${ry1 - bLen}V${ry1}H${rx0 + bLen}` +
    `M${rx1 - bLen} ${ry1}H${rx1}V${ry1 - bLen}`;

  // Central hexagonal optical core vertices (r=12.5)
  const hexPts = [];
  for (let i = 0; i < 6; i++) {
    const a = ((i * 60 - 90) * Math.PI) / 180;
    hexPts.push(`${fmt(cx + Math.cos(a) * 12.5)},${fmt(cy + Math.sin(a) * 12.5)}`);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${IF_W} ${IF_H}" width="100%" role="img" aria-label="IronFlight 64 v15.3 — Native Android Vulkan 3D Engine Private Repo Teaser">
  <defs>
${renderChassisDefs(pid, IF_W, IF_H, 14, t, {
    spotCx: cx,
    spotCy: cy,
    spotR: 270,
    accentSpot: { cx, cy, r: 118, opacity: t.isDark ? 0.14 : 0.08 },
  })}
    <clipPath id="${pid}-bar-clip">
      <rect x="0.5" y="0.5" width="735" height="71" rx="10"/>
    </clipPath>
    <linearGradient id="${pid}-bar-bg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="72">
      <stop offset="0%" stop-color="${t.isDark ? '#141720' : '#FFFFFF'}"/>
      <stop offset="100%" stop-color="${t.isDark ? '#0F1117' : '#F6F7FA'}"/>
    </linearGradient>
    <radialGradient id="${pid}-core-glow" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="64">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.24' : '0.15'}"/>
      <stop offset="52%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.05' : '0.03'}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${pid}-sweep-grad" gradientUnits="userSpaceOnUse" x1="${fmt(cx + sweepR)}" y1="${cy}" x2="${fmt(cx + sweepR * 0.42)}" y2="${fmt(cy - sweepR * 0.82)}">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.32' : '0.24'}"/>
      <stop offset="52%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.09' : '0.07'}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${pid}-sweep-hot" gradientUnits="userSpaceOnUse" x1="${fmt(cx + sweepR)}" y1="${cy}" x2="${fmt(cx + sweepR * 0.92)}" y2="${fmt(cy - sweepR * 0.28)}">
      <stop offset="0%" stop-color="${t.accentBright}" stop-opacity="${t.isDark ? '0.38' : '0.28'}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes ifSpinCW{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    @keyframes ifSpinCCW{from{transform:rotate(360deg)}to{transform:rotate(0deg)}}
    @keyframes ifCorePulse{0%,100%{opacity:.76}50%{opacity:1}}
    @keyframes ifTargetPing{0%,100%{opacity:.64}4%{opacity:1}24%{opacity:.9}62%{opacity:.64}}
    .radar-sweep{transform-origin:${cx}px ${cy}px;animation:ifSpinCW 4.8s linear infinite}
    .ring-cw{transform-origin:${cx}px ${cy}px;animation:ifSpinCW 26s linear infinite}
    .ring-ccw{transform-origin:${cx}px ${cy}px;animation:ifSpinCCW 16s linear infinite}
    .core-pulse{animation:ifCorePulse 2.6s ease-in-out infinite}
    .target-blip{animation:ifTargetPing 4.8s ease-in-out infinite}
  </style>

  <g clip-path="url(#${pid}-clip)">
    <!-- Unified Studio Chassis Background and Focal Spotlight -->
    ${renderChassisFill(pid, IF_W, IF_H, { accentSpot: true })}

    <!-- Unified 40px Studio Header Bar -->
    ${renderHeaderBar(IF_W, '01', 'FLAGSHIP ENGINE', 'PRIVATE REPO TEASER · v15.3', t)}

    <!-- Golden-Ratio Architectural Vertical Partition (x=788) -->
    <line x1="788" y1="40" x2="788" y2="${IF_H}" stroke="${t.hairlineSubtle}" stroke-width="1"/>

    <!-- LEFT COLUMN: ENGINEERING SPECIFICATION PLATE (x=36..772) -->
    <g>
      <!-- Title Row (y=90) + Baseline-Aligned Spec Tag -->
      <text x="36" y="90" fill="${t.inkPrimary}" font-size="40" font-weight="900" letter-spacing="-1.0" font-family="${FONT_DISPLAY}">IRONFLIGHT <tspan fill="${t.accent}">64</tspan></text>

      <g transform="translate(372, 67)">
        <rect x="0.5" y="0.5" width="197" height="22" rx="5" fill="${t.surface}" stroke="${t.hairline}" stroke-width="1"/>
        <line x1="6" y1="1.5" x2="192" y2="1.5" stroke="${t.bevelTop}" stroke-width="1" stroke-linecap="round"/>
        <rect x="10" y="10" width="3" height="3" rx="0.6" fill="${t.accent}"/>
        <text x="19" y="14.7" fill="${t.inkSecondary}" font-size="9.2" font-weight="700" letter-spacing="0.85" font-family="${FONT_MONO}">ARM64-V8A · ANDROID NATIVE</text>
      </g>

      <!-- Clean 2-Line Engineering Brief -->
      <text x="36" y="118" fill="${t.inkSecondary}" font-size="14" font-weight="500" font-family="${FONT_DISPLAY}">Native 3D aerial combat engine in Kotlin, Google Filament 1.82 Vulkan &amp; custom Blender PBR.</text>
      <text x="36" y="137" fill="${t.inkMuted}" font-size="11.2" font-weight="600" letter-spacing="0.35" font-family="${FONT_MONO}">ACES Filmic Tone Mapping · HDR Bloom · Zero-GC Entity Pools · 2.0ms Median GPU</text>

      <!-- Continuous Flush 4-Column Machined Telemetry Bar (x=36, y=156, 736x72, rx=10) -->
      <g transform="translate(36, 156)">
        <g clip-path="url(#${pid}-bar-clip)">
          <rect x="0" y="0" width="736" height="72" fill="url(#${pid}-bar-bg)"/>
          <line x1="10" y1="1.5" x2="726" y2="1.5" stroke="${t.bevelTop}" stroke-width="1" stroke-linecap="round"/>
          ${cellsXml}
        </g>
        <rect x="0.5" y="0.5" width="735" height="71" rx="10" fill="none" stroke="${t.hairline}" stroke-width="1"/>
      </g>

      <!-- Compact Suit Roster and Pipeline Strip (y=246..286) -->
      <text x="36" y="252" fill="${t.inkMuted}" font-size="9.5" font-weight="600" letter-spacing="0.7" font-family="${FONT_MONO}"><tspan fill="${t.inkSecondary}" font-weight="700">HANGAR //</tspan> MK-VII · MK-XLII · WAR MACHINE · SILVER CENTURION · STARBOOST · HULKBUSTER</text>
      <text x="36" y="276" fill="${t.inkSecondary}" font-size="10" font-weight="700" letter-spacing="0.6" font-family="${FONT_MONO}"><tspan fill="${t.accent}">PIPELINE //</tspan> BLENDER CYCLES ORM/NORMAL → GLTFIO INSTANCING → 120 HZ CHOREOGRAPHER</text>
    </g>

    <!-- RIGHT COLUMN: AEROSPACE TARGETING RADAR PANEL (x=804..1168, y=56..290, center 986,173) -->
    <g>
      <!-- Subtle Recessed Radar Aperture Housing (sharp square corners flush with aerospace brackets) -->
      <rect x="${rx0}" y="${ry0}" width="${rx1 - rx0}" height="${ry1 - ry0}" fill="${t.surfaceAlt}" fill-opacity="${t.isDark ? '0.42' : '0.52'}" stroke="${t.hairlineSubtle}" stroke-width="1"/>
      <circle cx="${cx}" cy="${cy}" r="64" fill="url(#${pid}-core-glow)" class="core-pulse"/>

      <!-- Precision Interior Crosshairs (stopped cleanly at r=84 inside rotating tick ring) -->
      <line x1="${cx - 84}" y1="${cy}" x2="${cx - 24}" y2="${cy}" stroke="${t.hairline}" stroke-width="0.9" stroke-dasharray="3 4"/>
      <line x1="${cx + 24}" y1="${cy}" x2="${cx + 84}" y2="${cy}" stroke="${t.hairline}" stroke-width="0.9" stroke-dasharray="3 4"/>
      <line x1="${cx}" y1="${cy - 84}" x2="${cx}" y2="${cy - 24}" stroke="${t.hairline}" stroke-width="0.9" stroke-dasharray="3 4"/>
      <line x1="${cx}" y1="${cy + 24}" x2="${cx}" y2="${cy + 84}" stroke="${t.hairline}" stroke-width="0.9" stroke-dasharray="3 4"/>

      <!-- Fixed Outer Cardinal Reference Pips (N/E/S/W vernier ticks outside rotating azimuth ring) -->
      <path d="M${cx} ${cy - 99}V${cy - 96}M${cx} ${cy + 96}V${cy + 99}M${cx - 99} ${cy}H${cx - 96}M${cx + 96} ${cy}H${cx + 99}" fill="none" stroke="${t.fiducial}" stroke-width="1.2" stroke-linecap="square"/>

      <!-- Concentric Calibrated Range Rings (r=92, 68, 44) -->
      <circle cx="${cx}" cy="${cy}" r="92" fill="none" stroke="${t.isDark ? '#2B303C' : '#CBD2DE'}" stroke-width="1.1"/>
      <circle cx="${cx}" cy="${cy}" r="68" fill="none" stroke="${t.hairline}" stroke-width="1" stroke-dasharray="4 4"/>
      <circle cx="${cx}" cy="${cy}" r="44" fill="none" stroke="${t.hairline}" stroke-width="1"/>

      <!-- Rotating Molten Tungsten Radar Sweep Sector (userSpaceOnUse gradients) -->
      <g class="radar-sweep">
        <path d="${radarWedgePath}" fill="url(#${pid}-sweep-grad)"/>
        <path d="${hotWedgePath}" fill="url(#${pid}-sweep-hot)"/>
        <line x1="${cx}" y1="${cy}" x2="${fmt(cx + sweepR)}" y2="${cy}" stroke="${t.accent}" stroke-width="1.5" stroke-opacity="0.94" stroke-linecap="round"/>
      </g>

      <!-- Outer Calibrated Azimuth Degree Ticks (CW) -->
      <g class="ring-cw">
        ${ticksXml.join('\n        ')}
      </g>

      <!-- Counter-Rotating Machined Segmented Titanium Core Ring (CCW) -->
      <g class="ring-ccw">
        <circle cx="${cx}" cy="${cy}" r="56" fill="none" stroke="${t.accent}" stroke-width="1.35" stroke-opacity="${t.isDark ? '0.62' : '0.58'}" stroke-dasharray="20 18 7 18"/>
        ${bladesXml.join('\n        ')}
      </g>

      <!-- Machined Central Optical Core Housing -->
      <circle cx="${cx}" cy="${cy}" r="20" fill="${t.surface}" stroke="${t.titaniumLight}" stroke-width="1.35"/>
      <polygon points="${hexPts.join(' ')}" fill="none" stroke="${t.inkMuted}" stroke-width="0.9"/>
      <circle cx="${cx}" cy="${cy}" r="8.5" fill="${t.accent}" fill-opacity="0.24" class="core-pulse"/>
      <circle cx="${cx}" cy="${cy}" r="4.6" fill="${t.accent}" class="core-pulse"/>
      <circle cx="${cx}" cy="${cy}" r="1.8" fill="${t.accentPeak}"/>

      <!-- 3 Synchronized Target Lock-On Reticles (T-01, T-02, T-03) -->
      ${targetsXml}

      <!-- Delicate Aerospace Corner Brackets and Micro Telemetry -->
      <path d="${radarBrackets}" fill="none" stroke="${t.fiducial}" stroke-width="1.2" stroke-linecap="square"/>
      <text x="818" y="70" fill="${t.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">MACH 2.4 · HUD</text>
      <text x="1154" y="70" text-anchor="end" fill="${t.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">ALT 4.2K · 2.0MS</text>
      <text x="${cx}" y="283" text-anchor="middle" fill="${t.inkMuted}" font-size="8.4" font-weight="700" letter-spacing="1.35" font-family="${FONT_MONO}">VULKAN PBR · LOCK-ON READY</text>
    </g>
  </g>

  <!-- Unified Chassis Frame (1px outer border, top catchlight bevel, 7px corner fiducials) -->
  ${renderChassisFrame(pid, IF_W, IF_H, 14, t)}
</svg>
`;

  validateSvg(svg, `ironflight-${t.mode}.svg`, { maxBytes: 48000 });
  return svg;
}

// ============================================================================
// Direct CLI Runner: writes and validates ironflight-dark.svg & ironflight-light.svg
// ============================================================================

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  for (const dark of [true, false]) {
    const mode = dark ? 'dark' : 'light';
    const filename = `ironflight-${mode}.svg`;
    const svg = renderIronFlightSvg(dark);
    const dest = path.join(ASSETS_DIR, filename);
    fs.writeFileSync(dest, svg, 'utf8');
    const res = validateSvg(svg, filename, { maxBytes: 48000 });
    console.log(`[ironflight] wrote ${filename} (${res.bytes} B)`);
  }
}
