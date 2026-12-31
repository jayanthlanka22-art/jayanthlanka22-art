#!/usr/bin/env node
/**
 * 02 // CONTRIBUTION TOPOLOGY — 3D Architectural Isometric Voxel Sculpture
 * Dimensions: 1200 x 372 (rx="14")
 * Design System: Obsidian Studio (Dark) / Swiss Studio Paper (Light)
 *
 * Exports:
 *   - renderContribCitySvg(data, dark = true)
 *
 * Direct CLI execution writes and strictly validates:
 *   - assets/generated/contrib-city-dark.svg
 *   - assets/generated/contrib-city-light.svg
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

import {
  fetchGitHubStudioData,
  formatNumber,
  formatShortDate,
  SHORT_MONTHS,
} from '../lib/github_data.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'assets', 'generated');

function f1(n) {
  return Number(n).toFixed(1);
}

function f2(n) {
  return Number(n).toFixed(2);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildVoxelMaterials(theme) {
  const r = theme.ramp;
  if (theme.isDark) {
    return [
      // 0: obsidian base tile (theme.ramp[0] = #161920)
      { top: '#1A1E27', left: r[0], right: '#0D0F14', edge: 'rgba(255,255,255,0.06)' },
      // 1: brushed gunmetal (theme.ramp[1] = #2B313E)
      { top: '#373F50', left: r[1], right: '#1D222C', edge: 'rgba(203,213,225,0.24)' },
      // 2: anodized bronze-slate (theme.ramp[2] = #5C3522)
      { top: '#7E4A2F', left: r[2], right: '#3D2215', edge: 'rgba(255,176,128,0.32)' },
      // 3: burnt amber (theme.ramp[3] = #C84B14)
      { top: '#E15E22', left: r[3], right: '#8A300A', edge: 'rgba(255,212,174,0.50)' },
      // 4: molten tungsten (theme.ramp[4] = #FF6A1A)
      { top: '#FF8642', left: r[4], right: '#B84208', edge: 'rgba(255,234,208,0.78)' },
      // 5: incandescent peak cap
      { top: theme.accentPeak, left: theme.accent, right: '#C2460A', edge: 'rgba(255,250,242,0.96)' },
    ];
  }
  return [
    // 0: architectural stone tile (theme.ramp[0] = #ECEEF2)
    { top: '#F2F4F7', left: r[0], right: '#D7DCE4', edge: 'rgba(255,255,255,0.90)' },
    // 1: cool graphite (theme.ramp[1] = #CBD2DC)
    { top: '#D5DCE6', left: r[1], right: '#9AA6B8', edge: 'rgba(255,255,255,0.78)' },
    // 2: studio terracotta (theme.ramp[2] = #F3B28F)
    { top: '#F8C4A6', left: r[2], right: '#C27147', edge: 'rgba(255,244,236,0.82)' },
    // 3: architectural vermilion (theme.ramp[3] = #EA6A2A)
    { top: '#F48249', left: r[3], right: '#B84612', edge: 'rgba(255,242,232,0.88)' },
    // 4: deep molten tungsten (theme.ramp[4] = #D94608)
    { top: '#EF601A', left: r[4], right: '#9A2E04', edge: 'rgba(255,244,235,0.94)' },
    // 5: incandescent light-calibrated peak cap
    { top: theme.accentPeak, left: r[4], right: '#9A2C03', edge: theme.accentDeep },
  ];
}

function getContributionTier(count, peakCount, allowPeakCap = false) {
  if (count <= 0) return 0;
  if (allowPeakCap && peakCount >= 4 && count === peakCount) return 5;
  const peak = Math.max(peakCount, 10);
  if (count >= Math.max(10, Math.ceil(peak * 0.68))) return 4;
  if (count >= Math.max(5, Math.ceil(peak * 0.36))) return 3;
  if (count >= 2) return 2;
  return 1;
}

function computeTowerHeight(count, peakCount, maxHeight = 82) {
  if (count <= 0) return 3.4;
  const safePeak = Math.max(peakCount, 1);
  const norm = Math.pow(Math.min(count / safePeak, 1), 0.72);
  return 12 + norm * (maxHeight - 12);
}

/**
 * Render `02 // CONTRIBUTION TOPOLOGY` (`1200 x 372`) SVG from live GitHub analytics data.
 *
 * @param {object} data - Output of `fetchGitHubStudioData()` or `computeStudioAnalytics()`
 * @param {boolean} [dark=true]
 * @returns {string} Validated SVG document
 */
