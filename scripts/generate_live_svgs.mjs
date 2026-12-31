#!/usr/bin/env node
/**
 * Live 3D Data Visualization & Telemetry SVG Generator
 * Repository: jayanthlanka22-art/jayanthlanka22-art
 *
 * Zero external npm dependencies (uses built-in Node 20+/26 fetch + fs + child_process).
 * Auth resolution:
 *   1. GitHub Actions / CI: uses process.env.GITHUB_TOKEN (or GH_TOKEN) via GraphQL + REST fetch.
 *   2. Local execution: falls back cleanly to GitHub CLI (`gh.cmd` / `gh`) via stdin JSON.
 * Never logs or exposes any auth token.
 *
 * Outputs in assets/generated/:
 *   - contrib-city-dark.svg & contrib-city-light.svg (1200 x 370)
 *   - telemetry-dark.svg & telemetry-light.svg       (1200 x 268)
 *   - snake-dark.svg & snake-light.svg               (1200 x 172, seeded only if absent;
 *                                                     overwritten by Platane/snk in Actions)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(REPO_ROOT, 'assets', 'generated');
const USERNAME = process.env.GITHUB_USERNAME || 'jayanthlanka22-art';

const GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          firstDay
          contributionDays {
            date
            contributionCount
            weekday
          }
        }
      }
    }
    repositories(
      first: 50
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        pushedAt
        updatedAt
        stargazerCount
        forkCount
        primaryLanguage {
          name
          color
        }
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

// ---------------------------------------------------------------------------
// Utility Helpers & Strict XML Escaping / Validation
// ---------------------------------------------------------------------------

function escXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function f1(n) {
  return Number(n).toFixed(1);
}

function f2(n) {
  return Number(n).toFixed(2);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function formatUtcTimestamp(date) {
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

const SHORT_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatShortDate(isoDateStr) {
  if (!isoDateStr || isoDateStr.length < 10) return 'N/A';
  const m = parseInt(isoDateStr.slice(5, 7), 10);
  const d = isoDateStr.slice(8, 10);
  return `${SHORT_MONTHS[(m - 1) % 12] || 'UNK'} ${d}`;
}

function formatRelativePush(pushedAtIso, nowDate) {
  if (!pushedAtIso) return 'ACTIVE';
  const pushed = new Date(pushedAtIso);
  if (Number.isNaN(pushed.getTime())) return 'ACTIVE';
  const diffMs = nowDate.getTime() - pushed.getTime();
  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays <= 0) return 'TODAY';
  if (diffDays === 1) return '1D AGO';
  if (diffDays <= 21) return `${diffDays}D AGO`;
  return formatShortDate(pushedAtIso);
}

function truncateText(text, maxLen) {
  const s = String(text || '');
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1)}…`;
}

/**
 * Built-in strict XML & GitHub SVG safety validation.
 * Rejects <script>, <foreignObject>, unescaped &, unbalanced tags, or external http links.
 */
function validateSvgXml(svg, label) {
  const errors = [];
  if (!svg.trim().startsWith('<svg ') || !svg.trim().endsWith('</svg>')) {
    errors.push('Root element must start with <svg and end with </svg>');
  }
  if (/<script[\s>]/i.test(svg)) {
    errors.push('Forbidden <script> element detected');
  }
  if (/<foreignObject[\s>]/i.test(svg)) {
    errors.push('Forbidden <foreignObject> element detected');
  }
  if (/@import\s+url|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg)) {
    errors.push('Forbidden external URL reference detected');
  }
  // Check for bare unescaped ampersands
  const bareAmp = svg.match(/&(?!amp;|lt;|gt;|quot;|apos;|#[0-9]+;|#x[0-9a-fA-F]+;)/g);
  if (bareAmp) {
    errors.push(`Found ${bareAmp.length} unescaped '&' character(s)`);
  }
  // Strip comments and check balanced XML tag stack
  const stripped = svg.replace(/<!--[\s\S]*?-->/g, '');
  const tagRe = /<\/?([A-Za-z_][\w:.-]*)(?:\s+(?:[^"'<>]|"[^"]*"|'[^']*')*)?>/g;
  const stack = [];
  let match;
  while ((match = tagRe.exec(stripped)) !== null) {
    const full = match[0];
    const tagName = match[1];
    const selfClosing = full.endsWith('/>');
    if (full.startsWith('</')) {
      const top = stack.pop();
      if (top !== tagName) {
        errors.push(`Mismatched closing tag </${tagName}> (expected </${top || 'NONE'}>)`);
        break;
      }
    } else if (!selfClosing) {
      stack.push(tagName);
    }
  }
  if (stack.length > 0) {
    errors.push(`Unclosed XML tags remaining: ${stack.join(', ')}`);
  }
  if (errors.length > 0) {
    throw new Error(`XML validation failed for ${label}:\n  - ${errors.join('\n  - ')}`);
  }
}

// ---------------------------------------------------------------------------
// GitHub Data Fetching (GITHUB_TOKEN fetch OR local gh.cmd/gh fallback)
// ---------------------------------------------------------------------------

function resolveLocalGhCommand() {
  if (process.platform === 'win32') {
    const pluginGh = 'C:\\Users\\jayan\\.gemini\\config\\plugins\\github\\skills\\github\\scripts\\gh.cmd';
    if (fs.existsSync(pluginGh)) return pluginGh;
  }
  return 'gh';
}

function runGhCli(args, stdinInput = undefined) {
  const ghBin = resolveLocalGhCommand();
  const opts = {
    encoding: 'utf8',
    maxBuffer: 12 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  };
  if (stdinInput !== undefined) opts.input = stdinInput;

  if (process.platform === 'win32' && ghBin.toLowerCase().endsWith('.cmd')) {
    const comspec = process.env.ComSpec || 'cmd.exe';
    return execFileSync(comspec, ['/d', '/s', '/c', ghBin, ...args], opts);
  }
  return execFileSync(ghBin, args, opts);
}

async function fetchGitHubLiveData(login) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  let gqlData = null;
  let restRepos = null;
  let authSource = '';

  if (token) {
    authSource = 'GITHUB_TOKEN (fetch)';
    const gqlResp = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'jayanthlanka22-art-profile-studio',
      },
      body: JSON.stringify({
        query: GRAPHQL_QUERY,
        variables: { login },
      }),
    });
    if (!gqlResp.ok) {
      throw new Error(`GitHub GraphQL HTTP ${gqlResp.status}: ${await gqlResp.text()}`);
    }
    const gqlJson = await gqlResp.json();
    if (gqlJson.errors && gqlJson.errors.length) {
      throw new Error(`GitHub GraphQL errors: ${JSON.stringify(gqlJson.errors)}`);
    }
    gqlData = gqlJson.data?.user;

    // Cross-check public repositories via REST endpoint as well
    try {
      const restResp = await fetch(
        `https://api.github.com/users/${encodeURIComponent(login)}/repos?per_page=100&type=owner&sort=pushed`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'jayanthlanka22-art-profile-studio',
          },
        }
      );
      if (restResp.ok) {
        restRepos = await restResp.json();
      }
    } catch {
      // GraphQL repository list is already complete; REST is supplementary
    }
  } else {
    authSource = 'gh CLI fallback';
    const payload = JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login },
    });
    const rawGql = runGhCli(['api', 'graphql', '--input', '-'], payload);
    const gqlJson = JSON.parse(rawGql);
    if (gqlJson.errors && gqlJson.errors.length) {
      throw new Error(`gh api graphql errors: ${JSON.stringify(gqlJson.errors)}`);
    }
    gqlData = gqlJson.data?.user;

    try {
      const rawRest = runGhCli([
        'api',
        `users/${login}/repos?per_page=100&type=owner&sort=pushed`,
      ]);
      restRepos = JSON.parse(rawRest);
    } catch {
      // Non-fatal; GraphQL repos already fetched
    }
  }

  if (!gqlData) {
    throw new Error(`No GitHub user data returned for "${login}"`);
  }

  return { user: gqlData, restRepos: Array.isArray(restRepos) ? restRepos : [], authSource };
}

// ---------------------------------------------------------------------------
// Real Analytics & Language Aggregation
// ---------------------------------------------------------------------------

