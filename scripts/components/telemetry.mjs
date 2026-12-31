#!/usr/bin/env node
/**
 * 03 // LIVE TELEMETRY — Leica / Braun Precision Studio Instrument
 * Dimensions: 1200 x 268 (rx="14")
 * Columns: Col 1 (400px Language Dial) | Col 2 (390px Engineering Vitals) | Col 3 (410px Mission Log)
 *
 * Exports:
 *   - renderTelemetrySvg(data, dark = true)
 *
 * Direct CLI execution writes and strictly validates:
 *   - assets/generated/telemetry-dark.svg
 *   - assets/generated/telemetry-light.svg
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
  formatBytes,
  formatNumber,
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

function safeTruncate(text, maxLen) {
  const s = String(text || '');
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1)}…`;
}

/**
 * Render `03 // LIVE TELEMETRY` (`1200 x 268`) SVG from live GitHub analytics data.
 *
 * @param {object} data - Output of `fetchGitHubStudioData()` or `computeStudioAnalytics()`
 * @param {boolean} [dark=true]
 * @returns {string} Validated SVG document
 */
export function renderTelemetrySvg(data, dark = true) {
  const theme = getTheme(dark);
  const mode = theme.mode;
  const idPrefix = `tel-${mode}`;
  const W = 1200;
  const H = 268;
  const RX = 14;
  const username = data.username || 'jayanthlanka22-art';

  // Exact 3-column architectural division: 400px | 390px | 410px
  const col1End = 400;
  const col2End = 790;

  // Calibrated tungsten-to-titanium 5-stop language spectrum
  const langSpectrum = theme.isDark
    ? ['#FF6A1A', '#CBD5E1', '#B86A3C', '#64748B', '#3F4554']
    : ['#E8540D', '#334155', '#B86A3C', '#64748B', '#94A3B8'];

  const vitalTungstenFrom = theme.isDark ? '#7C3414' : '#F3B28F';
  const vitalTungstenTo = theme.accent;
  const vitalTungstenCap = theme.isDark ? theme.accentPeak : theme.accentDeep;
  const vitalMetalFrom = theme.isDark ? '#3A4150' : '#CBD5E1';
  const vitalMetalTo = theme.isDark ? '#CBD5E1' : '#334155';
  const vitalMetalCap = theme.accent;
  const trackTickColor = theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(14,16,20,0.12)';
  const donutRingBg = theme.isDark ? '#161921' : '#ECEEF2';
  const outerMajorTick = theme.isDark ? '#646D80' : '#8591A4';
  const outerMinorTick = theme.isDark ? '#323846' : '#CBD2DE';
  const innerMicroTick = theme.isDark ? '#3A4150' : '#CBD5E1';

  // -------------------------------------------------------------------------
  // COL 1 (0..400): Leica / Braun Calibrated Language Spectrum Dial
  // -------------------------------------------------------------------------
  const dcx = 96;
  const dcy = 159;
  const donutR = 45.5;
  const circumference = 2 * Math.PI * donutR;

  const langs =
    data.topLanguages && data.topLanguages.length > 0
      ? data.topLanguages
      : [{ name: 'Code', bytes: 1, pct: 100 }];

  const gapPx = langs.length > 1 ? 2.4 : 0;
  const usableCirc = Math.max(20, circumference - gapPx * langs.length);
  const sumPct = langs.reduce((s, l) => s + l.pct, 0) || 100;
  const rawArcs = langs.map((l) => (l.pct / sumPct) * usableCirc);

  const minArc = 4.2;
  let deficit = 0;
  const arcs = rawArcs.map((a) => {
    if (a < minArc) {
      deficit += minArc - a;
      return minArc;
    }
    return a;
  });
  if (deficit > 0 && arcs[0] > deficit + minArc) {
    arcs[0] -= deficit;
  }

  let runningOffset = 0;
  const donutSegments = langs
    .map((l, i) => {
      const len = arcs[i];
      const color = langSpectrum[i] || langSpectrum[langSpectrum.length - 1];
      const seg = `<circle cx="${dcx}" cy="${dcy}" r="${donutR}" fill="none" stroke="${color}" stroke-width="9.5" stroke-dasharray="${f2(len)} ${f2(circumference - len)}" stroke-dashoffset="${f2(-runningOffset)}" transform="rotate(-90 ${dcx} ${dcy})"/>`;
      runningOffset += len + gapPx;
      return seg;
    })
    .join('\n      ');

  // 36 crisp radial outer degree ticks (every 10°; every 30° longer & brighter; 12-o'clock tungsten index)
  const outerDegreeTicks = [];
  for (let i = 0; i < 36; i++) {
    const deg = i * 10 - 90;
    const rad = (deg * Math.PI) / 180;
    const isTopIndex = i === 0;
    const isMajor = i % 3 === 0; // Every 30°
    const isCardinal = i % 9 === 0; // 0°, 90°, 180°, 270°

    const rInner = isCardinal ? 54.5 : isMajor ? 55.5 : 56.8;
    const rOuter = isCardinal ? 63.0 : isMajor ? 62.0 : 60.2;
    const stroke = isTopIndex
      ? theme.accent
      : isMajor
      ? outerMajorTick
      : outerMinorTick;
    const sw = isTopIndex ? '1.5' : isMajor ? '1.15' : '0.75';

    outerDegreeTicks.push(
      `<line x1="${f1(dcx + Math.cos(rad) * rInner)}" y1="${f1(dcy + Math.sin(rad) * rInner)}" x2="${f1(dcx + Math.cos(rad) * rOuter)}" y2="${f1(dcy + Math.sin(rad) * rOuter)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>`
    );
  }

  // 24 subtle inner micrometer ticks framing the center numeric readout with airy clearance
  const innerTicks = [];
  for (let i = 0; i < 24; i++) {
    const ang = (i * 15 * Math.PI) / 180;
    const r1 = 34.4;
    const r2 = i % 3 === 0 ? 37.6 : 36.2;
    innerTicks.push(
      `<line x1="${f1(dcx + Math.cos(ang) * r1)}" y1="${f1(dcy + Math.sin(ang) * r1)}" x2="${f1(dcx + Math.cos(ang) * r2)}" y2="${f1(dcy + Math.sin(ang) * r2)}" stroke="${innerMicroTick}" stroke-width="${i % 3 === 0 ? '0.95' : '0.6'}"/>`
    );
  }

  const primaryLang = langs[0];

  // Tabular top-5 language legend (x = 176..378, width = 202px)
  const langX = 176;
  const langRight = col1End - 22; // 378
  const langBarW = langRight - langX; // 202
  const langRows = langs
    .map((l, idx) => {
      const y = 95 + idx * 32;
      const color = langSpectrum[idx] || langSpectrum[langSpectrum.length - 1];
      const fillW = clamp((l.pct / 100) * langBarW, 4.5, langBarW);
      return `
      <g>
        <rect x="${langX}" y="${y - 7.5}" width="6" height="6" rx="1.5" fill="${color}"/>
        <text x="${langX + 12}" y="${y}" fill="${theme.inkPrimary}" font-size="10.8" font-weight="600" font-family="${FONT_DISPLAY}">${escXml(safeTruncate(l.name, 14))}</text>
        <text x="${langRight}" y="${y}" text-anchor="end" fill="${theme.inkSecondary}" font-size="9.9" font-weight="700" font-variant-numeric="tabular-nums" font-family="${FONT_MONO}">${l.pct.toFixed(1)}%</text>
        <rect x="${langX}" y="${y + 6.5}" width="${langBarW}" height="2.8" rx="1.4" fill="${theme.wellBg}"/>
        <rect x="${langX}" y="${y + 6.5}" width="${f1(fillW)}" height="2.8" rx="1.4" fill="${color}"/>
      </g>`;
    })
    .join('');

  // -------------------------------------------------------------------------
  // COL 2 (400..790): Engineering Vitals (Calibrated Horizontal Meter Bars)
  // -------------------------------------------------------------------------
  const vitalsX = col1End + 22; // 422
  const vitalsRight = col2End - 22; // 768
  const vitalsBarW = vitalsRight - vitalsX; // 346

  const vitals = [
    {
      label: 'YEARLY CONTRIBUTIONS',
      value: formatNumber(data.totalContributions),
      detail: `${data.totalCommits} COMMITS`,
      pct: clamp((Math.log10((data.totalContributions || 0) + 10) / Math.log10(350)) * 88, 22, 95),
      isTungsten: true,
    },
    {
      label: 'PUBLIC REPOSITORIES',
      value: formatNumber(data.publicRepoCount),
      detail: `${data.languageCount} LANGS`,
      pct: clamp(((data.publicRepoCount || 0) / 16) * 100, 24, 94),
      isTungsten: false,
    },
    {
      label: 'ACTIVE BUILD DAYS',
      value: `${data.activeDays} DAYS`,
      detail: `${(data.avgPerActiveDay || 0).toFixed(1)}/DAY`,
      pct: clamp(((data.activeDays || 0) / 90) * 100 + 18, 22, 95),
      isTungsten: false,
    },
    {
      label: 'PEAK DAILY OUTPUT',
      value: `${data.peakDay?.count || 0} MAX`,
      detail: `${data.longestStreak}D STREAK`,
      pct: clamp(((data.peakDay?.count || 0) / 20) * 100, 22, 95),
      isTungsten: true,
    },
  ];

  const vitalsSvg = vitals
    .map((v, idx) => {
      const y = 95 + idx * 38.5;
      const fillW = (v.pct / 100) * vitalsBarW;
      const gradId = v.isTungsten ? `${idPrefix}-bar-tungsten` : `${idPrefix}-bar-titanium`;
      const capColor = v.isTungsten ? vitalTungstenCap : vitalMetalCap;
      const barY = y + 9;
      const ticks = [0.25, 0.5, 0.75]
        .map((f) => {
          const tx = vitalsX + vitalsBarW * f;
          const isMid = f === 0.5;
          return `<line x1="${f1(tx)}" y1="${barY}" x2="${f1(tx)}" y2="${barY + 6.4}" stroke="${trackTickColor}" stroke-width="${isMid ? '1.0' : '0.75'}"/>`;
        })
        .join('');

      return `
      <g>
        <text x="${vitalsX}" y="${y}" fill="${theme.inkMuted}" font-size="8.4" font-weight="700" letter-spacing="0.95" font-family="${FONT_MONO}">${escXml(v.label)}</text>
        <text x="${vitalsRight}" y="${y}" text-anchor="end" fill="${theme.inkPrimary}" font-size="11.0" font-weight="700" font-variant-numeric="tabular-nums" font-family="${FONT_MONO}">${escXml(v.value)}<tspan fill="${theme.inkMuted}" font-size="8.7" font-weight="600"> · ${escXml(v.detail)}</tspan></text>
        <rect x="${vitalsX}" y="${barY}" width="${vitalsBarW}" height="6.4" rx="3.2" fill="${theme.wellBg}"/>
        ${ticks}
        <rect x="${vitalsX}" y="${barY}" width="${f1(fillW)}" height="6.4" rx="3.2" fill="url(#${gradId})"/>
        <rect x="${f1(vitalsX + fillW - 3.0)}" y="${f1(barY + 0.8)}" width="2.4" height="4.8" rx="1" fill="${capColor}" opacity="0.94"/>
      </g>`;
    })
    .join('');

  // Bottom calibrated 0% · 50% · 100% scale ruler anchored under Col 2 bars
  const scaleY = 243;
  const scaleMidX = vitalsX + vitalsBarW / 2;
  const scaleRulerSvg = `
    <g>
      <line x1="${vitalsX}" y1="${scaleY}" x2="${vitalsRight}" y2="${scaleY}" stroke="${theme.hairlineSubtle}" stroke-width="1"/>
      <line x1="${vitalsX}" y1="${scaleY - 3}" x2="${vitalsX}" y2="${scaleY + 2}" stroke="${theme.fiducial}" stroke-width="1"/>
      <line x1="${f1(scaleMidX)}" y1="${scaleY - 3}" x2="${f1(scaleMidX)}" y2="${scaleY + 2}" stroke="${theme.fiducial}" stroke-width="1"/>
      <line x1="${vitalsRight}" y1="${scaleY - 3}" x2="${vitalsRight}" y2="${scaleY + 2}" stroke="${theme.fiducial}" stroke-width="1"/>
      <text x="${vitalsX}" y="${scaleY + 11.5}" fill="${theme.inkMuted}" font-size="7.6" font-weight="700" letter-spacing="0.6" font-family="${FONT_MONO}">0%</text>
      <text x="${f1(scaleMidX)}" y="${scaleY + 11.5}" text-anchor="middle" fill="${theme.inkMuted}" font-size="7.6" font-weight="700" letter-spacing="0.6" font-family="${FONT_MONO}">50%</text>
      <text x="${vitalsRight}" y="${scaleY + 11.5}" text-anchor="end" fill="${theme.inkMuted}" font-size="7.6" font-weight="700" letter-spacing="0.6" font-family="${FONT_MONO}">100%</text>
    </g>`;

  // -------------------------------------------------------------------------
  // COL 3 (790..1200): Smart Mission Log (410px wide — ZERO truncation, ZERO Markdown!)
  // -------------------------------------------------------------------------
  const logX = col2End + 22; // 812
  const logW = W - 28 - logX; // 360

  const missionRows = (data.recentRepos || [])
    .slice(0, 4)
    .map((repo, idx) => {
      const y = 80 + idx * 42;
      const isLead = idx === 0;
      const isToday = repo.pushedLabel === 'TODAY';
      const dotColor = isLead ? theme.accent : theme.titaniumMid;
      const badgeFill = isLead || isToday ? theme.accentSoft : theme.subRow;
      const badgeStroke = isLead || isToday ? theme.accentBorder : theme.hairline;
      const badgeText = isLead || isToday ? theme.accent : theme.inkMuted;
      // Full untruncated repository name (up to 34 chars comfortably fits before lang tag!)
      const displayName = safeTruncate(repo.name, 34);
      const displayLang = safeTruncate(repo.langName || 'Code', 12);

      return `
      <g transform="translate(${logX}, ${y})">
        <rect x="0" y="0" width="${logW}" height="35" rx="6" fill="${theme.surface}" stroke="${theme.hairline}" stroke-width="1"/>
        <line x1="6" y1="1" x2="${logW - 6}" y2="1" stroke="${theme.bevelTop}" stroke-width="0.9"/>
        <circle cx="13.5" cy="17.5" r="${isLead ? '3.1' : '2.5'}" fill="${dotColor}"${isLead ? ' class="tel-live-pulse"' : ''}/>
        <text x="24.5" y="21.2" fill="${theme.inkPrimary}" font-size="11.0" font-weight="600" font-family="${FONT_DISPLAY}">${escXml(displayName)}</text>
        <text x="285" y="20.8" text-anchor="end" fill="${theme.inkSecondary}" font-size="8.9" font-weight="600" font-family="${FONT_MONO}">${escXml(displayLang)}</text>
        <rect x="293" y="8.5" width="59" height="18" rx="4" fill="${badgeFill}" stroke="${badgeStroke}" stroke-width="1"/>
        <text x="322.5" y="20.3" text-anchor="middle" fill="${badgeText}" font-size="8.1" font-weight="700" letter-spacing="0.45" font-family="${FONT_MONO}">${escXml(repo.pushedLabel)}</text>
      </g>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="03 Live Telemetry and Language Spectrum for ${escXml(username)}">
  <defs>
    ${renderChassisDefs(idPrefix, W, H, RX, theme, { spotCx: 600, spotCy: 122, spotR: 640 })}
    <linearGradient id="${idPrefix}-bar-tungsten" gradientUnits="userSpaceOnUse" x1="${vitalsX}" y1="0" x2="${vitalsRight}" y2="0">
      <stop offset="0%" stop-color="${vitalTungstenFrom}"/>
      <stop offset="100%" stop-color="${vitalTungstenTo}"/>
    </linearGradient>
    <linearGradient id="${idPrefix}-bar-titanium" gradientUnits="userSpaceOnUse" x1="${vitalsX}" y1="0" x2="${vitalsRight}" y2="0">
      <stop offset="0%" stop-color="${vitalMetalFrom}"/>
      <stop offset="100%" stop-color="${vitalMetalTo}"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes telSpinDial {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes telLivePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.34; }
    }
    .tel-dial-spin { transform-origin: ${dcx}px ${dcy}px; animation: telSpinDial 52s linear infinite; }
    .tel-live-pulse { animation: telLivePulse 2.4s ease-in-out infinite; }
  </style>

  <g clip-path="url(#${idPrefix}-clip)">
    ${renderChassisFill(idPrefix, W, H)}
    ${renderHeaderBar(W, '03', 'LIVE TELEMETRY', 'GRAPHQL · LIVE SYNC', theme)}

    <!-- 1px Vertical Architectural Column Hairlines (400px | 390px | 410px) -->
    <line x1="${col1End}" y1="40" x2="${col1End}" y2="${H - 1}" stroke="${theme.hairline}" stroke-width="1"/>
    <line x1="${col2End}" y1="40" x2="${col2End}" y2="${H - 1}" stroke="${theme.hairline}" stroke-width="1"/>

    <!-- Column 1 (400px): Leica / Braun Language Spectrum Dial -->
    <g>
      <text x="26" y="63" fill="${theme.inkMuted}" font-size="8.9" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">LANGUAGE SPECTRUM</text>
      <text x="${langRight}" y="63" text-anchor="end" fill="${theme.inkMuted}" font-size="8.5" font-weight="600" letter-spacing="0.65" font-family="${FONT_MONO}">${escXml(formatBytes(data.totalLangBytes))} INDEXED</text>

      <!-- Rotating Compass Hairline + 36 Radial Outer Degree Ticks -->
      <circle cx="${dcx}" cy="${dcy}" r="66.0" fill="none" stroke="${theme.fiducial}" stroke-opacity="0.52" stroke-width="0.9" stroke-dasharray="1.5 6.5" class="tel-dial-spin"/>
      <g>${outerDegreeTicks.join('')}</g>

      <!-- 5-Stop Segmented Donut Spectrum -->
      <circle cx="${dcx}" cy="${dcy}" r="${donutR}" fill="none" stroke="${donutRingBg}" stroke-width="9.5"/>
      <g>
      ${donutSegments}
      </g>
      <circle cx="${dcx}" cy="${dcy}" r="33.0" fill="${theme.chassisBg}"/>
      <g>${innerTicks.join('')}</g>
      <text x="${dcx}" y="${dcy - 0.5}" text-anchor="middle" fill="${theme.inkPrimary}" font-size="16.4" font-weight="800" letter-spacing="-0.3" font-variant-numeric="tabular-nums" font-family="${FONT_DISPLAY}">${primaryLang.pct.toFixed(1)}%</text>
      <text x="${dcx}" y="${dcy + 12.2}" text-anchor="middle" fill="${theme.accent}" font-size="7.5" font-weight="700" letter-spacing="0.85" font-family="${FONT_MONO}">${escXml(safeTruncate(primaryLang.name.toUpperCase(), 11))}</text>

      <!-- Tabular Top-5 Legend -->
      ${langRows}
    </g>

    <!-- Column 2 (390px): Engineering Vitals -->
    <g>
      <text x="${vitalsX}" y="63" fill="${theme.inkMuted}" font-size="8.9" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">ENGINEERING VITALS</text>
      <text x="${vitalsRight}" y="63" text-anchor="end" fill="${theme.inkMuted}" font-size="8.5" font-weight="600" letter-spacing="0.65" font-family="${FONT_MONO}">52W WINDOW</text>
      ${vitalsSvg}
      ${scaleRulerSvg}
    </g>

    <!-- Column 3 (410px): Smart Mission Log -->
    <g>
      <text x="${logX}" y="63" fill="${theme.inkMuted}" font-size="8.9" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">RECENT MISSION LOG</text>
      <text x="${W - 28}" y="63" text-anchor="end" fill="${theme.inkMuted}" font-size="8.5" font-weight="600" letter-spacing="0.65" font-family="${FONT_MONO}">ACTIVE CODE REPOS</text>
      ${missionRows}
    </g>
  </g>

  ${renderChassisFrame(idPrefix, W, H, RX, theme)}
</svg>
`;

  validateSvg(svg, `telemetry-${mode}.svg`);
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
    const outPath = path.join(OUT_DIR, `telemetry-${mode}.svg`);
    const svg = renderTelemetrySvg(data, dark);
    fs.writeFileSync(outPath, svg, 'utf8');
    const kb = (Buffer.byteLength(svg, 'utf8') / 1024).toFixed(1);
    console.log(`[OK] ${path.relative(REPO_ROOT, outPath)} (${kb} KB)`);
  }
}