export function renderContribCitySvg(data, dark = true) {
  const theme = getTheme(dark);
  const mode = theme.mode;
  const idPrefix = `cc-${mode}`;
  const W = 1200;
  const H = 372;
  const RX = 14;

  const weeks = data.weeks || [];
  const numWeeks = Math.max(weeks.length, 1);
  const peakCount = Math.max(Number(data.peakDay?.count || 0), 1);
  const maxTowerH = 82;
  const username = data.username || 'jayanthlanka22-art';

  const tiers = buildVoxelMaterials(theme);

  // Surface accents calibrated to theme
  const plinthTop = theme.isDark ? '#0F1117' : '#EFF1F5';
  const plinthLeft = theme.isDark ? '#090B0E' : '#E0E4EC';
  const plinthRight = theme.isDark ? '#060709' : '#D0D6E1';
  const plinthEdge = theme.isDark ? '#252934' : '#C4CCD9';
  const plinthRimOuter = theme.isDark ? '#495164' : '#94A3B8';
  const plinthChamfer = theme.isDark ? 'rgba(220,228,240,0.08)' : 'rgba(255,255,255,0.72)';
  const plinthGrid = theme.isDark ? 'rgba(203,213,225,0.055)' : 'rgba(14,16,20,0.06)';
  const aoColor = theme.isDark ? '#020305' : '#0E1014';
  const aoInnerOp = theme.isDark ? 0.56 : 0.16;
  const aoOuterOp = theme.isDark ? 0.24 : 0.07;
  const windowLine = theme.isDark ? 'rgba(255,232,212,0.38)' : 'rgba(255,255,255,0.56)';
  const needleGlowOp = theme.isDark ? '0.32' : '0.24';
  const needleCoreBase = theme.isDark ? theme.accentPeak : theme.accent;
  const accentStrongBorder = theme.isDark ? 'rgba(255,106,26,0.56)' : 'rgba(232,84,13,0.48)';

  // Orthographic axonometric basis vectors engineered for full 53x7 legibility in 1200x372
  // Both vx.y > 0 and vy.y > 0 => nested loop (col 0..W-1, row 0..6) is exact painter's order!
  const vx = { x: 17.2, y: 1.24 };
  const vy = { x: -8.6, y: 6.38 };
  const fillRatio = 0.78;
  const ux = { x: vx.x * fillRatio, y: vx.y * fillRatio };
  const uy = { x: vy.x * fillRatio, y: vy.y * fillRatio };

  const padBackCol = -0.65;
  const padFrontCol = numWeeks - 0.35;
  const padBackRow = -0.55;
  const padFrontRow = 6.55;

  const rawPlinthCorners = [
    { c: padBackCol, r: padBackRow },
    { c: padFrontCol, r: padBackRow },
    { c: padFrontCol, r: padFrontRow },
    { c: padBackCol, r: padFrontRow },
  ].map(({ c, r }) => ({
    x: c * vx.x + r * vy.x,
    y: c * vx.y + r * vy.y,
  }));

  const minRawX = Math.min(...rawPlinthCorners.map((p) => p.x));
  const maxRawX = Math.max(...rawPlinthCorners.map((p) => p.x));
  // Slight rightward optical balance (+24px) gives the left CAD Z-Axis Elevation Ruler flush x=28 alignment
  const originX = (W - (minRawX + maxRawX)) / 2 + 24;
  const originY = 148.0;

  const iso = (col, row, h = 0) => ({
    x: originX + col * vx.x + row * vy.x,
    y: originY + col * vx.y + row * vy.y - h,
  });

  // -------------------------------------------------------------------------
  // 1. Beveled Metallic Architectural Plinth
  // -------------------------------------------------------------------------
  const plinthDepth = 10.5;
  const pt0 = iso(padBackCol, padBackRow, -1.5);
  const pt1 = iso(padFrontCol, padBackRow, -1.5);
  const pt2 = iso(padFrontCol, padFrontRow, -1.5);
  const pt3 = iso(padBackCol, padFrontRow, -1.5);

  // Subtle inset metallic chamfer deck frame
  const ch0 = iso(padBackCol + 0.22, padBackRow + 0.14, -1.45);
  const ch1 = iso(padFrontCol - 0.22, padBackRow + 0.14, -1.45);
  const ch2 = iso(padFrontCol - 0.22, padFrontRow - 0.14, -1.45);
  const ch3 = iso(padBackCol + 0.22, padFrontRow - 0.14, -1.45);

  const plinthSvg = `
    <!-- Beveled Metallic Architectural Plinth -->
    <g>
      <polygon points="${f1(pt3.x)},${f1(pt3.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)} ${f1(pt3.x)},${f1(pt3.y + plinthDepth)}" fill="${plinthLeft}" stroke="${plinthEdge}" stroke-width="0.75"/>
      <polygon points="${f1(pt2.x)},${f1(pt2.y)} ${f1(pt1.x)},${f1(pt1.y)} ${f1(pt1.x)},${f1(pt1.y + plinthDepth)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)}" fill="${plinthRight}" stroke="${plinthEdge}" stroke-width="0.75"/>
      <polygon points="${f1(pt0.x)},${f1(pt0.y)} ${f1(pt1.x)},${f1(pt1.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt3.x)},${f1(pt3.y)}" fill="${plinthTop}" stroke="${plinthEdge}" stroke-width="1"/>
      <polygon points="${f1(ch0.x)},${f1(ch0.y)} ${f1(ch1.x)},${f1(ch1.y)} ${f1(ch2.x)},${f1(ch2.y)} ${f1(ch3.x)},${f1(ch3.y)}" fill="none" stroke="${plinthChamfer}" stroke-width="0.75"/>
      <!-- Machined Beveled Metallic Front Rim Highlight -->
      <polyline points="${f1(pt3.x)},${f1(pt3.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt1.x)},${f1(pt1.y)}" fill="none" stroke="url(#${idPrefix}-plinth-rim)" stroke-width="1.5" stroke-opacity="0.94"/>
      <polyline points="${f1(pt3.x)},${f1(pt3.y + 1.8)} ${f1(pt2.x)},${f1(pt2.y + 1.8)} ${f1(pt1.x)},${f1(pt1.y + 1.8)}" fill="none" stroke="${theme.bevelTop}" stroke-width="0.7"/>
      <polyline points="${f1(pt3.x)},${f1(pt3.y + plinthDepth)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)} ${f1(pt1.x)},${f1(pt1.y + plinthDepth)}" fill="none" stroke="${plinthRimOuter}" stroke-width="0.75" stroke-opacity="0.52"/>
    </g>`;

  // Subtle etched isometric drafting grid lines on plinth deck
  const deckGridLines = [];
  for (let c = 0; c <= numWeeks; c += 4) {
    const a = iso(c - 0.12, padBackRow + 0.16, -1.35);
    const b = iso(c - 0.12, padFrontRow - 0.16, -1.35);
    deckGridLines.push(
      `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${plinthGrid}" stroke-width="0.7"/>`
    );
  }
  for (let r = 0; r <= 7; r += 1) {
    const a = iso(padBackCol + 0.25, r - 0.12, -1.35);
    const b = iso(padFrontCol - 0.25, r - 0.12, -1.35);
    deckGridLines.push(
      `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${plinthGrid}" stroke-width="0.65"/>`
    );
  }

  // -------------------------------------------------------------------------
  // 2. Engraved Month Coordinate Ticks + Labels along Front-Bottom Baseline
  // -------------------------------------------------------------------------
  const axisAngleDeg = (Math.atan2(vx.y, vx.x) * 180) / Math.PI;
  const monthMarkers = [];
  let lastMonth = -1;
  let lastLabelCol = -10;
  weeks.forEach((week, col) => {
    const firstDate = week.firstDay || week.contributionDays?.[0]?.date;
    if (!firstDate || firstDate.length < 7) return;
    const m = parseInt(firstDate.slice(5, 7), 10);
    if (m !== lastMonth && col - lastLabelCol >= 4) {
      lastMonth = m;
      lastLabelCol = col;
      // Engraved tick mark dropping cleanly off the front-bottom metallic plinth edge
      const tickTop = iso(col + 0.35, padFrontRow, -1.5);
      const tickMid = { x: tickTop.x, y: tickTop.y + plinthDepth };
      const tickBot = { x: tickTop.x, y: tickTop.y + plinthDepth + 4.5 };
      const lbl = iso(col + 0.35, padFrontRow + 0.55, -plinthDepth - 10.5);
      monthMarkers.push(
        `<line x1="${f1(tickTop.x)}" y1="${f1(tickTop.y + 1.5)}" x2="${f1(tickMid.x)}" y2="${f1(tickMid.y)}" stroke="${plinthRimOuter}" stroke-width="0.9" stroke-opacity="0.72"/>` +
        `<line x1="${f1(tickMid.x)}" y1="${f1(tickMid.y)}" x2="${f1(tickBot.x)}" y2="${f1(tickBot.y)}" stroke="${theme.fiducial}" stroke-width="0.9"/>` +
        `<text x="${f1(lbl.x)}" y="${f1(lbl.y)}" fill="${theme.inkMuted}" font-size="8.0" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}" transform="rotate(${f2(axisAngleDeg)} ${f1(lbl.x)} ${f1(lbl.y)})">${escXml(SHORT_MONTHS[(m - 1) % 12])}</text>`
      );
    }
  });

  // Minor weekly engraved bevel pips along front plinth fascia (every 2 weeks)
  const minorBevelTicks = [];
  for (let c = 0; c < numWeeks; c += 2) {
    const p = iso(c + 0.35, padFrontRow, -1.5);
    minorBevelTicks.push(
      `<line x1="${f1(p.x)}" y1="${f1(p.y + plinthDepth - 3.0)}" x2="${f1(p.x)}" y2="${f1(p.y + plinthDepth)}" stroke="${plinthRimOuter}" stroke-width="0.6" stroke-opacity="0.45"/>`
    );
  }

  // Subtle weekday indicators along the right-side sloped plinth edge (generous clearance off corner)
  const weekdayLabels = [
    { r: 1, text: 'MON' },
    { r: 3, text: 'WED' },
    { r: 5, text: 'FRI' },
  ].map(({ r, text }) => {
    const p = iso(numWeeks + 0.85, r + 0.45, -2.5);
    return `<text x="${f1(p.x)}" y="${f1(p.y)}" text-anchor="start" fill="${theme.inkMuted}" fill-opacity="0.85" font-size="7.6" font-weight="700" letter-spacing="0.85" font-family="${FONT_MONO}">${text}</text>`;
  });

  // -------------------------------------------------------------------------
  // 3. Left-Edge CAD Z-Axis Elevation Ruler (Architectural Exhibition Maquette)
  // -------------------------------------------------------------------------
  const rulerX = 76;
  const rulerY0 = pt3.y; // Exact datum height aligned to front-left plinth deck
  const rulerYTop = rulerY0 - maxTowerH;

  // Build calibrated tick levels (0, 4, 8, 12, PEAK — adapts gracefully if peakCount != 12)
  const rawTicks = [{ count: 0, label: '0', isPeak: false }];
  if (peakCount >= 16) {
    const step = Math.round(peakCount / 4);
    for (let v = step; v < peakCount - 1; v += step) {
      rawTicks.push({ count: v, label: String(v), isPeak: false });
    }
    rawTicks.push({ count: peakCount, label: `PEAK ${peakCount}`, isPeak: true });
  } else {
    for (const v of [4, 8, 12]) {
      if (v < peakCount) {
        rawTicks.push({ count: v, label: String(v), isPeak: false });
      }
    }
    if (peakCount === 12) {
      rawTicks.push({ count: 12, label: 'PEAK · 12', isPeak: true });
    } else if (peakCount > 0) {
      rawTicks.push({ count: peakCount, label: `PEAK · ${peakCount}`, isPeak: true });
    }
  }

  const rulerTickNodes = rawTicks.map((tk) => {
    const elevH = tk.count === 0 ? 0 : computeTowerHeight(tk.count, peakCount, maxTowerH);
    const ty = rulerY0 - elevH;
    if (tk.isPeak) {
      return (
        `<line x1="${f1(rulerX - 6)}" y1="${f1(ty)}" x2="${f1(rulerX + 4)}" y2="${f1(ty)}" stroke="${theme.accent}" stroke-width="1.2"/>` +
        `<rect x="${f1(rulerX - 1.5)}" y="${f1(ty - 1.5)}" width="3" height="3" fill="${theme.accent}"/>` +
        `<text x="${f1(rulerX - 9)}" y="${f1(ty + 2.8)}" text-anchor="end" fill="${theme.accent}" font-size="7.3" font-weight="700" letter-spacing="0.55" font-family="${FONT_MONO}">${escXml(tk.label)}</text>`
      );
    }
    return (
      `<line x1="${f1(rulerX - 4.5)}" y1="${f1(ty)}" x2="${f1(rulerX)}" y2="${f1(ty)}" stroke="${theme.fiducial}" stroke-width="0.95"/>` +
      `<text x="${f1(rulerX - 8)}" y="${f1(ty + 2.7)}" text-anchor="end" fill="${theme.inkMuted}" font-size="7.4" font-weight="600" letter-spacing="0.5" font-family="${FONT_MONO}">${escXml(tk.label)}</text>`
    );
  });

  // Minor intermediate CAD sub-ticks along the Z-axis spine
  const rulerSubTicks = [];
  for (let i = 1; i < 8; i++) {
    const sy = rulerY0 - (maxTowerH * i) / 8;
    rulerSubTicks.push(
      `<line x1="${f1(rulerX)}" y1="${f1(sy)}" x2="${f1(rulerX + 2.8)}" y2="${f1(sy)}" stroke="${theme.hairline}" stroke-width="0.75"/>`
    );
  }

  const zRulerSvg = `
    <!-- Left-Edge CAD Z-Axis Elevation Ruler -->
    <g>
      <text x="${f1(rulerX)}" y="${f1(rulerYTop - 10)}" text-anchor="middle" fill="${theme.inkMuted}" font-size="7.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">ELEV · Z</text>
      <line x1="${f1(rulerX)}" y1="${f1(rulerYTop)}" x2="${f1(rulerX)}" y2="${f1(rulerY0)}" stroke="${theme.fiducial}" stroke-width="1"/>
      <line x1="${f1(rulerX - 3)}" y1="${f1(rulerY0)}" x2="${f1(rulerX + 4)}" y2="${f1(rulerY0)}" stroke="${theme.fiducial}" stroke-width="1"/>
      <!-- Dotted Datum Reference linking Z=0 cleanly to Plinth Deck -->
      <line x1="${f1(rulerX + 6)}" y1="${f1(rulerY0)}" x2="${f1(pt3.x - 4)}" y2="${f1(pt3.y)}" stroke="${theme.fiducial}" stroke-width="0.8" stroke-dasharray="2 3" stroke-opacity="0.72"/>
      ${rulerSubTicks.join('')}
      ${rulerTickNodes.join('')}
    </g>`;

  // -------------------------------------------------------------------------
  // 4. Per-Tower Ambient Occlusion Contact Shadows + 3D Isometric Voxels
  // -------------------------------------------------------------------------
  const aoShadowParts = [];
  const voxelParts = [];
  const towerCandidates = [];
  let peakAnchor = null;
  let todayAnchor = null;

  for (let col = 0; col < weeks.length; col++) {
    const days = weeks[col].contributionDays || [];
    const sortedDays = [...days].sort((a, b) => a.weekday - b.weekday);
    for (const day of sortedDays) {
      const row = Number(day.weekday);
      const count = Number(day.contributionCount || 0);
      const tier = getContributionTier(count, peakCount, true);
      const mat = tiers[tier];
      const height = computeTowerHeight(count, peakCount, maxTowerH);

      const b0 = iso(col, row, 0);
      const b1 = { x: b0.x + ux.x, y: b0.y + ux.y };
      const b2 = { x: b0.x + ux.x + uy.x, y: b0.y + ux.y + uy.y };
      const b3 = { x: b0.x + uy.x, y: b0.y + uy.y };

      // Per-tower Ambient Occlusion contact shadow onto plinth deck for towers with count >= 3
      if (count >= 3) {
        const hNorm = clamp((height - 12) / (maxTowerH - 12), 0.15, 1);
        const shiftX = 1.6 + hNorm * 3.4;
        const shiftY = 0.9 + hNorm * 2.1;
        const pad = 1.3 + hNorm * 1.4;

        // Outer soft cast wedge (directional top-left key light -> shadow offsets bottom-right)
        const s0 = { x: b0.x - pad * 0.35 + shiftX * 0.25, y: b0.y - pad * 0.15 + shiftY * 0.25 };
        const s1 = { x: b1.x + pad * 0.75 + shiftX, y: b1.y + shiftY * 0.55 };
        const s2 = { x: b2.x + pad * 0.55 + shiftX * 0.85, y: b2.y + pad * 0.55 + shiftY };
        const s3 = { x: b3.x - pad * 0.3 + shiftX * 0.2, y: b3.y + pad * 0.4 + shiftY * 0.65 };

        // Tight inner contact crease immediately hugging the tower base
        const c0 = { x: b0.x - 0.6, y: b0.y - 0.3 };
        const c1 = { x: b1.x + 1.5, y: b1.y + 0.5 };
        const c2 = { x: b2.x + 1.2, y: b2.y + 1.3 };
        const c3 = { x: b3.x - 0.6, y: b3.y + 0.9 };

        aoShadowParts.push(
          `<polygon points="${f1(s0.x)},${f1(s0.y)} ${f1(s1.x)},${f1(s1.y)} ${f1(s2.x)},${f1(s2.y)} ${f1(s3.x)},${f1(s3.y)}" fill="${aoColor}" fill-opacity="${f2(aoOuterOp * (0.75 + hNorm * 0.45))}"/>` +
          `<polygon points="${f1(c0.x)},${f1(c0.y)} ${f1(c1.x)},${f1(c1.y)} ${f1(c2.x)},${f1(c2.y)} ${f1(c3.x)},${f1(c3.y)}" fill="${aoColor}" fill-opacity="${f2(aoInnerOp * (0.8 + hNorm * 0.3))}"/>`
        );
      }

      const t0 = { x: b0.x, y: b0.y - height };
      const t1 = { x: b1.x, y: b1.y - height };
      const t2 = { x: b2.x, y: b2.y - height };
      const t3 = { x: b3.x, y: b3.y - height };

      const topCenter = {
        x: (t0.x + t2.x) / 2,
        y: (t0.y + t2.y) / 2,
      };

      const leftFace = `${f1(b3.x)},${f1(b3.y)} ${f1(b2.x)},${f1(b2.y)} ${f1(t2.x)},${f1(t2.y)} ${f1(t3.x)},${f1(t3.y)}`;
      const rightFace = `${f1(b2.x)},${f1(b2.y)} ${f1(b1.x)},${f1(b1.y)} ${f1(t1.x)},${f1(t1.y)} ${f1(t2.x)},${f1(t2.y)}`;
      const topFace = `${f1(t0.x)},${f1(t0.y)} ${f1(t1.x)},${f1(t1.y)} ${f1(t2.x)},${f1(t2.y)} ${f1(t3.x)},${f1(t3.y)}`;

      let extraFacade = '';
      if (tier >= 3 && height >= 34) {
        const floors = Math.min(5, Math.floor((height - 12) / 11.5));
        const lines = [];
        for (let fl = 1; fl <= floors; fl++) {
          const fy = fl * 11.0;
          lines.push(
            `<line x1="${f1(t3.x + ux.x * 0.14)}" y1="${f1(t3.y + ux.y * 0.14 + fy)}" x2="${f1(t3.x + ux.x * 0.86)}" y2="${f1(t3.y + ux.y * 0.86 + fy)}" stroke="${windowLine}" stroke-width="0.95" stroke-linecap="round"/>`
          );
        }
        // Machined front corner catchlight ridge
        lines.push(
          `<line x1="${f1(t2.x)}" y1="${f1(t2.y)}" x2="${f1(b2.x)}" y2="${f1(b2.y)}" stroke="${mat.edge}" stroke-width="0.75" stroke-opacity="0.68"/>`
        );
        extraFacade = lines.join('');
      }

      const strokeW = tier >= 4 ? '0.65' : '0.45';
      voxelParts.push(
        `<polygon points="${leftFace}" fill="${mat.left}"/>` +
        `<polygon points="${rightFace}" fill="${mat.right}"/>` +
        `<polygon points="${topFace}" fill="${mat.top}" stroke="${mat.edge}" stroke-width="${strokeW}"/>` +
        extraFacade
      );

      if (count > 0) {
        towerCandidates.push({
          date: day.date,
          count,
          tier,
          col,
          row,
          height,
          topCenter,
        });
      }
      if (day.date === data.peakDay?.date && count === data.peakDay?.count) {
        peakAnchor = { date: day.date, count, topCenter, height };
      }
      if (day.date === data.todayDate && count > 0) {
        todayAnchor = { date: day.date, count, topCenter };
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. Surgical Tungsten Telemetry Needles (1.5px core + 6px soft <rect>, userSpaceOnUse)
  // -------------------------------------------------------------------------
  const needleDefs = [];
  const needleNodes = [];
  const placedNeedles = [];

  function addTelemetryNeedle({ x, yBase, heightPx, isPrimary, delaySec, idSuffix }) {
    const yTop = Math.max(54, yBase - heightPx);
    const h = Math.max(12, yBase - yTop);
    const gradId = `${idPrefix}-needle-${idSuffix}`;
    const coreW = isPrimary ? 1.5 : 1.1;
    const glowW = isPrimary ? 6.0 : 4.2;
    const glowOp = isPrimary ? needleGlowOp : (theme.isDark ? '0.20' : '0.15');

    needleDefs.push(`
    <linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" x1="${f1(x)}" y1="${f1(yBase)}" x2="${f1(x)}" y2="${f1(yTop)}">
      <stop offset="0%" stop-color="${needleCoreBase}" stop-opacity="0.96"/>
      <stop offset="48%" stop-color="${theme.accent}" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0.06"/>
    </linearGradient>`);

    needleNodes.push(`
      <g class="cc-needle-pulse" style="animation-delay:${delaySec}s">
        <rect x="${f1(x - glowW / 2)}" y="${f1(yTop)}" width="${f1(glowW)}" height="${f1(h)}" rx="${f1(glowW / 2)}" fill="url(#${gradId})" opacity="${glowOp}" filter="url(#${idPrefix}-needle-blur)"/>
        <rect x="${f1(x - coreW / 2)}" y="${f1(yTop)}" width="${f1(coreW)}" height="${f1(h)}" rx="0.6" fill="url(#${gradId})"/>
        <ellipse cx="${f1(x)}" cy="${f1(yBase)}" rx="${isPrimary ? '4.4' : '3.2'}" ry="${isPrimary ? '1.9' : '1.4'}" fill="${theme.accentPeak}" stroke="${theme.accent}" stroke-width="0.65" opacity="0.92"/>
        <circle cx="${f1(x)}" cy="${f1(yTop)}" r="${isPrimary ? '2.3' : '1.6'}" fill="${theme.accentPeak}" stroke="${theme.accent}" stroke-width="0.9" class="cc-pinnacle-dot" style="animation-delay:${delaySec}s"/>
      </g>`);

    placedNeedles.push({ x, yBase, yTop });
    return { x, yBase, yTop };
  }

  let peakNeedleGeom = null;
  if (peakAnchor && peakAnchor.count > 0) {
    peakNeedleGeom = addTelemetryNeedle({
      x: peakAnchor.topCenter.x,
      yBase: peakAnchor.topCenter.y,
      heightPx: 44,
      isPrimary: true,
      delaySec: '0.00',
      idSuffix: 'peak',
    });
  }

  let todayNeedleGeom = null;
  const todayDistinctFromPeak =
    todayAnchor && (!peakAnchor || todayAnchor.date !== peakAnchor.date);
  if (todayDistinctFromPeak) {
    todayNeedleGeom = addTelemetryNeedle({
      x: todayAnchor.topCenter.x,
      yBase: todayAnchor.topCenter.y,
      heightPx: 36,
      isPrimary: true,
      delaySec: '0.85',
      idSuffix: 'today',
    });
  }

  // Up to 2 secondary peak spire filaments (spatially separated for clean skyline)
  const secondaryThreshold = Math.max(5, Math.ceil(peakCount * 0.56));
  const secondaryTowers = towerCandidates
    .filter((t) => {
      if (t.count < secondaryThreshold) return false;
      if (peakAnchor && t.date === peakAnchor.date) return false;
      if (todayAnchor && t.date === todayAnchor.date) return false;
      return true;
    })
    .sort((a, b) => b.count - a.count);

  let secIdx = 0;
  for (const t of secondaryTowers) {
    if (secIdx >= 2) break;
    const tooClose = placedNeedles.some((n) => Math.abs(n.x - t.topCenter.x) < 28);
    if (tooClose) continue;
    addTelemetryNeedle({
      x: t.topCenter.x,
      yBase: t.topCenter.y,
      heightPx: 28,
      isPrimary: false,
      delaySec: (0.45 + secIdx * 0.65).toFixed(2),
      idSuffix: `sec${secIdx}`,
    });
    secIdx += 1;
  }

  // Crisp rx="4" callout pills (PEAK & TODAY) with zero clipping or overlap
  let peakCalloutSvg = '';
  let peakBoxRect = null;
  if (peakAnchor && peakNeedleGeom) {
    const px = peakNeedleGeom.x;
    const pyAnchor = peakNeedleGeom.yTop;
    const calloutText = `PEAK · ${peakAnchor.count} · ${formatShortDate(peakAnchor.date)}`;
    const pillW = Math.max(154, Math.ceil(calloutText.length * 6.3 + 32));
    const pillH = 22;
    const placeRight = px < 800;
    const boxX = clamp(placeRight ? px + 24 : px - 24 - pillW, 224, W - pillW - 28);
    const boxY = clamp(pyAnchor - pillH / 2, 48, 134);
    const elbowX = placeRight ? boxX : boxX + pillW;
    const elbowY = boxY + pillH / 2;
    peakBoxRect = { x1: boxX, x2: boxX + pillW, y1: boxY, y2: boxY + pillH };

    peakCalloutSvg = `
      <g>
        <polyline points="${f1(px)},${f1(pyAnchor)} ${f1(px)},${f1(elbowY)} ${f1(elbowX)},${f1(elbowY)}" fill="none" stroke="${theme.accent}" stroke-width="1" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>
        <rect x="${f1(boxX)}" y="${f1(boxY)}" width="${pillW}" height="${pillH}" rx="4" fill="${theme.surface}" stroke="${accentStrongBorder}" stroke-width="1"/>
        <rect x="${f1(boxX + 8)}" y="${f1(boxY + 8.5)}" width="5" height="5" rx="1" fill="${theme.accent}"/>
        <text x="${f1(boxX + 19)}" y="${f1(boxY + 14.3)}" fill="${theme.inkPrimary}" font-size="8.9" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(calloutText)}</text>
      </g>`;
  }

  let todayCalloutSvg = '';
  if (todayAnchor && todayDistinctFromPeak && todayNeedleGeom) {
    const tx = todayNeedleGeom.x;
    const tyAnchor = todayNeedleGeom.yTop;
    const todayText = `TODAY · ${todayAnchor.count}`;
    const pillW = Math.max(106, Math.ceil(todayText.length * 6.5 + 32));
    const pillH = 22;
    const boxX = clamp(tx - pillW - 22, 680, W - pillW - 28);
    let boxY = clamp(tyAnchor - pillH / 2, 48, 172);

    const collidesPeak =
      peakBoxRect &&
      boxX < peakBoxRect.x2 + 12 &&
      boxX + pillW > peakBoxRect.x1 - 12 &&
      boxY < peakBoxRect.y2 + 8 &&
      boxY + pillH > peakBoxRect.y1 - 8;
    if (collidesPeak) {
      boxY = clamp(peakBoxRect.y2 + 10, 80, 180);
    }
    const elbowY = boxY + pillH / 2;

    todayCalloutSvg = `
      <g>
        <polyline points="${f1(tx)},${f1(tyAnchor)} ${f1(tx)},${f1(elbowY)} ${f1(boxX + pillW)},${f1(elbowY)}" fill="none" stroke="${theme.accent}" stroke-width="1" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>
        <rect x="${f1(boxX)}" y="${f1(boxY)}" width="${pillW}" height="${pillH}" rx="4" fill="${theme.surface}" stroke="${accentStrongBorder}" stroke-width="1"/>
        <circle cx="${f1(boxX + 11)}" cy="${f1(boxY + 11)}" r="2.6" fill="${theme.accent}" class="cc-pinnacle-dot"/>
        <text x="${f1(boxX + 20)}" y="${f1(boxY + 14.3)}" fill="${theme.inkPrimary}" font-size="8.9" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(todayText)}</text>
      </g>`;
  }

  // Upper-left Isometric Intensity Scale Legend
  const legendSwatches = [0, 1, 2, 3, 4]
    .map((tierIdx, i) => {
      const mat = tiers[tierIdx];
      const sx = 84 + i * 16;
      const sy = 64.5;
      const h = 3.0 + i * 0.65;
      return (
        `<polygon points="${sx},${f1(sy - 3.4)} ${f1(sx + 5.0)},${f1(sy - 1.1)} ${sx},${f1(sy + 1.2)} ${f1(sx - 5.0)},${f1(sy - 1.1)}" fill="${mat.top}" stroke="${mat.edge}" stroke-width="0.4"/>` +
        `<polygon points="${f1(sx - 5.0)},${f1(sy - 1.1)} ${sx},${f1(sy + 1.2)} ${sx},${f1(sy + 1.2 + h)} ${f1(sx - 5.0)},${f1(sy - 1.1 + h)}" fill="${mat.left}"/>` +
        `<polygon points="${sx},${f1(sy + 1.2)} ${f1(sx + 5.0)},${f1(sy - 1.1)} ${f1(sx + 5.0)},${f1(sy - 1.1 + h)} ${sx},${f1(sy + 1.2 + h)}" fill="${mat.right}"/>`
      );
    })
    .join('');

  const legendSvg = `
    <g>
      <rect x="28" y="52" width="178" height="24" rx="6" fill="${theme.surface}" stroke="${theme.hairline}" stroke-width="1"/>
      <text x="40" y="67" fill="${theme.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">LESS</text>
      ${legendSwatches}
      <text x="194" y="67" text-anchor="end" fill="${theme.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">MORE</text>
    </g>
    <text x="${W - 28}" y="66.5" text-anchor="end" fill="${theme.inkMuted}" fill-opacity="0.78" font-size="8.4" font-weight="600" letter-spacing="1.0" font-family="${FONT_MONO}">53W × 7D VOXEL TOPOLOGY · GRAPHQL</text>`;

  // -------------------------------------------------------------------------
  // 6. Upgraded Bottom 4-Column Architectural KPI Strip (25px Bold Tabular Numerals + Progress Underlines)
  // -------------------------------------------------------------------------
  const streakUnit = data.currentStreak === 1 ? 'DAY' : 'DAYS';
  const longestUnit = data.longestStreak === 1 ? 'DAY' : 'DAYS';
  const streakSub =
    data.currentStreak > 0
      ? `ACTIVE · ${formatShortDate(data.streakLastDate)}`
      : `LAST · ${formatShortDate(data.peakDay?.date)}`;

  const kpis = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      num: formatNumber(data.totalContributions),
      unit: '',
      sub: `${formatNumber(data.totalCommits)} COMMITS · ${data.totalReposCreated} REPOS`,
      ratio: clamp(Math.log10((data.totalContributions || 0) + 10) / Math.log10(360), 0.24, 0.96),
      isAccent: true,
    },
    {
      label: 'CURRENT STREAK',
      num: formatNumber(data.currentStreak),
      unit: streakUnit,
      sub: streakSub,
      ratio: clamp((data.currentStreak || 0) / Math.max(data.longestStreak || 1, 7), 0.16, 0.96),
      isAccent: false,
    },
    {
      label: 'LONGEST STREAK',
      num: formatNumber(data.longestStreak),
      unit: longestUnit,
      sub: `${data.activeDays} ACTIVE DAYS`,
      ratio: clamp((data.longestStreak || 0) / 14, 0.22, 0.96),
      isAccent: false,
    },
    {
      label: 'PEAK DAY OUTPUT',
      num: formatNumber(data.peakDay?.count || 0),
      unit: 'MAX',
      sub: `${formatShortDate(data.peakDay?.date)} · ${(data.avgPerActiveDay || 0).toFixed(1)}/DAY`,
      ratio: clamp((data.peakDay?.count || 0) / 20, 0.24, 0.96),
      isAccent: true,
    },
  ];

  const kpiX = 28;
  const kpiY = 290;
  const kpiW = W - 56; // 1144
  const kpiH = 68;
  const colW = kpiW / 4; // 286

  const kpiCellsSvg = kpis
    .map((k, idx) => {
      const cx = kpiX + idx * colW;
      const divider =
        idx > 0
          ? `<line x1="${f1(cx)}" y1="${kpiY + 11}" x2="${f1(cx)}" y2="${kpiY + kpiH - 11}" stroke="${theme.hairline}" stroke-width="1"/>`
          : '';
      const markerFill = k.isAccent ? theme.accent : theme.titaniumMid;
      const trackX = cx + 18;
      const trackW = colW - 36; // 250
      const trackY = kpiY + kpiH - 9.5;
      const fillW = Math.max(12, trackW * k.ratio);
      const fillColor = k.isAccent ? theme.accent : theme.titaniumLight;
      const unitTspan = k.unit
        ? `<tspan dx="4" fill="${theme.inkMuted}" font-size="10.2" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(k.unit)}</tspan>`
        : '';

      return `
      ${divider}
      <g>
        <rect x="${f1(cx + 18)}" y="${kpiY + 11.5}" width="4.5" height="4.5" rx="1" fill="${markerFill}"/>
        <text x="${f1(cx + 28)}" y="${kpiY + 16.5}" fill="${theme.inkMuted}" font-size="8.3" font-weight="700" letter-spacing="1.05" font-family="${FONT_MONO}">${escXml(k.label)}</text>
        <text x="${f1(cx + 18)}" y="${kpiY + 46.5}" fill="${theme.inkPrimary}" font-size="25" font-weight="800" letter-spacing="-0.6" font-variant-numeric="tabular-nums" font-family="${FONT_DISPLAY}">${escXml(k.num)}${unitTspan}</text>
        <text x="${f1(cx + colW - 18)}" y="${kpiY + 46.0}" text-anchor="end" fill="${theme.inkMuted}" font-size="8.2" font-weight="600" letter-spacing="0.55" font-family="${FONT_MONO}">${escXml(k.sub)}</text>
        <!-- Subtle Proportional Progress Underline -->
        <rect x="${f1(trackX)}" y="${f1(trackY)}" width="${f1(trackW)}" height="2.4" rx="1.2" fill="${theme.wellBg}"/>
        <rect x="${f1(trackX)}" y="${f1(trackY)}" width="${f1(fillW)}" height="2.4" rx="1.2" fill="${fillColor}" fill-opacity="${k.isAccent ? '0.92' : '0.68'}"/>
        <rect x="${f1(trackX + fillW - 2.4)}" y="${f1(trackY - 0.3)}" width="2.4" height="3.0" rx="1" fill="${k.isAccent ? (theme.isDark ? theme.accentPeak : theme.accentDeep) : theme.accent}"/>
      </g>`;
    })
    .join('');

  const kpiBarSvg = `
    <!-- Unified 4-Column Architectural KPI Strip -->
    <g>
      <rect x="${kpiX}" y="${kpiY}" width="${kpiW}" height="${kpiH}" rx="8" fill="${theme.surface}" stroke="${theme.hairline}" stroke-width="1"/>
      <line x1="${kpiX + 8}" y1="${kpiY + 1}" x2="${kpiX + kpiW - 8}" y2="${kpiY + 1}" stroke="${theme.bevelTop}" stroke-width="1"/>
      ${kpiCellsSvg}
    </g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="02 Contribution Topology — Live 3D Architectural Voxel Sculpture for ${escXml(username)} (${data.totalContributions} contributions)">
  <defs>
    ${renderChassisDefs(idPrefix, W, H, RX, theme, { spotCx: 600, spotCy: 156, spotR: 650 })}
    <linearGradient id="${idPrefix}-plinth-rim" gradientUnits="userSpaceOnUse" x1="${f1(pt3.x)}" y1="${f1(pt3.y)}" x2="${f1(pt1.x)}" y2="${f1(pt1.y)}">
      <stop offset="0%" stop-color="${plinthRimOuter}" stop-opacity="0.58"/>
      <stop offset="50%" stop-color="${theme.accent}" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="${plinthRimOuter}" stop-opacity="0.58"/>
    </linearGradient>${needleDefs.join('')}
    <filter id="${idPrefix}-needle-blur" x="-180%" y="-20%" width="460%" height="140%">
      <feGaussianBlur stdDeviation="2.4"/>
    </filter>
  </defs>

  <style>
    @keyframes ccNeedlePulse {
      0%, 100% { opacity: 0.96; }
      50% { opacity: 0.62; }
    }
    @keyframes ccPinnaclePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    .cc-needle-pulse { animation: ccNeedlePulse 3.2s ease-in-out infinite; }
    .cc-pinnacle-dot { animation: ccPinnaclePulse 2.4s ease-in-out infinite; }
  </style>

  <g clip-path="url(#${idPrefix}-clip)">
    ${renderChassisFill(idPrefix, W, H)}
    ${renderHeaderBar(W, '02', 'CONTRIBUTION TOPOLOGY', `SYNCED ${data.syncedLabel}`, theme)}
    ${legendSvg}
    ${plinthSvg}
    <g>${deckGridLines.join('')}</g>
    <g>${minorBevelTicks.join('')}${monthMarkers.join('')}${weekdayLabels.join('')}</g>
    ${zRulerSvg}

    <!-- Per-Tower Ambient Occlusion Contact Shadows (Deck Plane) -->
    <g>${aoShadowParts.join('')}</g>

    <!-- 3D Isometric Contribution Voxels (Strict Back-to-Front Painter's Order) -->
    <g>${voxelParts.join('')}</g>

    <!-- Surgical Architectural Tungsten Telemetry Needles and Callouts -->
    ${peakCalloutSvg}
    ${todayCalloutSvg}
    <g>${needleNodes.join('')}</g>

    ${kpiBarSvg}
  </g>

  ${renderChassisFrame(idPrefix, W, H, RX, theme)}
</svg>
`;

  validateSvg(svg, `contrib-city-${mode}.svg`);
  return svg;
}

// ============================================================================
// Direct CLI Runner
// ============================================================================

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  const data = await fetchGitHubStudioData();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const dark of [true, false]) {
    const mode = dark ? 'dark' : 'light';
    const outPath = path.join(OUT_DIR, `contrib-city-${mode}.svg`);
    const svg = renderContribCitySvg(data, dark);
    fs.writeFileSync(outPath, svg, 'utf8');
    const kb = (Buffer.byteLength(svg, 'utf8') / 1024).toFixed(1);
    console.log(`[OK] ${path.relative(REPO_ROOT, outPath)} (${kb} KB)`);
  }
}