function computeAnalytics(user, restRepos, nowDate) {
  const cc = user.contributionsCollection;
  const calendar = cc.contributionCalendar;
  const weeks = calendar.weeks || [];

  const flatDays = [];
  weeks.forEach((week, col) => {
    (week.contributionDays || []).forEach((day) => {
      flatDays.push({
        date: day.date,
        count: Number(day.contributionCount || 0),
        weekday: Number(day.weekday || 0),
        col,
      });
    });
  });

  const totalContributions = Number(calendar.totalContributions || 0);
  const totalCommits = Number(cc.totalCommitContributions || 0);
  const totalPRs = Number(cc.totalPullRequestContributions || 0);
  const totalIssues = Number(cc.totalIssueContributions || 0);
  const totalReposCreated = Number(cc.totalRepositoryContributions || 0);
  const restrictedContributions = Number(cc.restrictedContributionsCount || 0);

  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;
  let peakDay = { date: flatDays[flatDays.length - 1]?.date || '', count: 0, col: 0, weekday: 0 };

  for (const d of flatDays) {
    if (d.count > 0) {
      activeDays += 1;
      run += 1;
      if (run > longestStreak) longestStreak = run;
      if (d.count >= peakDay.count) {
        peakDay = d;
      }
    } else {
      run = 0;
    }
  }

  // Current streak: count backwards from today (if today is 0, allow active streak through yesterday)
  let currentStreak = 0;
  let streakIdx = flatDays.length - 1;
  let streakLastDate = flatDays[streakIdx]?.date || '';
  if (streakIdx >= 0 && flatDays[streakIdx].count === 0) {
    streakIdx -= 1;
    streakLastDate = flatDays[streakIdx]?.date || '';
  }
  while (streakIdx >= 0 && flatDays[streakIdx].count > 0) {
    currentStreak += 1;
    streakIdx -= 1;
  }

  const avgPerActiveDay = activeDays > 0 ? totalContributions / activeDays : 0;

  // Aggregate real public repository language bytes
  const gqlRepos = user.repositories?.nodes || [];
  const langMap = new Map();
  let totalLangBytes = 0;

  for (const repo of gqlRepos) {
    const edges = repo.languages?.edges || [];
    for (const edge of edges) {
      const name = edge.node?.name;
      const size = Number(edge.size || 0);
      if (!name || size <= 0) continue;
      totalLangBytes += size;
      const prev = langMap.get(name);
      if (prev) {
        prev.bytes += size;
      } else {
        langMap.set(name, {
          name,
          bytes: size,
          color: edge.node?.color || '#A855F7',
        });
      }
    }
  }

  const languagesSorted = [...langMap.values()]
    .sort((a, b) => b.bytes - a.bytes)
    .map((l) => ({
      ...l,
      pct: totalLangBytes > 0 ? (l.bytes / totalLangBytes) * 100 : 0,
    }));

  const topLanguages = languagesSorted.slice(0, 5);

  // Public non-fork repos count (prefer GraphQL totalCount, fall back to REST non-forks)
  const nonForkRestCount = restRepos.filter((r) => !r.fork && !r.private).length;
  const publicRepoCount = Math.max(Number(user.repositories?.totalCount || 0), nonForkRestCount);

  // Top 4 most recently pushed public project repos (exclude profile meta-repo unless < 4)
  const sortedRepos = [...gqlRepos].sort(
    (a, b) => new Date(b.pushedAt || 0).getTime() - new Date(a.pushedAt || 0).getTime()
  );
  const projectRepos = sortedRepos.filter(
    (r) => r.name.toLowerCase() !== USERNAME.toLowerCase()
  );
  const recentRepos = (projectRepos.length >= 4 ? projectRepos : sortedRepos)
    .slice(0, 4)
    .map((r) => ({
      name: r.name,
      pushedAt: r.pushedAt,
      pushedLabel: formatRelativePush(r.pushedAt, nowDate),
      stars: Number(r.stargazerCount || 0),
      langName: r.primaryLanguage?.name || 'Docs',
      langColor: r.primaryLanguage?.color || '#A855F7',
    }));

  return {
    weeks,
    flatDays,
    totalContributions,
    totalCommits,
    totalPRs,
    totalIssues,
    totalReposCreated,
    restrictedContributions,
    activeDays,
    avgPerActiveDay,
    currentStreak,
    streakLastDate,
    longestStreak,
    peakDay,
    publicRepoCount,
    totalLangBytes,
    languageCount: languagesSorted.length,
    topLanguages,
    recentRepos,
    syncedLabel: formatUtcTimestamp(nowDate),
    todayDate: flatDays[flatDays.length - 1]?.date || nowDate.toISOString().slice(0, 10),
  };
}

// ---------------------------------------------------------------------------
// Palette & Language Accent Calibration (High Contrast in Dark & Light)
// ---------------------------------------------------------------------------

function calibrateLangColor(name, rawColor, mode) {
  const key = (name || '').toLowerCase();
  if (mode === 'dark') {
    if (key === 'typescript') return '#38BDF8';
    if (key === 'java') return '#F59E0B';
    if (key === 'javascript') return '#FACC15';
    if (key === 'css') return '#C084FC';
    if (key === 'html') return '#FB7185';
    if (key === 'kotlin') return '#A855F7';
    if (key === 'python') return '#60A5FA';
    if (key === 'docs') return '#A78BFA';
    return rawColor || '#A855F7';
  }
  if (key === 'typescript') return '#0284C7';
  if (key === 'java') return '#D97706';
  if (key === 'javascript') return '#CA8A04';
  if (key === 'css') return '#7C3AED';
  if (key === 'html') return '#E11D48';
  if (key === 'kotlin') return '#7E22CE';
  if (key === 'python') return '#2563EB';
  if (key === 'docs') return '#6D28D9';
  return rawColor || '#7C3AED';
}

function getContributionTier(count, peakCount) {
  if (count <= 0) return 0;
  const peak = Math.max(peakCount, 10);
  if (count >= Math.max(10, Math.ceil(peak * 0.68))) return 4;
  if (count >= Math.max(5, Math.ceil(peak * 0.36))) return 3;
  if (count >= 2) return 2;
  return 1;
}

const CITY_PALETTES = {
  dark: {
    bgStops: ['#080811', '#120B24', '#081322'],
    borderStops: ['#FF6B35', '#A855F7', '#22D3EE'],
    orbEmber: ['#FF5E3A', 0.24],
    orbViolet: ['#8B5CF6', 0.24],
    orbCyan: ['#06B6D4', 0.20],
    divider: 'rgba(148,163,184,0.14)',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    pillBg: 'rgba(255,255,255,0.055)',
    pillStroke: 'rgba(255,255,255,0.13)',
    cardBg: 'rgba(15,17,34,0.78)',
    cardStroke: 'rgba(255,255,255,0.11)',
    plinthTop: '#101225',
    plinthLeft: '#0B0D1C',
    plinthRight: '#070812',
    plinthGrid: 'rgba(167,139,250,0.13)',
    plinthEdge: 'rgba(139,92,246,0.42)',
    monthText: '#818CF8',
    beaconCore: '#A5F3FC',
    beaconGlow: '#22D3EE',
    calloutBg: 'rgba(10,12,26,0.92)',
    calloutStroke: '#22D3EE',
    calloutText: '#ECFEFF',
    liveDot: '#22D3EE',
    syncDot: '#34D399',
    starColor: '#C4B5FD',
    tiers: [
      { top: '#1A1E36', left: '#12152A', right: '#0B0D1B', edge: 'rgba(148,163,184,0.14)' }, // 0
      { top: '#B488FF', left: '#7C3AED', right: '#4C1D95', edge: 'rgba(221,214,254,0.45)' }, // 1
      { top: '#F472B6', left: '#DB2777', right: '#831843', edge: 'rgba(251,207,232,0.52)' }, // 2
      { top: '#FFB703', left: '#F97316', right: '#9A3412', edge: 'rgba(254,240,138,0.62)' }, // 3
      { top: '#A5F3FC', left: '#06B6D4', right: '#0E7490', edge: 'rgba(255,255,255,0.82)' }, // 4
    ],
    windowColor: 'rgba(255,255,255,0.55)',
    cardAccents: ['#FF7A18', '#22D3EE', '#F43F5E', '#A855F7'],
  },
  light: {
    bgStops: ['#FAF9FF', '#F0ECFF', '#EAF5FF'],
    borderStops: ['#EA580C', '#7C3AED', '#0284C7'],
    orbEmber: ['#FF5E3A', 0.14],
    orbViolet: ['#8B5CF6', 0.14],
    orbCyan: ['#06B6D4', 0.12],
    divider: 'rgba(15,23,42,0.10)',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#475569',
    pillBg: 'rgba(255,255,255,0.85)',
    pillStroke: 'rgba(15,23,42,0.12)',
    cardBg: 'rgba(255,255,255,0.86)',
    cardStroke: 'rgba(15,23,42,0.10)',
    plinthTop: '#EAE6FA',
    plinthLeft: '#D6D0EE',
    plinthRight: '#C1B8E2',
    plinthGrid: 'rgba(99,102,241,0.14)',
    plinthEdge: 'rgba(124,58,237,0.34)',
    monthText: '#4F46E5',
    beaconCore: '#0284C7',
    beaconGlow: '#38BDF8',
    calloutBg: 'rgba(255,255,255,0.95)',
    calloutStroke: '#0284C7',
    calloutText: '#0C4A6E',
    liveDot: '#0284C7',
    syncDot: '#059669',
    starColor: '#7C3AED',
    tiers: [
      { top: '#DDD8F2', left: '#C8C1E5', right: '#B4ABD8', edge: 'rgba(255,255,255,0.75)' }, // 0
      { top: '#A855F7', left: '#7C3AED', right: '#5B21B6', edge: 'rgba(243,232,255,0.75)' }, // 1
      { top: '#FB7185', left: '#E11D48', right: '#9F1239', edge: 'rgba(255,228,230,0.75)' }, // 2
      { top: '#FB923C', left: '#EA580C', right: '#9A3412', edge: 'rgba(255,237,213,0.82)' }, // 3
      { top: '#22D3EE', left: '#0284C7', right: '#075985', edge: 'rgba(236,254,255,0.90)' }, // 4
    ],
    windowColor: 'rgba(255,255,255,0.70)',
    cardAccents: ['#EA580C', '#0284C7', '#E11D48', '#7C3AED'],
  },
};

// ---------------------------------------------------------------------------
// OUTPUT A: Live 3D Isometric Contribution Skyline (1200 x 370)
// ---------------------------------------------------------------------------

function buildContribCitySvg(stats, mode) {
  const P = CITY_PALETTES[mode];
  const W_CANVAS = 1200;
  const H_CANVAS = 370;
  const weeks = stats.weeks;
  const numWeeks = Math.max(weeks.length, 1);

  // Orthographic axonometric basis vectors engineered for full 53x7 clarity in 1200x370
  // Both vx.y > 0 and vy.y > 0 => nested loop (col 0..W-1, row 0..6) is exact painter's order!
  const vx = { x: 17.4, y: 1.30 };
  const vy = { x: -8.9, y: 6.65 };
  const fillRatio = 0.78;
  const ux = { x: vx.x * fillRatio, y: vx.y * fillRatio };
  const uy = { x: vy.x * fillRatio, y: vy.y * fillRatio };

  // Compute exact horizontal centering of the 3D plinth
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
  const originX = (W_CANVAS - (minRawX + maxRawX)) / 2;
  const originY = 152.0;

  const iso = (col, row, h = 0) => ({
    x: originX + col * vx.x + row * vy.x,
    y: originY + col * vx.y + row * vy.y - h,
  });

  // 3D Beveled Base Platform (Architectural Plinth)
  const plinthDepth = 10.5;
  const pt0 = iso(padBackCol, padBackRow, -1.5);
  const pt1 = iso(padFrontCol, padBackRow, -1.5);
  const pt2 = iso(padFrontCol, padFrontRow, -1.5);
  const pt3 = iso(padBackCol, padFrontRow, -1.5);

  const plinthSvg = `
    <!-- 3D Architectural Plinth Base -->
    <g>
      <polygon points="${f1(pt3.x)},${f1(pt3.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)} ${f1(pt3.x)},${f1(pt3.y + plinthDepth)}" fill="${P.plinthLeft}" stroke="${P.plinthEdge}" stroke-width="0.7"/>
      <polygon points="${f1(pt2.x)},${f1(pt2.y)} ${f1(pt1.x)},${f1(pt1.y)} ${f1(pt1.x)},${f1(pt1.y + plinthDepth)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)}" fill="${P.plinthRight}" stroke="${P.plinthEdge}" stroke-width="0.7"/>
      <polygon points="${f1(pt0.x)},${f1(pt0.y)} ${f1(pt1.x)},${f1(pt1.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt3.x)},${f1(pt3.y)}" fill="${P.plinthTop}" stroke="${P.plinthEdge}" stroke-width="1"/>
      <polyline points="${f1(pt3.x)},${f1(pt3.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt1.x)},${f1(pt1.y)}" fill="none" stroke="url(#cc-rim)" stroke-width="1.6" stroke-opacity="0.88"/>
      <polyline points="${f1(pt3.x)},${f1(pt3.y + plinthDepth)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)} ${f1(pt1.x)},${f1(pt1.y + plinthDepth)}" fill="none" stroke="url(#cc-rim)" stroke-width="1.0" stroke-opacity="0.45"/>
    </g>`;

  // Subtle etched isometric grid lines on the plinth deck
  const deckGridLines = [];
  for (let c = 0; c <= numWeeks; c += 4) {
    const a = iso(c - 0.12, padBackRow + 0.15, -1.4);
    const b = iso(c - 0.12, padFrontRow - 0.15, -1.4);
    deckGridLines.push(
      `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${P.plinthGrid}" stroke-width="0.75"/>`
    );
  }
  for (let r = 0; r <= 7; r += 1) {
    const a = iso(padBackCol + 0.25, r - 0.12, -1.4);
    const b = iso(padFrontCol - 0.25, r - 0.12, -1.4);
    deckGridLines.push(
      `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${P.plinthGrid}" stroke-width="0.65"/>`
    );
  }

  // Month axis labels neatly aligned along the front-bottom isometric bevel (ZERO occlusion!)
  const axisAngleDeg = (Math.atan2(vx.y, vx.x) * 180) / Math.PI;
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelCol = -10;
  weeks.forEach((week, col) => {
    const firstDate = week.firstDay || week.contributionDays?.[0]?.date;
    if (!firstDate || firstDate.length < 7) return;
    const m = parseInt(firstDate.slice(5, 7), 10);
    if (m !== lastMonth && col - lastLabelCol >= 3) {
      lastMonth = m;
      lastLabelCol = col;
      const p = iso(col + 0.4, 7.15, -plinthDepth - 6.5);
      monthLabels.push(
        `<text x="${f1(p.x)}" y="${f1(p.y)}" fill="${P.monthText}" fill-opacity="0.78" font-size="8.4" font-weight="700" letter-spacing="0.9" font-family="ui-monospace, Consolas, monospace" transform="rotate(${f2(axisAngleDeg)} ${f1(p.x)} ${f1(p.y)})">${escXml(SHORT_MONTHS[(m - 1) % 12])}</text>`
      );
    }
  });

  // Weekday axis indicators on the left isometric edge (generous left clearance)
  const weekdayLabels = [
    { r: 1, text: 'MON' },
    { r: 3, text: 'WED' },
    { r: 5, text: 'FRI' },
  ].map(({ r, text }) => {
    const p = iso(-2.05, r + 0.55, -2.5);
    return `<text x="${f1(p.x)}" y="${f1(p.y)}" text-anchor="end" fill="${P.textMuted}" fill-opacity="0.78" font-size="7.8" font-weight="700" letter-spacing="0.8" font-family="ui-monospace, Consolas, monospace">${text}</text>`;
  });

  // Project and render ALL 52/53 weeks x 7 days strictly back-to-front!
  const peakCount = Math.max(stats.peakDay.count, 1);
  const voxelParts = [];
  const towerCandidates = [];
  let peakAnchor = null;
  let todayAnchor = null;

  for (let col = 0; col < weeks.length; col++) {
    const days = weeks[col].contributionDays || [];
    // Sort by weekday ascending to guarantee strict row 0..6 back-to-front order
    const sortedDays = [...days].sort((a, b) => a.weekday - b.weekday);
    for (const day of sortedDays) {
      const row = Number(day.weekday);
      const count = Number(day.contributionCount || 0);
      const tier = getContributionTier(count, peakCount);
      const mat = P.tiers[tier];

      // Smooth concave height curve: base tiles = 3.6px, active towers 13px..92px (never clips!)
      let height = 3.6;
      if (count > 0) {
        const norm = Math.pow(count / peakCount, 0.72);
        height = 13 + norm * 78;
      }

      const b0 = iso(col, row, 0);
      const b1 = { x: b0.x + ux.x, y: b0.y + ux.y };
      const b2 = { x: b0.x + ux.x + uy.x, y: b0.y + ux.y + uy.y };
      const b3 = { x: b0.x + uy.x, y: b0.y + uy.y };

      const t0 = { x: b0.x, y: b0.y - height };
      const t1 = { x: b1.x, y: b1.y - height };
      const t2 = { x: b2.x, y: b2.y - height };
      const t3 = { x: b3.x, y: b3.y - height };

      const topCenter = {
        x: (t0.x + t2.x) / 2,
        y: (t0.y + t2.y) / 2,
      };

      // 3 distinct PBR-lit isometric faces: left-front wall, right-front wall, glowing rooftop
      const leftFace = `${f1(b3.x)},${f1(b3.y)} ${f1(b2.x)},${f1(b2.y)} ${f1(t2.x)},${f1(t2.y)} ${f1(t3.x)},${f1(t3.y)}`;
      const rightFace = `${f1(b2.x)},${f1(b2.y)} ${f1(b1.x)},${f1(b1.y)} ${f1(t1.x)},${f1(t1.y)} ${f1(t2.x)},${f1(t2.y)}`;
      const topFace = `${f1(t0.x)},${f1(t0.y)} ${f1(t1.x)},${f1(t1.y)} ${f1(t2.x)},${f1(t2.y)} ${f1(t3.x)},${f1(t3.y)}`;

      let extraFacade = '';
      // Add sleek architectural illuminated floor striations on skyscrapers (tier >= 3)
      if (tier >= 3 && height >= 40) {
        const floors = Math.min(6, Math.floor((height - 12) / 11));
        const lines = [];
        for (let fl = 1; fl <= floors; fl++) {
          const fy = fl * 10.5;
          lines.push(
            `<line x1="${f1(t3.x + ux.x * 0.14)}" y1="${f1(t3.y + ux.y * 0.14 + fy)}" x2="${f1(t3.x + ux.x * 0.86)}" y2="${f1(t3.y + ux.y * 0.86 + fy)}" stroke="${P.windowColor}" stroke-width="1.15" stroke-linecap="round"/>`
          );
        }
        // Subtle specular ridge edge along the vertical front corner (t2 -> b2)
        lines.push(
          `<line x1="${f1(t2.x)}" y1="${f1(t2.y)}" x2="${f1(b2.x)}" y2="${f1(b2.y)}" stroke="${mat.edge}" stroke-width="0.9" stroke-opacity="0.72"/>`
        );
        extraFacade = lines.join('');
      }

      const strokeW = tier >= 3 ? '0.65' : '0.45';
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
      if (day.date === stats.peakDay.date && count === stats.peakDay.count) {
        peakAnchor = { date: day.date, count, topCenter, height };
      }
      if (day.date === stats.todayDate && count > 0) {
        todayAnchor = { date: day.date, count, topCenter };
      }
    }
  }

  // Animated Pulsing Vertical Laser Beacons on Top Peak Towers (up to 4 highest distinct spikes)
  const beaconThreshold = Math.max(5, Math.ceil(peakCount * 0.52));
  const beaconTowers = towerCandidates
    .filter((t) => t.count >= beaconThreshold)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const beaconsSvg = beaconTowers
    .map((t, idx) => {
      const x = t.topCenter.x;
      const yBase = t.topCenter.y;
      const beamLen = t.tier === 4 ? 58 : 44;
      const yTop = Math.max(54, yBase - beamLen);
      const beamH = Math.max(8, yBase - yTop);
      const delay = (idx * 0.55).toFixed(2);
      const isPeak = peakAnchor && t.date === peakAnchor.date;
      const gradId = t.tier === 4 ? 'cc-beam-cyan' : 'cc-beam-ember';
      const capColor = t.tier === 4 ? P.beaconCore : '#FFB703';
      const glowW = isPeak ? 10.0 : 7.0;
      const coreW = isPeak ? 2.6 : 1.9;
      const glowOp = mode === 'dark' ? '0.58' : '0.45';

      // Use <rect> with non-zero width & height so objectBoundingBox linearGradient renders in all engines
      return `
        <g class="beacon-pulse" style="animation-delay:${delay}s">
          <rect x="${f1(x - glowW / 2)}" y="${f1(yTop)}" width="${f1(glowW)}" height="${f1(beamH)}" rx="${f1(glowW / 2)}" fill="url(#${gradId})" opacity="${glowOp}" filter="url(#cc-glow)"/>
          <rect x="${f1(x - coreW / 2)}" y="${f1(yTop)}" width="${f1(coreW)}" height="${f1(beamH)}" rx="${f1(coreW / 2)}" fill="url(#${gradId})"/>
          <ellipse cx="${f1(x)}" cy="${f1(yBase)}" rx="${isPeak ? '6.4' : '4.8'}" ry="${isPeak ? '2.8' : '2.1'}" fill="${capColor}" opacity="0.92"/>
          <circle cx="${f1(x)}" cy="${f1(yTop + 8)}" r="${isPeak ? '2.5' : '1.9'}" fill="${capColor}" class="spark-rise" style="animation-delay:${delay}s"/>
        </g>`;
    })
    .join('');

  // Subtle live pulse beacon & optional TODAY callout if active today
  let todayBeaconSvg = '';
  if (todayAnchor) {
    const tx = todayAnchor.topCenter.x;
    const ty = todayAnchor.topCenter.y;
    const alreadyHasBeam = beaconTowers.some((b) => b.date === todayAnchor.date);
    const tyTop = Math.max(58, ty - 38);
    const tBeamH = Math.max(8, ty - tyTop);
    const beamPart = alreadyHasBeam
      ? ''
      : `<g class="beacon-pulse">
        <rect x="${f1(tx - 3.5)}" y="${f1(tyTop)}" width="7.0" height="${f1(tBeamH)}" rx="3.5" fill="url(#cc-beam-ember)" opacity="${mode === 'dark' ? '0.52' : '0.40'}" filter="url(#cc-glow)"/>
        <rect x="${f1(tx - 1.0)}" y="${f1(tyTop)}" width="2.0" height="${f1(tBeamH)}" rx="1.0" fill="url(#cc-beam-ember)"/>
        <ellipse cx="${f1(tx)}" cy="${f1(ty)}" rx="4.5" ry="2.0" fill="#FFB703" opacity="0.92"/>
      </g>`;
    const farFromPeak = !peakAnchor || Math.abs(tx - peakAnchor.topCenter.x) > 190;
    let todayPill = '';
    if (farFromPeak && todayAnchor.count >= 2) {
      const pw = 104;
      const ph = 21;
      const bx = clamp(tx - pw - 20, 740, W_CANVAS - pw - 30);
      const by = clamp(ty - 36, 56, 175);
      const ey = by + ph / 2;
      const tColor = mode === 'dark' ? '#FF7A18' : '#EA580C';
      const tText = mode === 'dark' ? '#FFEDD5' : '#9A3412';
      todayPill = `
        <g>
          <polyline points="${f1(tx)},${f1(ty - 4)} ${f1(tx)},${f1(ey)} ${f1(bx + pw)},${f1(ey)}" fill="none" stroke="${tColor}" stroke-width="1.0" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>
          <circle cx="${f1(tx)}" cy="${f1(ty - 4)}" r="2.3" fill="${tColor}"/>
          <rect x="${f1(bx)}" y="${f1(by)}" width="${pw}" height="${ph}" rx="10.5" fill="${P.calloutBg}" stroke="${tColor}" stroke-opacity="0.68" stroke-width="1"/>
          <text x="${f1(bx + pw / 2)}" y="${f1(by + 13.8)}" text-anchor="middle" fill="${tText}" font-size="8.8" font-weight="800" letter-spacing="0.85" font-family="ui-monospace, Consolas, monospace">TODAY · ${todayAnchor.count}</text>
        </g>`;
    }
    todayBeaconSvg = beamPart + todayPill;
  }

  // Crisp floating micro-callout tag on the #1 Peak Tower (mathematically clamped inside viewport)
  let peakCalloutSvg = '';
  if (peakAnchor && peakAnchor.count > 0) {
    const px = peakAnchor.topCenter.x;
    const py = peakAnchor.topCenter.y;
    const pillW = 148;
    const pillH = 22;
    const placeRight = px < 820;
    const boxX = clamp(placeRight ? px + 26 : px - 26 - pillW, 240, W_CANVAS - pillW - 32);
    const boxY = clamp(py - 46, 56, 150);
    const elbowX = placeRight ? boxX : boxX + pillW;
    const elbowY = boxY + pillH / 2;
    const calloutText = `PEAK · ${peakAnchor.count} · ${formatShortDate(peakAnchor.date)}`;

    peakCalloutSvg = `
      <g>
        <polyline points="${f1(px)},${f1(py - 4)} ${f1(px)},${f1(elbowY)} ${f1(elbowX)},${f1(elbowY)}" fill="none" stroke="${P.calloutStroke}" stroke-width="1.05" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>
        <circle cx="${f1(px)}" cy="${f1(py - 4)}" r="2.4" fill="${P.calloutStroke}"/>
        <rect x="${f1(boxX)}" y="${f1(boxY)}" width="${pillW}" height="${pillH}" rx="11" fill="${P.calloutBg}" stroke="${P.calloutStroke}" stroke-opacity="0.65" stroke-width="1"/>
        <text x="${f1(boxX + pillW / 2)}" y="${f1(boxY + 14.5)}" text-anchor="middle" fill="${P.calloutText}" font-size="9.2" font-weight="800" letter-spacing="0.85" font-family="ui-monospace, Consolas, monospace">${escXml(calloutText)}</text>
      </g>`;
  }

  // Upper-left open-sky Voxel Intensity Legend (symmetrically balanced inside pill)
  const legendSwatches = P.tiers
    .map((t, i) => {
      const sx = 82 + i * 16;
      const sy = 67.5;
      const h = 3.2 + i * 0.7;
      return `<polygon points="${sx},${f1(sy - 3.6)} ${f1(sx + 5.2)},${f1(sy - 1.2)} ${sx},${f1(sy + 1.2)} ${f1(sx - 5.2)},${f1(sy - 1.2)}" fill="${t.top}" stroke="${t.edge}" stroke-width="0.4"/>` +
        `<polygon points="${f1(sx - 5.2)},${f1(sy - 1.2)} ${sx},${f1(sy + 1.2)} ${sx},${f1(sy + 1.2 + h)} ${f1(sx - 5.2)},${f1(sy - 1.2 + h)}" fill="${t.left}"/>` +
        `<polygon points="${sx},${f1(sy + 1.2)} ${f1(sx + 5.2)},${f1(sy - 1.2)} ${f1(sx + 5.2)},${f1(sy - 1.2 + h)} ${sx},${f1(sy + 1.2 + h)}" fill="${t.right}"/>`;
    })
    .join('');

  const legendSvg = `
    <g>
      <rect x="28" y="55" width="174" height="25" rx="12.5" fill="${P.pillBg}" stroke="${P.pillStroke}" stroke-width="1"/>
      <text x="41" y="70.5" fill="${P.textMuted}" font-size="8.4" font-weight="700" letter-spacing="0.8" font-family="ui-monospace, Consolas, monospace">LESS</text>
      ${legendSwatches}
      <text x="189" y="70.5" text-anchor="end" fill="${P.textMuted}" font-size="8.4" font-weight="700" letter-spacing="0.8" font-family="ui-monospace, Consolas, monospace">MORE</text>
    </g>`;

  // Bottom 4 Live Telemetry Cards (exact symmetry across 1200px width)
  const streakUnit = stats.currentStreak === 1 ? 'DAY' : 'DAYS';
  const longestUnit = stats.longestStreak === 1 ? 'DAY' : 'DAYS';
  const streakSub =
    stats.currentStreak > 0
      ? `ACTIVE · ${stats.streakLastDate}`
      : `LAST ACTIVE · ${stats.peakDay.date || '52W WINDOW'}`;

  const cards = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: formatNumber(stats.totalContributions),
      sub: `${formatNumber(stats.totalCommits)} COMMITS · ${stats.totalReposCreated} NEW REPOS`,
      accent: P.cardAccents[0],
    },
    {
      label: 'CURRENT STREAK',
      value: `${stats.currentStreak} ${streakUnit}`,
      sub: streakSub,
      accent: P.cardAccents[1],
    },
    {
      label: 'LONGEST STREAK',
      value: `${stats.longestStreak} ${longestUnit}`,
      sub: `BEST RUN · ${stats.activeDays} ACTIVE DAYS`,
      accent: P.cardAccents[2],
    },
    {
      label: 'PEAK DAY OUTPUT',
      value: `${stats.peakDay.count} COMMITS`,
      sub: `${stats.peakDay.date || 'N/A'} · AVG ${stats.avgPerActiveDay.toFixed(1)}/DAY`,
      accent: P.cardAccents[3],
    },
  ];

  const cardY = 298;
  const cardH = 56;
  const cardGap = 14;
  const cardW = (W_CANVAS - 56 - cardGap * 3) / 4; // 275.5px each

  const cardsSvg = cards
    .map((c, idx) => {
      const cx = 28 + idx * (cardW + cardGap);
      return `
      <g transform="translate(${f1(cx)}, ${cardY})">
        <rect x="0" y="0" width="${f1(cardW)}" height="${cardH}" rx="12" fill="${P.cardBg}" stroke="${P.cardStroke}" stroke-width="1"/>
        <rect x="0" y="10" width="3.6" height="${cardH - 20}" rx="1.8" fill="${c.accent}"/>
        <text x="15" y="18" fill="${P.textMuted}" font-size="8.6" font-weight="700" letter-spacing="0.9" font-family="ui-monospace, Consolas, monospace">${escXml(c.label)}</text>
        <text x="15" y="37" fill="${P.textPrimary}" font-size="16.8" font-weight="800" letter-spacing="-0.2" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">${escXml(c.value)}</text>
        <text x="${f1(cardW - 13)}" y="49" text-anchor="end" fill="${P.textMuted}" font-size="8.2" font-weight="600" letter-spacing="0.45" font-family="ui-monospace, Consolas, monospace">${escXml(c.sub)}</text>
      </g>`;
    })
    .join('');

  // Subtle deterministic atmospheric stars in the upper studio sky (dark mode only)
  const starsSvg =
    mode === 'dark'
      ? [
          [260, 68, 1.1, 0.35],
          [348, 86, 0.9, 0.25],
          [442, 64, 1.2, 0.38],
          [690, 74, 1.0, 0.30],
          [785, 62, 1.3, 0.42],
          [880, 82, 0.9, 0.26],
          [972, 66, 1.2, 0.36],
          [1078, 78, 1.0, 0.32],
          [1135, 96, 0.9, 0.25],
          [110, 108, 1.0, 0.28],
        ]
          .map(
            ([x, y, r, op]) =>
              `<circle cx="${x}" cy="${y}" r="${r}" fill="${P.starColor}" opacity="${op}"/>`
          )
          .join('')
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W_CANVAS} ${H_CANVAS}" width="100%" role="img" aria-label="Live 3D Isometric Contribution Skyline for ${escXml(USERNAME)} — ${stats.totalContributions} contributions over 52 weeks">
  <defs>
    <clipPath id="cc-clip">
      <rect x="1" y="1" width="${W_CANVAS - 2}" height="${H_CANVAS - 2}" rx="18"/>
    </clipPath>
    <linearGradient id="cc-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${P.bgStops[0]}"/>
      <stop offset="52%" stop-color="${P.bgStops[1]}"/>
      <stop offset="100%" stop-color="${P.bgStops[2]}"/>
    </linearGradient>
    <linearGradient id="cc-border" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${P.borderStops[0]}" stop-opacity="0.80"/>
      <stop offset="50%" stop-color="${P.borderStops[1]}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${P.borderStops[2]}" stop-opacity="0.80"/>
    </linearGradient>
    <linearGradient id="cc-rim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.borderStops[0]}"/>
      <stop offset="50%" stop-color="${P.borderStops[1]}"/>
      <stop offset="100%" stop-color="${P.borderStops[2]}"/>
    </linearGradient>
    <radialGradient id="cc-orb-ember" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${P.orbEmber[0]}" stop-opacity="${P.orbEmber[1]}"/>
      <stop offset="100%" stop-color="${P.orbEmber[0]}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cc-orb-violet" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${P.orbViolet[0]}" stop-opacity="${P.orbViolet[1]}"/>
      <stop offset="100%" stop-color="${P.orbViolet[0]}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cc-orb-cyan" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${P.orbCyan[0]}" stop-opacity="${P.orbCyan[1]}"/>
      <stop offset="100%" stop-color="${P.orbCyan[0]}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cc-beam-cyan" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="${P.beaconCore}" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="${P.beaconGlow}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${P.beaconGlow}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="cc-beam-ember" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#FDE047" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#FF7A18" stop-opacity="0.50"/>
      <stop offset="100%" stop-color="#FF7A18" stop-opacity="0"/>
    </linearGradient>
    <filter id="cc-glow" x="-160%" y="-25%" width="420%" height="150%">
      <feGaussianBlur stdDeviation="3.2"/>
    </filter>
  </defs>

  <style>
    @keyframes livePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.30; }
    }
    @keyframes beaconPulse {
      0%, 100% { opacity: 0.96; }
      50% { opacity: 0.52; }
    }
    @keyframes sparkRise {
      0% { transform: translateY(14px); opacity: 0; }
      25% { opacity: 0.95; }
      85% { opacity: 0.65; }
      100% { transform: translateY(-10px); opacity: 0; }
    }
    .live-pulse { animation: livePulse 2.4s ease-in-out infinite; }
    .beacon-pulse { animation: beaconPulse 3.0s ease-in-out infinite; }
    .spark-rise { animation: sparkRise 2.8s ease-out infinite; }
  </style>

  <g clip-path="url(#cc-clip)">
    <rect x="0" y="0" width="${W_CANVAS}" height="${H_CANVAS}" fill="url(#cc-bg)"/>

    <!-- Volumetric Studio Lighting -->
    <circle cx="580" cy="175" r="260" fill="url(#cc-orb-violet)"/>
    <circle cx="290" cy="145" r="200" fill="url(#cc-orb-ember)"/>
    <circle cx="930" cy="170" r="210" fill="url(#cc-orb-cyan)"/>
    ${starsSvg}

    <!-- Top Studio Header Chrome -->
    <g>
      <circle cx="34" cy="25" r="4" fill="${P.liveDot}" class="live-pulse"/>
      <text x="47" y="29" fill="${P.textPrimary}" font-size="11.6" font-weight="800" letter-spacing="1.2" font-family="ui-monospace, Consolas, monospace">LIVE 3D CONTRIBUTION SKYLINE<tspan fill="${P.textMuted}" font-weight="600"> // 52-WEEK GRAPHQL VOXEL ENGINE</tspan></text>

      <rect x="928" y="13" width="244" height="24" rx="12" fill="${P.pillBg}" stroke="${P.pillStroke}" stroke-width="1"/>
      <circle cx="943" cy="25" r="3.4" fill="${P.syncDot}" class="live-pulse"/>
      <text x="954" y="28.5" fill="${P.textSecondary}" font-size="9.6" font-weight="700" letter-spacing="0.7" font-family="ui-monospace, Consolas, monospace">SYNCED ${escXml(stats.syncedLabel)}</text>
      <line x1="28" y1="45" x2="1172" y2="45" stroke="${P.divider}" stroke-width="1"/>
    </g>

    ${legendSvg}
    ${plinthSvg}
    <g>${deckGridLines.join('')}</g>
    <g>${monthLabels.join('')}${weekdayLabels.join('')}</g>

    <!-- 3D Isometric Contribution Voxels (strict back-to-front painter's order) -->
    <g>${voxelParts.join('')}</g>

    <!-- Peak Laser Beacons and Floating Callout -->
    ${beaconsSvg}
    ${todayBeaconSvg}
    ${peakCalloutSvg}

    <!-- Live Bottom Telemetry Strip -->
    ${cardsSvg}
  </g>

  <rect x="1" y="1" width="${W_CANVAS - 2}" height="${H_CANVAS - 2}" rx="18" fill="none" stroke="url(#cc-border)" stroke-width="1.5"/>
</svg>`;

  validateSvgXml(svg, `contrib-city-${mode}.svg`);
  return svg;
}

// ---------------------------------------------------------------------------
// OUTPUT B: Live Holo-Telemetry & Language Spectrum HUD (1200 x 268)
// ---------------------------------------------------------------------------

const TELEMETRY_PALETTES = {
  dark: {
    bgStops: ['#080811', '#110B22', '#081320'],
    borderStops: ['#FF6B35', '#A855F7', '#22D3EE'],
    orbLeft: ['#A855F7', 0.20],
    orbRight: ['#06B6D4', 0.18],
    divider: 'rgba(148,163,184,0.14)',
    panelBg: 'rgba(16,18,36,0.72)',
    panelStroke: 'rgba(255,255,255,0.10)',
    rowBg: 'rgba(255,255,255,0.045)',
    rowStroke: 'rgba(255,255,255,0.09)',
    trackBg: 'rgba(255,255,255,0.08)',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    pillBg: 'rgba(255,255,255,0.055)',
    pillStroke: 'rgba(255,255,255,0.13)',
    donutRingBg: 'rgba(255,255,255,0.07)',
    donutHalo: 'rgba(167,139,250,0.42)',
    donutTick: 'rgba(148,163,184,0.34)',
    donutCore: '#0C0E1D',
    badgeBg: 'rgba(255,255,255,0.06)',
    liveDot: '#FF7A18',
    syncDot: '#22D3EE',
  },
  light: {
    bgStops: ['#FAF9FF', '#F0ECFF', '#EAF5FF'],
    borderStops: ['#EA580C', '#7C3AED', '#0284C7'],
    orbLeft: ['#A855F7', 0.11],
    orbRight: ['#06B6D4', 0.10],
    divider: 'rgba(15,23,42,0.10)',
    panelBg: 'rgba(255,255,255,0.82)',
    panelStroke: 'rgba(15,23,42,0.10)',
    rowBg: 'rgba(15,23,42,0.032)',
    rowStroke: 'rgba(15,23,42,0.08)',
    trackBg: 'rgba(15,23,42,0.08)',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#475569',
    pillBg: 'rgba(255,255,255,0.88)',
    pillStroke: 'rgba(15,23,42,0.12)',
    donutRingBg: 'rgba(15,23,42,0.08)',
    donutHalo: 'rgba(124,58,237,0.36)',
    donutTick: 'rgba(71,85,105,0.32)',
    donutCore: '#FFFFFF',
    badgeBg: 'rgba(15,23,42,0.055)',
    liveDot: '#EA580C',
    syncDot: '#0284C7',
  },
};

function buildTelemetrySvg(stats, mode) {
  const P = TELEMETRY_PALETTES[mode];
  const W_CANVAS = 1200;
  const H_CANVAS = 268;

  // --- PANEL 1 (Left: x=28, w=392, y=54, h=198) : Language Spectrum Donut + Top 5 Legend ---
  const dcx = 112;
  const dcy = 158;
  const donutR = 49;
  const circumference = 2 * Math.PI * donutR;

  const langs = stats.topLanguages.length
    ? stats.topLanguages
    : [{ name: 'Code', bytes: 1, pct: 100, color: '#A855F7' }];

  // Compute arc lengths summing cleanly to circumference with crisp 2.6px gaps
  const gapPx = langs.length > 1 ? 2.6 : 0;
  const usableCirc = Math.max(20, circumference - gapPx * langs.length);
  const sumPct = langs.reduce((s, l) => s + l.pct, 0) || 100;
  const rawArcs = langs.map((l) => (l.pct / sumPct) * usableCirc);

  // Give tiny languages a minimum visible 4px arc sliver without breaking ring closure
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
      const color = calibrateLangColor(l.name, l.color, mode);
      const seg = `<circle cx="${dcx}" cy="${dcy}" r="${donutR}" fill="none" stroke="${color}" stroke-width="11.5" stroke-dasharray="${f2(len)} ${f2(circumference - len)}" stroke-dashoffset="${f2(-runningOffset)}" transform="rotate(-90 ${dcx} ${dcy})"/>`;
      runningOffset += len + gapPx;
      return seg;
    })
    .join('\n      ');

  // Inner subtle radial tick compass around donut center
  const innerTicks = [];
  for (let i = 0; i < 24; i++) {
    const ang = (i * 15 * Math.PI) / 180;
    const r1 = 36;
    const r2 = i % 3 === 0 ? 40 : 38.2;
    innerTicks.push(
      `<line x1="${f1(dcx + Math.cos(ang) * r1)}" y1="${f1(dcy + Math.sin(ang) * r1)}" x2="${f1(dcx + Math.cos(ang) * r2)}" y2="${f1(dcy + Math.sin(ang) * r2)}" stroke="${P.donutTick}" stroke-width="${i % 3 === 0 ? '1.1' : '0.7'}"/>`
    );
  }

  const primaryLang = langs[0];
  const primaryLangColor = calibrateLangColor(primaryLang.name, primaryLang.color, mode);

  // Top 5 languages legend rows inside right half of Panel 1 (x = 192 .. 404)
  const langRows = langs
    .map((l, idx) => {
      const y = 96 + idx * 30;
      const color = calibrateLangColor(l.name, l.color, mode);
      const barW = 206;
      const fillW = clamp((l.pct / 100) * barW, 6.5, barW);
      return `
      <g>
        <circle cx="196" cy="${y - 3.5}" r="3.8" fill="${color}"/>
        <text x="207" y="${y}" fill="${P.textPrimary}" font-size="11.2" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">${escXml(truncateText(l.name, 14))}</text>
        <text x="402" y="${y}" text-anchor="end" fill="${P.textSecondary}" font-size="10.4" font-weight="700" font-family="ui-monospace, Consolas, monospace">${l.pct.toFixed(1)}%</text>
        <rect x="196" y="${y + 6.5}" width="${barW}" height="3.6" rx="1.8" fill="${P.trackBg}"/>
        <rect x="196" y="${y + 6.5}" width="${f1(fillW)}" height="3.6" rx="1.8" fill="${color}"/>
      </g>`;
    })
    .join('');

  // --- PANEL 2 (Middle: x=436, w=340, y=54, h=198) : Engineering Vitals ---
  const vitals = [
    {
      label: 'YEARLY CONTRIBUTIONS',
      value: formatNumber(stats.totalContributions),
      detail: `${stats.totalCommits} COMMITS`,
      pct: clamp(Math.log10(stats.totalContributions + 10) / Math.log10(350) * 88, 22, 95),
      grad: 'tel-bar-ember',
      spark: '#FF7A18',
    },
    {
      label: 'PUBLIC REPOSITORIES',
      value: formatNumber(stats.publicRepoCount),
      detail: `${stats.languageCount} LANGUAGES`,
      pct: clamp((stats.publicRepoCount / 16) * 100, 24, 94),
      grad: 'tel-bar-violet',
      spark: '#A855F7',
    },
    {
      label: 'ACTIVE BUILD DAYS',
      value: `${stats.activeDays} DAYS`,
      detail: `AVG ${stats.avgPerActiveDay.toFixed(1)}/DAY`,
      pct: clamp((stats.activeDays / 90) * 100 + 18, 22, 95),
      grad: 'tel-bar-cyan',
      spark: '#22D3EE',
    },
    {
      label: 'PEAK DAILY OUTPUT',
      value: `${stats.peakDay.count} MAX`,
      detail: `${stats.longestStreak}D STREAK`,
      pct: clamp((stats.peakDay.count / 20) * 100, 22, 95),
      grad: 'tel-bar-gold',
      spark: '#F59E0B',
    },
  ];

  const vitalsBarW = 308;
  const vitalsSvg = vitals
    .map((v, idx) => {
      const y = 98 + idx * 38;
      const fillW = (v.pct / 100) * vitalsBarW;
      return `
      <g>
        <text x="452" y="${y}" fill="${P.textMuted}" font-size="9.0" font-weight="700" letter-spacing="0.85" font-family="ui-monospace, Consolas, monospace">${escXml(v.label)}</text>
        <text x="760" y="${y}" text-anchor="end" fill="${P.textPrimary}" font-size="11.4" font-weight="800" font-family="ui-monospace, Consolas, monospace">${escXml(v.value)}<tspan fill="${P.textMuted}" font-size="9.2" font-weight="600"> · ${escXml(v.detail)}</tspan></text>
        <rect x="452" y="${y + 8}" width="${vitalsBarW}" height="7.5" rx="3.75" fill="${P.trackBg}"/>
        <rect x="452" y="${y + 8}" width="${f1(fillW)}" height="7.5" rx="3.75" fill="url(#${v.grad})"/>
        <circle cx="${f1(452 + fillW - 3)}" cy="${y + 11.75}" r="2.4" fill="#FFFFFF" opacity="0.88" class="live-pulse"/>
      </g>`;
    })
    .join('');

  // --- PANEL 3 (Right: x=792, w=380, y=54, h=198) : Live Mission Log (Top 4 Recent Repos) ---
  const missionRows = stats.recentRepos
    .map((repo, idx) => {
      const y = 89 + idx * 38;
      const dotColor = calibrateLangColor(repo.langName, repo.langColor, mode);
      const isTop = idx === 0;
      return `
      <g transform="translate(808, ${y})">
        <rect x="0" y="0" width="348" height="31" rx="8.5" fill="${P.rowBg}" stroke="${P.rowStroke}" stroke-width="1"/>
        <circle cx="15" cy="15.5" r="4" fill="${dotColor}"${isTop ? ' class="live-pulse"' : ''}/>
        <text x="27" y="19.5" fill="${P.textPrimary}" font-size="11.6" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">${escXml(truncateText(repo.name, 24))}</text>
        <text x="272" y="19" text-anchor="end" fill="${dotColor}" font-size="9.4" font-weight="700" font-family="ui-monospace, Consolas, monospace">${escXml(truncateText(repo.langName, 11))}</text>
        <rect x="280" y="6.5" width="60" height="18" rx="9" fill="${P.badgeBg}"/>
        <text x="310" y="18.6" text-anchor="middle" fill="${P.textMuted}" font-size="8.4" font-weight="700" letter-spacing="0.4" font-family="ui-monospace, Consolas, monospace">${escXml(repo.pushedLabel)}</text>
      </g>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W_CANVAS} ${H_CANVAS}" width="100%" role="img" aria-label="Live Holo-Telemetry, Language Spectrum and Recent Repositories for ${escXml(USERNAME)}">
  <defs>
    <clipPath id="tel-clip">
      <rect x="1" y="1" width="${W_CANVAS - 2}" height="${H_CANVAS - 2}" rx="18"/>
    </clipPath>
    <linearGradient id="tel-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${P.bgStops[0]}"/>
      <stop offset="52%" stop-color="${P.bgStops[1]}"/>
      <stop offset="100%" stop-color="${P.bgStops[2]}"/>
    </linearGradient>
    <linearGradient id="tel-border" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${P.borderStops[0]}" stop-opacity="0.78"/>
      <stop offset="50%" stop-color="${P.borderStops[1]}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${P.borderStops[2]}" stop-opacity="0.78"/>
    </linearGradient>
    <radialGradient id="tel-orb-l" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${P.orbLeft[0]}" stop-opacity="${P.orbLeft[1]}"/>
      <stop offset="100%" stop-color="${P.orbLeft[0]}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="tel-orb-r" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${P.orbRight[0]}" stop-opacity="${P.orbRight[1]}"/>
      <stop offset="100%" stop-color="${P.orbRight[0]}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tel-bar-ember" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF7A18"/>
      <stop offset="100%" stop-color="#F43F5E"/>
    </linearGradient>
    <linearGradient id="tel-bar-violet" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#A855F7"/>
      <stop offset="100%" stop-color="#6366F1"/>
    </linearGradient>
    <linearGradient id="tel-bar-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#06B6D4"/>
      <stop offset="100%" stop-color="#22D3EE"/>
    </linearGradient>
    <linearGradient id="tel-bar-gold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#EC4899"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes spinHalo {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes livePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.30; }
    }
    @keyframes donutBreath {
      0%, 100% { opacity: 0.94; }
      50% { opacity: 1; }
    }
    .halo-spin { transform-origin: ${dcx}px ${dcy}px; animation: spinHalo 34s linear infinite; }
    .live-pulse { animation: livePulse 2.3s ease-in-out infinite; }
    .donut-breath { animation: donutBreath 4s ease-in-out infinite; }
  </style>

  <g clip-path="url(#tel-clip)">
    <rect x="0" y="0" width="${W_CANVAS}" height="${H_CANVAS}" fill="url(#tel-bg)"/>
    <circle cx="155" cy="155" r="195" fill="url(#tel-orb-l)"/>
    <circle cx="1010" cy="145" r="205" fill="url(#tel-orb-r)"/>

    <!-- Header Bar -->
    <g>
      <circle cx="34" cy="24" r="4" fill="${P.liveDot}" class="live-pulse"/>
      <text x="47" y="28" fill="${P.textPrimary}" font-size="11.4" font-weight="800" letter-spacing="1.2" font-family="ui-monospace, Consolas, monospace">LIVE HOLO-TELEMETRY<tspan fill="${P.textMuted}" font-weight="600"> // LANGUAGE SPECTRUM &amp; MISSION LOG</tspan></text>

      <rect x="942" y="12" width="230" height="24" rx="12" fill="${P.pillBg}" stroke="${P.pillStroke}" stroke-width="1"/>
      <circle cx="957" cy="24" r="3.4" fill="${P.syncDot}" class="live-pulse"/>
      <text x="968" y="27.5" fill="${P.textSecondary}" font-size="9.4" font-weight="700" letter-spacing="0.7" font-family="ui-monospace, Consolas, monospace">GRAPHQL · ${escXml(stats.syncedLabel.slice(0, 16))}</text>
      <line x1="28" y1="43" x2="1172" y2="43" stroke="${P.divider}" stroke-width="1"/>
    </g>

    <!-- Panel 1: Language Spectrum -->
    <g>
      <rect x="28" y="54" width="392" height="198" rx="13" fill="${P.panelBg}" stroke="${P.panelStroke}" stroke-width="1"/>
      <text x="44" y="75" fill="${P.textMuted}" font-size="9.4" font-weight="800" letter-spacing="1.05" font-family="ui-monospace, Consolas, monospace">LANGUAGE SPECTRUM</text>
      <text x="404" y="75" text-anchor="end" fill="${P.textMuted}" font-size="9.0" font-weight="700" letter-spacing="0.6" font-family="ui-monospace, Consolas, monospace">${escXml(formatBytes(stats.totalLangBytes))} INDEXED</text>

      <!-- Animated Multi-Ring Holo Donut -->
      <circle cx="${dcx}" cy="${dcy}" r="61" fill="none" stroke="${P.donutHalo}" stroke-width="1.15" stroke-dasharray="12 6 3 6" class="halo-spin"/>
      <circle cx="${dcx}" cy="${dcy}" r="${donutR}" fill="none" stroke="${P.donutRingBg}" stroke-width="11.5"/>
      <g class="donut-breath">
      ${donutSegments}
      </g>
      <circle cx="${dcx}" cy="${dcy}" r="34" fill="${P.donutCore}" fill-opacity="0.75"/>
      <g>${innerTicks.join('')}</g>
      <text x="${dcx}" y="${dcy + 2}" text-anchor="middle" fill="${P.textPrimary}" font-size="16.5" font-weight="800" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">${primaryLang.pct.toFixed(1)}%</text>
      <text x="${dcx}" y="${dcy + 16}" text-anchor="middle" fill="${primaryLangColor}" font-size="8.0" font-weight="800" letter-spacing="0.8" font-family="ui-monospace, Consolas, monospace">${escXml(truncateText(primaryLang.name.toUpperCase(), 11))}</text>

      <!-- Top 5 Languages Breakdown -->
      ${langRows}
    </g>

    <!-- Panel 2: Engineering Vitals -->
    <g>
      <rect x="436" y="54" width="340" height="198" rx="13" fill="${P.panelBg}" stroke="${P.panelStroke}" stroke-width="1"/>
      <text x="452" y="75" fill="${P.textMuted}" font-size="9.4" font-weight="800" letter-spacing="1.05" font-family="ui-monospace, Consolas, monospace">ENGINEERING VITALS</text>
      <text x="760" y="75" text-anchor="end" fill="${P.textMuted}" font-size="9.0" font-weight="700" letter-spacing="0.6" font-family="ui-monospace, Consolas, monospace">52W LIVE</text>
      ${vitalsSvg}
    </g>

    <!-- Panel 3: Live Mission Log -->
    <g>
      <rect x="792" y="54" width="380" height="198" rx="13" fill="${P.panelBg}" stroke="${P.panelStroke}" stroke-width="1"/>
      <text x="808" y="75" fill="${P.textMuted}" font-size="9.4" font-weight="800" letter-spacing="1.05" font-family="ui-monospace, Consolas, monospace">LIVE MISSION LOG</text>
      <text x="1156" y="75" text-anchor="end" fill="${P.textMuted}" font-size="9.0" font-weight="700" letter-spacing="0.6" font-family="ui-monospace, Consolas, monospace">RECENT PUBLIC REPOS</text>
      ${missionRows}
    </g>
  </g>

  <rect x="1" y="1" width="${W_CANVAS - 2}" height="${H_CANVAS - 2}" rx="18" fill="none" stroke="url(#tel-border)" stroke-width="1.5"/>
</svg>`;

  validateSvgXml(svg, `telemetry-${mode}.svg`);
  return svg;
}

// ---------------------------------------------------------------------------
// INITIAL FALLBACK SNAKE SVG (Seeded ONLY when snake-*.svg does not exist yet;
// Platane/snk/svg-only@v3 overwrites these directly on GitHub Actions run!)
// ---------------------------------------------------------------------------

function buildSeedSnakeSvg(stats, mode) {
  const isDark = mode === 'dark';
  const W_CANVAS = 1200;
  const H_CANVAS = 172;
  const dotColors = isDark
    ? ['#161b22', '#4c1d95', '#9333ea', '#ec4899', '#22d3ee']
    : ['#ebedf0', '#ddd6fe', '#a855f7', '#ec4899', '#0284c7'];
  const snakeColor = isDark ? '#FF7A18' : '#EA580C';
  const snakeHead = isDark ? '#FFB703' : '#F97316';
  const bg = isDark ? '#080811' : '#FAF9FF';
  const border = isDark ? 'rgba(167,139,250,0.34)' : 'rgba(124,58,237,0.28)';
  const labelColor = isDark ? '#94A3B8' : '#475569';

  const weeks = stats.weeks;
  const numWeeks = Math.max(weeks.length, 52);
  const cell = 19.6;
  const size = 14.4;
  const gridW = numWeeks * cell;
  const startX = (W_CANVAS - gridW) / 2;
  const startY = 26;
  const peak = Math.max(stats.peakDay.count, 1);

  const cells = [];
  for (let c = 0; c < weeks.length; c++) {
    for (const d of weeks[c].contributionDays || []) {
      const tier = getContributionTier(d.contributionCount, peak);
      const x = startX + c * cell;
      const y = startY + d.weekday * cell;
      cells.push(
        `<rect x="${f1(x)}" y="${f1(y)}" width="${size}" height="${size}" rx="3.2" fill="${dotColors[tier]}"/>`
      );
    }
  }

  // Serpentine path across the 53x7 matrix for initial CSS/SMIL animated snake preview
  const pathPts = [];
  for (let r = 0; r < 7; r++) {
    const y = startY + r * cell + size / 2;
    const xL = startX + size / 2;
    const xR = startX + (numWeeks - 1) * cell + size / 2;
    if (r % 2 === 0) {
      pathPts.push(`${r === 0 ? 'M' : 'L'} ${f1(xL)} ${f1(y)} L ${f1(xR)} ${f1(y)}`);
    } else {
      pathPts.push(`L ${f1(xR)} ${f1(y)} L ${f1(xL)} ${f1(y)}`);
    }
  }
  const snakePathD = pathPts.join(' ');

  const segments = [0, 1, 2, 3, 4]
    .map((idx) => {
      const delay = (idx * 0.13).toFixed(2);
      const r = idx === 0 ? 6.8 : Math.max(4.0, 6.2 - idx * 0.5);
      const fill = idx === 0 ? snakeHead : snakeColor;
      const op = (1 - idx * 0.13).toFixed(2);
      return `<circle r="${r}" fill="${fill}" opacity="${op}"><animateMotion dur="22s" begin="-${delay}s" repeatCount="indefinite" path="${snakePathD}"/></circle>`;
    })
    .join('\n    ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W_CANVAS} ${H_CANVAS}" width="100%" role="img" aria-label="Animated Contribution Matrix Snake for ${escXml(USERNAME)}">
  <rect x="1" y="1" width="${W_CANVAS - 2}" height="${H_CANVAS - 2}" rx="16" fill="${bg}" stroke="${border}" stroke-width="1.2"/>
  <g>${cells.join('')}</g>
  <g>
    ${segments}
  </g>
  <text x="${f1(startX)}" y="16" fill="${labelColor}" font-size="8.6" font-weight="700" letter-spacing="1.0" font-family="ui-monospace, Consolas, monospace">CONTRIBUTION MATRIX SNAKE // LIVE 52-WEEK GRAPH</text>
  <text x="${f1(startX + gridW - 4)}" y="16" text-anchor="end" fill="${labelColor}" font-size="8.4" font-weight="600" letter-spacing="0.8" font-family="ui-monospace, Consolas, monospace">SYNCED ${escXml(stats.syncedLabel.slice(0, 10))}</text>
</svg>`;

  validateSvgXml(svg, `snake-${mode}.svg`);
  return svg;
}

// ---------------------------------------------------------------------------
// Main Entrypoint
// ---------------------------------------------------------------------------

async function main() {
  const nowDate = new Date();
  const { user, restRepos, authSource } = await fetchGitHubLiveData(USERNAME);
  const stats = computeAnalytics(user, restRepos, nowDate);

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const outputs = [
    ['contrib-city-dark.svg', buildContribCitySvg(stats, 'dark')],
    ['contrib-city-light.svg', buildContribCitySvg(stats, 'light')],
    ['telemetry-dark.svg', buildTelemetrySvg(stats, 'dark')],
    ['telemetry-light.svg', buildTelemetrySvg(stats, 'light')],
  ];

  // Seed initial snake SVGs ONLY if missing (so local preview & pre-Action push have zero broken images,
  // while Platane/snk/svg-only@v3 owns live snake updates in GitHub Actions)
  const seedSnake = process.argv.includes('--force-snake');
  for (const mode of ['dark', 'light']) {
    const snakeFile = `snake-${mode}.svg`;
    const snakePath = path.join(OUT_DIR, snakeFile);
    if (seedSnake || !fs.existsSync(snakePath)) {
      outputs.push([snakeFile, buildSeedSnakeSvg(stats, mode)]);
    }
  }

  for (const [filename, content] of outputs) {
    const fullPath = path.join(OUT_DIR, filename);
    fs.writeFileSync(fullPath, content, 'utf8');
    const kb = (Buffer.byteLength(content, 'utf8') / 1024).toFixed(1);
    console.log(`[OK] ${path.relative(REPO_ROOT, fullPath)} (${kb} KB)`);
  }

  console.log(
    JSON.stringify(
      {
        username: USERNAME,
        authSource,
        syncedUtc: stats.syncedLabel,
        totalContributions: stats.totalContributions,
        totalCommits: stats.totalCommits,
        totalReposCreated: stats.totalReposCreated,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        activeDays: stats.activeDays,
        avgPerActiveDay: Number(stats.avgPerActiveDay.toFixed(2)),
        peakDay: { date: stats.peakDay.date, count: stats.peakDay.count },
        publicRepoCount: stats.publicRepoCount,
        topLanguages: stats.topLanguages.map((l) => ({
          name: l.name,
          pct: Number(l.pct.toFixed(1)),
          bytes: l.bytes,
        })),
        recentRepos: stats.recentRepos.map((r) => ({
          name: r.name,
          lang: r.langName,
          pushed: r.pushedLabel,
        })),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('[ERROR] Live SVG generation failed:', err.message);
  process.exit(1);
});
