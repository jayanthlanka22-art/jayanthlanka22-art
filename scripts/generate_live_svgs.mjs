#!/usr/bin/env node
/**
 * Live 3D Data Visualization & Telemetry SVG Generator
 * Design System: Obsidian & Molten Tungsten Studio (Dark) / Swiss Studio Paper (Light)
 * Repository: jayanthlanka22-art/jayanthlanka22-art
 *
 * Zero external npm dependencies (built-in Node 20+/22+ fetch + fs + child_process).
 * Auth resolution:
 *   1. GitHub Actions / CI: uses process.env.GITHUB_TOKEN (or GH_TOKEN) via GraphQL + REST fetch.
 *   2. Local execution: falls back cleanly to GitHub CLI (`gh.cmd` / `gh`) via stdin JSON.
 * Never logs or exposes any auth token.
 *
 * Outputs in assets/generated/:
 *   - contrib-city-dark.svg & contrib-city-light.svg (1200 x 368)
 *   - telemetry-dark.svg & telemetry-light.svg       (1200 x 264)
 *   - snake-dark.svg & snake-light.svg               (1200 x 172, seeded only if absent or --force-snake;
 *                                                     overwritten by Platane/snk in GitHub Actions)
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

const FONT_MONO = "ui-monospace, 'Cascadia Code', 'SFMono-Regular', Consolas, monospace";
const FONT_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, sans-serif";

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
// Unified Obsidian & Molten Tungsten Studio Design System Tokens
// ---------------------------------------------------------------------------

const STUDIO_TOKENS = {
  dark: {
    chassisBg: '#0B0C0E',
    vignetteSpot: '#13161D',
    vignetteOp: '0.94',
    headerTint: 'rgba(255,255,255,0.015)',
    headerRule: '#23262F',
    surface: '#111318',
    subRow: '#161921',
    border: '#23262F',
    fiducial: '#3F4554',
    inkPrimary: '#F4F5F7',
    inkSecondary: '#A1A7B3',
    inkMuted: '#6B7280',
    accent: '#FF6A1A',
    accentBright: '#FFE4C4',
    accentSoft: 'rgba(255,106,26,0.12)',
    accentBorder: 'rgba(255,106,26,0.36)',
    accentStrongBorder: 'rgba(255,106,26,0.54)',
    titanium: '#CBD5E1',
    gunmetal: '#3A4150',
    trackBg: '#181B23',
    trackTick: 'rgba(255,255,255,0.09)',
    plinthTop: '#0F1116',
    plinthLeft: '#090B0E',
    plinthRight: '#060709',
    plinthEdge: '#23262F',
    plinthRim: '#3F4554',
    plinthGrid: 'rgba(203,213,225,0.055)',
    windowLine: 'rgba(255,232,212,0.36)',
    needleGlowOp: '0.32',
    needleMidStop: '#FF6A1A',
    needleCoreBase: '#FFE4C4',
    tiers: [
      { top: '#161920', left: '#11141A', right: '#0B0D11', edge: 'rgba(255,255,255,0.055)' }, // 0: obsidian plinth
      { top: '#353C4C', left: '#2B313E', right: '#1D222C', edge: 'rgba(203,213,225,0.22)' },  // 1: brushed gunmetal
      { top: '#7E4A2F', left: '#5C3522', right: '#3D2215', edge: 'rgba(255,176,128,0.30)' },  // 2: anodized bronze-slate
      { top: '#DF5B1E', left: '#C84B14', right: '#8A300A', edge: 'rgba(255,208,168,0.46)' },  // 3: glowing burnt amber
      { top: '#FF8640', left: '#FF6A1A', right: '#B84208', edge: 'rgba(255,232,204,0.72)' },  // 4: molten tungsten
      { top: '#FFE4C4', left: '#FF6A1A', right: '#C4470A', edge: 'rgba(255,250,242,0.95)' },  // 5: incandescent peak cap
    ],
    langSpectrum: ['#FF6A1A', '#CBD5E1', '#B86A3C', '#64748B', '#3F4554'],
    vitalTungstenFrom: '#7C3414',
    vitalTungstenTo: '#FF6A1A',
    vitalTungstenCap: '#FFE4C4',
    vitalMetalFrom: '#3A4150',
    vitalMetalTo: '#CBD5E1',
    vitalMetalCap: '#FF6A1A',
    donutRingBg: '#161921',
    donutCompass: '#3F4554',
    donutTick: '#3A4150',
    donutCore: '#0B0C0E',
    snakeDots: ['#161920', '#3D2417', '#7C3414', '#C24914', '#FF6A1A'],
    snakeBody: '#FF6A1A',
    snakeHead: '#FFE4C4',
    snakeHeadStroke: '#FF6A1A',
  },
  light: {
    chassisBg: '#FAFAFB',
    vignetteSpot: '#F2F4F7',
    vignetteOp: '0.78',
    headerTint: 'rgba(14,16,20,0.015)',
    headerRule: '#E2E5EC',
    surface: '#FFFFFF',
    subRow: '#F3F4F6',
    border: '#DDE1E9',
    fiducial: '#B8C0CE',
    inkPrimary: '#0E1014',
    inkSecondary: '#4B5563',
    inkMuted: '#6B7280',
    accent: '#E8540D',
    accentBright: '#FFF2E8',
    accentSoft: 'rgba(232,84,13,0.08)',
    accentBorder: 'rgba(232,84,13,0.32)',
    accentStrongBorder: 'rgba(232,84,13,0.48)',
    titanium: '#334155',
    gunmetal: '#94A3B8',
    trackBg: '#EAECEF',
    trackTick: 'rgba(14,16,20,0.09)',
    plinthTop: '#EFF1F5',
    plinthLeft: '#E1E5ED',
    plinthRight: '#D2D7E2',
    plinthEdge: '#C6CDD9',
    plinthRim: '#94A3B8',
    plinthGrid: 'rgba(14,16,20,0.065)',
    windowLine: 'rgba(255,255,255,0.52)',
    needleGlowOp: '0.24',
    needleMidStop: '#E8540D',
    needleCoreBase: '#E8540D',
    tiers: [
      { top: '#ECEEF2', left: '#E0E3EA', right: '#D3D7E0', edge: 'rgba(255,255,255,0.88)' }, // 0: pale architectural stone
      { top: '#CBD2DC', left: '#B3BCC9', right: '#97A3B5', edge: 'rgba(255,255,255,0.75)' }, // 1: cool graphite
      { top: '#F3B28F', left: '#E09167', right: '#C27147', edge: 'rgba(255,244,236,0.78)' }, // 2: warm terracotta
      { top: '#F27D42', left: '#EA6A2A', right: '#BD4B14', edge: 'rgba(255,242,232,0.84)' }, // 3: studio vermilion
      { top: '#EB5B14', left: '#D94608', right: '#9E3004', edge: 'rgba(255,244,235,0.92)' }, // 4: deep molten amber
      { top: '#FFF2E8', left: '#D94608', right: '#9E2E03', edge: '#C23B04' },                  // 5: high-contrast ember cap
    ],
    langSpectrum: ['#E8540D', '#334155', '#B86A3C', '#64748B', '#94A3B8'],
    vitalTungstenFrom: '#F3B28F',
    vitalTungstenTo: '#E8540D',
    vitalTungstenCap: '#B83A04',
    vitalMetalFrom: '#CBD5E1',
    vitalMetalTo: '#334155',
    vitalMetalCap: '#E8540D',
    donutRingBg: '#ECEEF2',
    donutCompass: '#CBD5E1',
    donutTick: '#CBD5E1',
    donutCore: '#FAFAFB',
    snakeDots: ['#ECEEF2', '#FAD9C5', '#F4A476', '#EA6A2A', '#E8540D'],
    snakeBody: '#E8540D',
    snakeHead: '#FFF2E8',
    snakeHeadStroke: '#C23B04',
  },
};

// ---------------------------------------------------------------------------
// Utility Helpers & Strict XML Escaping / Safety Validation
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
 * Rejects <script>, <foreignObject>, external URLs, unescaped &, unbalanced tags,
 * emojis, or linearGradient missing userSpaceOnUse.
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
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(svg)) {
    errors.push('Forbidden emoji/pictograph detected');
  }
  // Enforce gradientUnits="userSpaceOnUse" on all linearGradient definitions
  const linGrads = svg.match(/<linearGradient\b[^>]*>/g) || [];
  for (const g of linGrads) {
    if (!/gradientUnits="userSpaceOnUse"/.test(g)) {
      errors.push(`linearGradient missing gradientUnits="userSpaceOnUse": ${g}`);
    }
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

function buildCornerFiducials(W, H, strokeColor) {
  const o = 10;
  const l = 7;
  return `
    <!-- Architectural Corner Drafting Fiducials (7px) -->
    <g fill="none" stroke="${strokeColor}" stroke-width="1" stroke-linecap="square">
      <path d="M ${o} ${o + l} L ${o} ${o} L ${o + l} ${o}"/>
      <path d="M ${W - o - l} ${o} L ${W - o} ${o} L ${W - o} ${o + l}"/>
      <path d="M ${o} ${H - o - l} L ${o} ${H - o} L ${o + l} ${H - o}"/>
      <path d="M ${W - o - l} ${H - o} L ${W - o} ${H - o} L ${W - o} ${H - o - l}"/>
    </g>`;
}

function buildUnifiedHeader(W, T, sectionNum, sectionTitle, rightText) {
  return `
    <!-- Unified Studio Header Bar (40px) -->
    <g>
      <rect x="0" y="0" width="${W}" height="40" fill="${T.headerTint}"/>
      <text x="28" y="24" fill="${T.inkSecondary}" font-size="10" font-weight="700" letter-spacing="1.5" font-family="${FONT_MONO}"><tspan fill="${T.accent}">${escXml(sectionNum)}</tspan> // ${escXml(sectionTitle)}</text>
      <text x="${W - 28}" y="24" text-anchor="end" fill="${T.inkMuted}" font-size="10" font-weight="600" letter-spacing="1.0" font-family="${FONT_MONO}">${escXml(rightText)}</text>
      <line x1="1" y1="40" x2="${W - 1}" y2="40" stroke="${T.headerRule}" stroke-width="1"/>
    </g>`;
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

  const nonForkRestCount = restRepos.filter((r) => !r.fork && !r.private).length;
  const publicRepoCount = Math.max(Number(user.repositories?.totalCount || 0), nonForkRestCount);

  // Top 4 most recently pushed public project repos (filter out profile meta-repo unless < 4)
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
      langName: r.primaryLanguage?.name || 'Markdown',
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

function getContributionTier(count, peakCount, allowPeakCap = false) {
  if (count <= 0) return 0;
  if (allowPeakCap && peakCount >= 4 && count === peakCount) return 5;
  const peak = Math.max(peakCount, 10);
  if (count >= Math.max(10, Math.ceil(peak * 0.68))) return 4;
  if (count >= Math.max(5, Math.ceil(peak * 0.36))) return 3;
  if (count >= 2) return 2;
  return 1;
}

// ---------------------------------------------------------------------------
// OUTPUT A: 02 // CONTRIBUTION TOPOLOGY (1200 x 368)
// Architectural Obsidian & Molten Tungsten Voxel Sculpture
// ---------------------------------------------------------------------------

function buildContribCitySvg(stats, mode) {
  const T = STUDIO_TOKENS[mode];
  const W = 1200;
  const H = 368;
  const weeks = stats.weeks;
  const numWeeks = Math.max(weeks.length, 1);

  // Orthographic axonometric basis vectors engineered for full 53x7 clarity in 1200x368
  // Both vx.y > 0 and vy.y > 0 => nested loop (col 0..W-1, row 0..6) is exact painter's order!
  const vx = { x: 17.5, y: 1.28 };
  const vy = { x: -8.9, y: 6.55 };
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
  const originX = (W - (minRawX + maxRawX)) / 2;
  const originY = 148.0;

  const iso = (col, row, h = 0) => ({
    x: originX + col * vx.x + row * vy.x,
    y: originY + col * vx.y + row * vy.y - h,
  });

  // 3D Architectural Plinth Base
  const plinthDepth = 10.0;
  const pt0 = iso(padBackCol, padBackRow, -1.5);
  const pt1 = iso(padFrontCol, padBackRow, -1.5);
  const pt2 = iso(padFrontCol, padFrontRow, -1.5);
  const pt3 = iso(padBackCol, padFrontRow, -1.5);

  const plinthSvg = `
    <!-- Architectural Obsidian / Stone Plinth -->
    <g>
      <polygon points="${f1(pt3.x)},${f1(pt3.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)} ${f1(pt3.x)},${f1(pt3.y + plinthDepth)}" fill="${T.plinthLeft}" stroke="${T.plinthEdge}" stroke-width="0.75"/>
      <polygon points="${f1(pt2.x)},${f1(pt2.y)} ${f1(pt1.x)},${f1(pt1.y)} ${f1(pt1.x)},${f1(pt1.y + plinthDepth)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)}" fill="${T.plinthRight}" stroke="${T.plinthEdge}" stroke-width="0.75"/>
      <polygon points="${f1(pt0.x)},${f1(pt0.y)} ${f1(pt1.x)},${f1(pt1.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt3.x)},${f1(pt3.y)}" fill="${T.plinthTop}" stroke="${T.plinthEdge}" stroke-width="1"/>
      <polyline points="${f1(pt3.x)},${f1(pt3.y)} ${f1(pt2.x)},${f1(pt2.y)} ${f1(pt1.x)},${f1(pt1.y)}" fill="none" stroke="url(#cc-plinth-rim)" stroke-width="1.25" stroke-opacity="0.90"/>
      <polyline points="${f1(pt3.x)},${f1(pt3.y + plinthDepth)} ${f1(pt2.x)},${f1(pt2.y + plinthDepth)} ${f1(pt1.x)},${f1(pt1.y + plinthDepth)}" fill="none" stroke="${T.plinthRim}" stroke-width="0.75" stroke-opacity="0.45"/>
    </g>`;

  // Subtle etched isometric drafting grid lines on plinth deck
  const deckGridLines = [];
  for (let c = 0; c <= numWeeks; c += 4) {
    const a = iso(c - 0.12, padBackRow + 0.15, -1.4);
    const b = iso(c - 0.12, padFrontRow - 0.15, -1.4);
    deckGridLines.push(
      `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${T.plinthGrid}" stroke-width="0.7"/>`
    );
  }
  for (let r = 0; r <= 7; r += 1) {
    const a = iso(padBackCol + 0.25, r - 0.12, -1.4);
    const b = iso(padFrontCol - 0.25, r - 0.12, -1.4);
    deckGridLines.push(
      `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${T.plinthGrid}" stroke-width="0.65"/>`
    );
  }

  // Month axis labels aligned along front-bottom isometric bevel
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
      const p = iso(col + 0.4, 7.15, -plinthDepth - 6.0);
      monthLabels.push(
        `<text x="${f1(p.x)}" y="${f1(p.y)}" fill="${T.inkMuted}" fill-opacity="0.82" font-size="8.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}" transform="rotate(${f2(axisAngleDeg)} ${f1(p.x)} ${f1(p.y)})">${escXml(SHORT_MONTHS[(m - 1) % 12])}</text>`
      );
    }
  });

  // Weekday axis indicators on left isometric edge
  const weekdayLabels = [
    { r: 1, text: 'MON' },
    { r: 3, text: 'WED' },
    { r: 5, text: 'FRI' },
  ].map(({ r, text }) => {
    const p = iso(-2.05, r + 0.55, -2.5);
    return `<text x="${f1(p.x)}" y="${f1(p.y)}" text-anchor="end" fill="${T.inkMuted}" fill-opacity="0.78" font-size="7.8" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${text}</text>`;
  });

  // Render ALL 52/53 weeks x 7 days strictly back-to-front (exact painter's algorithm)
  const peakCount = Math.max(stats.peakDay.count, 1);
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
      const mat = T.tiers[tier];

      // Sculptural concave height ramp: base 3.4px, active 12px..86px
      let height = 3.4;
      if (count > 0) {
        const norm = Math.pow(count / peakCount, 0.72);
        height = 12 + norm * 74;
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

      const leftFace = `${f1(b3.x)},${f1(b3.y)} ${f1(b2.x)},${f1(b2.y)} ${f1(t2.x)},${f1(t2.y)} ${f1(t3.x)},${f1(t3.y)}`;
      const rightFace = `${f1(b2.x)},${f1(b2.y)} ${f1(b1.x)},${f1(b1.y)} ${f1(t1.x)},${f1(t1.y)} ${f1(t2.x)},${f1(t2.y)}`;
      const topFace = `${f1(t0.x)},${f1(t0.y)} ${f1(t1.x)},${f1(t1.y)} ${f1(t2.x)},${f1(t2.y)} ${f1(t3.x)},${f1(t3.y)}`;

      let extraFacade = '';
      if (tier >= 3 && height >= 36) {
        const floors = Math.min(5, Math.floor((height - 12) / 11.5));
        const lines = [];
        for (let fl = 1; fl <= floors; fl++) {
          const fy = fl * 11.0;
          lines.push(
            `<line x1="${f1(t3.x + ux.x * 0.14)}" y1="${f1(t3.y + ux.y * 0.14 + fy)}" x2="${f1(t3.x + ux.x * 0.86)}" y2="${f1(t3.y + ux.y * 0.86 + fy)}" stroke="${T.windowLine}" stroke-width="0.95" stroke-linecap="round"/>`
          );
        }
        // Crisp front corner machined edge bevel
        lines.push(
          `<line x1="${f1(t2.x)}" y1="${f1(t2.y)}" x2="${f1(b2.x)}" y2="${f1(b2.y)}" stroke="${mat.edge}" stroke-width="0.75" stroke-opacity="0.65"/>`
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
      if (day.date === stats.peakDay.date && count === stats.peakDay.count) {
        peakAnchor = { date: day.date, count, topCenter, height };
      }
      if (day.date === stats.todayDate && count > 0) {
        todayAnchor = { date: day.date, count, topCenter };
      }
    }
  }

  // Surgical Architectural Tungsten Telemetry Needles (1.5px core + soft 6px <rect> glow, userSpaceOnUse gradients!)
  const needleDefs = [];
  const needleNodes = [];
  const placedNeedles = [];

  function addTelemetryNeedle({ x, yBase, heightPx, isPrimary, delaySec, idSuffix }) {
    const yTop = Math.max(54, yBase - heightPx);
    const h = Math.max(12, yBase - yTop);
    const gradId = `cc-needle-${idSuffix}`;
    const coreW = isPrimary ? 1.5 : 1.1;
    const glowW = isPrimary ? 6.0 : 4.2;
    const glowOp = isPrimary ? T.needleGlowOp : (mode === 'dark' ? '0.20' : '0.16');

    needleDefs.push(`
    <linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" x1="${f1(x)}" y1="${f1(yBase)}" x2="${f1(x)}" y2="${f1(yTop)}">
      <stop offset="0%" stop-color="${T.needleCoreBase}" stop-opacity="0.96"/>
      <stop offset="48%" stop-color="${T.needleMidStop}" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="${T.needleMidStop}" stop-opacity="0.06"/>
    </linearGradient>`);

    needleNodes.push(`
      <g class="needle-pulse" style="animation-delay:${delaySec}s">
        <rect x="${f1(x - glowW / 2)}" y="${f1(yTop)}" width="${f1(glowW)}" height="${f1(h)}" rx="${f1(glowW / 2)}" fill="url(#${gradId})" opacity="${glowOp}" filter="url(#cc-needle-blur)"/>
        <rect x="${f1(x - coreW / 2)}" y="${f1(yTop)}" width="${f1(coreW)}" height="${f1(h)}" rx="0.6" fill="url(#${gradId})"/>
        <ellipse cx="${f1(x)}" cy="${f1(yBase)}" rx="${isPrimary ? '4.4' : '3.2'}" ry="${isPrimary ? '1.9' : '1.4'}" fill="${T.accentBright}" stroke="${T.accent}" stroke-width="0.65" opacity="0.92"/>
        <circle cx="${f1(x)}" cy="${f1(yTop)}" r="${isPrimary ? '2.3' : '1.6'}" fill="${T.accentBright}" stroke="${T.accent}" stroke-width="0.9" class="pinnacle-dot" style="animation-delay:${delaySec}s"/>
      </g>`);

    placedNeedles.push({ x, yBase, yTop });
    return { x, yBase, yTop };
  }

  let peakNeedleGeom = null;
  if (peakAnchor && peakAnchor.count > 0) {
    peakNeedleGeom = addTelemetryNeedle({
      x: peakAnchor.topCenter.x,
      yBase: peakAnchor.topCenter.y,
      heightPx: 46,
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
      heightPx: 38,
      isPrimary: true,
      delaySec: '0.85',
      idSuffix: 'today',
    });
  }

  // Up to 2 secondary peak spire filaments (only if spatially separated so skyline stays razor clean)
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
    const tooClose = placedNeedles.some((n) => Math.abs(n.x - t.topCenter.x) < 26);
    if (tooClose) continue;
    addTelemetryNeedle({
      x: t.topCenter.x,
      yBase: t.topCenter.y,
      heightPx: 30,
      isPrimary: false,
      delaySec: (0.45 + secIdx * 0.65).toFixed(2),
      idSuffix: `sec${secIdx}`,
    });
    secIdx += 1;
  }

  // Razor-sharp monospace callout pills (PEAK & TODAY)
  let peakCalloutSvg = '';
  let peakBoxRect = null;
  if (peakAnchor && peakNeedleGeom) {
    const px = peakNeedleGeom.x;
    const pyAnchor = peakNeedleGeom.yTop;
    const calloutText = `PEAK · ${peakAnchor.count} · ${formatShortDate(peakAnchor.date)}`;
    const pillW = 152;
    const pillH = 22;
    const placeRight = px < 800;
    const boxX = clamp(placeRight ? px + 24 : px - 24 - pillW, 224, W - pillW - 28);
    const boxY = clamp(pyAnchor - pillH / 2, 48, 138);
    const elbowX = placeRight ? boxX : boxX + pillW;
    const elbowY = boxY + pillH / 2;
    peakBoxRect = { x1: boxX, x2: boxX + pillW, y1: boxY, y2: boxY + pillH };

    peakCalloutSvg = `
      <g>
        <polyline points="${f1(px)},${f1(pyAnchor)} ${f1(px)},${f1(elbowY)} ${f1(elbowX)},${f1(elbowY)}" fill="none" stroke="${T.accent}" stroke-width="1" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>
        <rect x="${f1(boxX)}" y="${f1(boxY)}" width="${pillW}" height="${pillH}" rx="4" fill="${T.surface}" stroke="${T.accentStrongBorder}" stroke-width="1"/>
        <rect x="${f1(boxX + 8)}" y="${f1(boxY + 8.5)}" width="5" height="5" rx="1" fill="${T.accent}"/>
        <text x="${f1(boxX + 20)}" y="${f1(boxY + 14.3)}" fill="${T.inkPrimary}" font-size="8.9" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(calloutText)}</text>
      </g>`;
  }

  let todayCalloutSvg = '';
  if (todayAnchor && todayDistinctFromPeak && todayNeedleGeom) {
    const tx = todayNeedleGeom.x;
    const tyAnchor = todayNeedleGeom.yTop;
    const pillW = 104;
    const pillH = 22;
    const boxX = clamp(tx - pillW - 22, 680, W - pillW - 28);
    let boxY = clamp(tyAnchor - pillH / 2, 48, 176);

    // Prevent any overlap with Peak pill
    const collidesPeak =
      peakBoxRect &&
      boxX < peakBoxRect.x2 + 12 &&
      boxX + pillW > peakBoxRect.x1 - 12 &&
      boxY < peakBoxRect.y2 + 8 &&
      boxY + pillH > peakBoxRect.y1 - 8;
    if (collidesPeak) {
      boxY = clamp(peakBoxRect.y2 + 10, 82, 184);
    }
    const elbowY = boxY + pillH / 2;

    todayCalloutSvg = `
      <g>
        <polyline points="${f1(tx)},${f1(tyAnchor)} ${f1(tx)},${f1(elbowY)} ${f1(boxX + pillW)},${f1(elbowY)}" fill="none" stroke="${T.accent}" stroke-width="1" stroke-opacity="0.72" stroke-dasharray="2.5 2"/>
        <rect x="${f1(boxX)}" y="${f1(boxY)}" width="${pillW}" height="${pillH}" rx="4" fill="${T.surface}" stroke="${T.accentStrongBorder}" stroke-width="1"/>
        <circle cx="${f1(boxX + 11)}" cy="${f1(boxY + 11)}" r="2.6" fill="${T.accent}" class="pinnacle-dot"/>
        <text x="${f1(boxX + 20)}" y="${f1(boxY + 14.3)}" fill="${T.inkPrimary}" font-size="8.9" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">TODAY · ${todayAnchor.count}</text>
      </g>`;
  }

  // Upper-left open-sky Architectural Intensity Scale Legend (tiers 0..4)
  const legendSwatches = [0, 1, 2, 3, 4]
    .map((tierIdx, i) => {
      const mat = T.tiers[tierIdx];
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
      <rect x="28" y="52" width="178" height="24" rx="6" fill="${T.surface}" stroke="${T.border}" stroke-width="1"/>
      <text x="40" y="67" fill="${T.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">LESS</text>
      ${legendSwatches}
      <text x="194" y="67" text-anchor="end" fill="${T.inkMuted}" font-size="8.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">MORE</text>
    </g>
    <text x="${W - 28}" y="66.5" text-anchor="end" fill="${T.inkMuted}" fill-opacity="0.76" font-size="8.4" font-weight="600" letter-spacing="1.0" font-family="${FONT_MONO}">53W × 7D VOXEL TOPOLOGY · GRAPHQL</text>`;

  // Bottom 4-Column Unified Architectural KPI Bar (clean 1px dividers, ZERO garish colored left-bars)
  const streakUnit = stats.currentStreak === 1 ? 'DAY' : 'DAYS';
  const longestUnit = stats.longestStreak === 1 ? 'DAY' : 'DAYS';
  const streakSub =
    stats.currentStreak > 0
      ? `ACTIVE · ${formatShortDate(stats.streakLastDate)}`
      : `LAST · ${formatShortDate(stats.peakDay.date)}`;

  const kpis = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: formatNumber(stats.totalContributions),
      sub: `${formatNumber(stats.totalCommits)} COMMITS · ${stats.totalReposCreated} REPOS`,
      isAccent: true,
    },
    {
      label: 'CURRENT STREAK',
      value: `${stats.currentStreak} ${streakUnit}`,
      sub: streakSub,
      isAccent: false,
    },
    {
      label: 'LONGEST STREAK',
      value: `${stats.longestStreak} ${longestUnit}`,
      sub: `${stats.activeDays} ACTIVE DAYS`,
      isAccent: false,
    },
    {
      label: 'PEAK DAY OUTPUT',
      value: `${stats.peakDay.count} COMMITS`,
      sub: `${formatShortDate(stats.peakDay.date)} · ${stats.avgPerActiveDay.toFixed(1)}/DAY`,
      isAccent: true,
    },
  ];

  const kpiX = 28;
  const kpiY = 296;
  const kpiW = W - 56; // 1144
  const kpiH = 58;
  const colW = kpiW / 4; // 286

  const kpiCellsSvg = kpis
    .map((k, idx) => {
      const cx = kpiX + idx * colW;
      const divider =
        idx > 0
          ? `<line x1="${f1(cx)}" y1="${kpiY + 10}" x2="${f1(cx)}" y2="${kpiY + kpiH - 10}" stroke="${T.border}" stroke-width="1"/>`
          : '';
      const markerFill = k.isAccent ? T.accent : T.gunmetal;
      return `
      ${divider}
      <g>
        <rect x="${f1(cx + 18)}" y="${kpiY + 12.5}" width="4.5" height="4.5" rx="1" fill="${markerFill}"/>
        <text x="${f1(cx + 28)}" y="${kpiY + 17.5}" fill="${T.inkMuted}" font-size="8.4" font-weight="700" letter-spacing="1.0" font-family="${FONT_MONO}">${escXml(k.label)}</text>
        <text x="${f1(cx + 18)}" y="${kpiY + 42.5}" fill="${T.inkPrimary}" font-size="18.2" font-weight="800" letter-spacing="-0.3" font-family="${FONT_SANS}">${escXml(k.value)}</text>
        <text x="${f1(cx + colW - 18)}" y="${kpiY + 42}" text-anchor="end" fill="${T.inkMuted}" font-size="8.3" font-weight="600" letter-spacing="0.55" font-family="${FONT_MONO}">${escXml(k.sub)}</text>
      </g>`;
    })
    .join('');

  const kpiBarSvg = `
    <!-- Unified 4-Column Architectural KPI Strip -->
    <g>
      <rect x="${kpiX}" y="${kpiY}" width="${kpiW}" height="${kpiH}" rx="8" fill="${T.surface}" stroke="${T.border}" stroke-width="1"/>
      ${kpiCellsSvg}
    </g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="02 Contribution Topology — Live 3D Architectural Voxel Sculpture for ${escXml(USERNAME)} (${stats.totalContributions} contributions)">
  <defs>
    <clipPath id="cc-clip">
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14"/>
    </clipPath>
    <radialGradient id="cc-vignette" cx="50%" cy="42%" r="58%">
      <stop offset="0%" stop-color="${T.vignetteSpot}" stop-opacity="${T.vignetteOp}"/>
      <stop offset="100%" stop-color="${T.chassisBg}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cc-plinth-rim" gradientUnits="userSpaceOnUse" x1="${f1(pt3.x)}" y1="${f1(pt3.y)}" x2="${f1(pt1.x)}" y2="${f1(pt1.y)}">
      <stop offset="0%" stop-color="${T.plinthRim}" stop-opacity="0.55"/>
      <stop offset="52%" stop-color="${T.accent}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${T.plinthRim}" stop-opacity="0.55"/>
    </linearGradient>${needleDefs.join('')}
    <filter id="cc-needle-blur" x="-180%" y="-20%" width="460%" height="140%">
      <feGaussianBlur stdDeviation="2.4"/>
    </filter>
  </defs>

  <style>
    @keyframes needlePulse {
      0%, 100% { opacity: 0.96; }
      50% { opacity: 0.62; }
    }
    @keyframes pinnaclePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    .needle-pulse { animation: needlePulse 3.2s ease-in-out infinite; }
    .pinnacle-dot { animation: pinnaclePulse 2.4s ease-in-out infinite; }
  </style>

  <g clip-path="url(#cc-clip)">
    <rect x="0" y="0" width="${W}" height="${H}" fill="${T.chassisBg}"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#cc-vignette)"/>

    ${buildUnifiedHeader(W, T, '02', 'CONTRIBUTION TOPOLOGY', `SYNCED ${stats.syncedLabel}`)}
    ${legendSvg}
    ${plinthSvg}
    <g>${deckGridLines.join('')}</g>
    <g>${monthLabels.join('')}${weekdayLabels.join('')}</g>

    <!-- 3D Isometric Contribution Voxels (strict back-to-front painter's order) -->
    <g>${voxelParts.join('')}</g>

    <!-- Surgical Architectural Tungsten Telemetry Needles and Callouts -->
    ${peakCalloutSvg}
    ${todayCalloutSvg}
    <g>${needleNodes.join('')}</g>

    ${kpiBarSvg}
    ${buildCornerFiducials(W, H, T.fiducial)}
  </g>

  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="none" stroke="${T.border}" stroke-width="1"/>
</svg>`;

  validateSvgXml(svg, `contrib-city-${mode}.svg`);
  return svg;
}

// ---------------------------------------------------------------------------
// OUTPUT B: 03 // LIVE TELEMETRY (1200 x 264)
// Leica / Linear Precision Instrument (3 Hairline-Divided Columns)
// ---------------------------------------------------------------------------

function buildTelemetrySvg(stats, mode) {
  const T = STUDIO_TOKENS[mode];
  const W = 1200;
  const H = 264;

  // Column x-boundaries (strict 1px vertical architectural hairlines from y=40 to y=263)
  const col1End = 424;
  const col2End = 790;

  // --- COL 1 (0..424): Language Spectrum Dial (Cohesive Tungsten-to-Titanium Palette) ---
  const dcx = 98;
  const dcy = 158;
  const donutR = 50;
  const circumference = 2 * Math.PI * donutR;

  const langs = stats.topLanguages.length
    ? stats.topLanguages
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
      const color = T.langSpectrum[i] || T.langSpectrum[T.langSpectrum.length - 1];
      const seg = `<circle cx="${dcx}" cy="${dcy}" r="${donutR}" fill="none" stroke="${color}" stroke-width="10.5" stroke-dasharray="${f2(len)} ${f2(circumference - len)}" stroke-dashoffset="${f2(-runningOffset)}" transform="rotate(-90 ${dcx} ${dcy})"/>`;
      runningOffset += len + gapPx;
      return seg;
    })
    .join('\n      ');

  // Precision inner micrometer ticks around dial center
  const innerTicks = [];
  for (let i = 0; i < 24; i++) {
    const ang = (i * 15 * Math.PI) / 180;
    const r1 = 36.5;
    const r2 = i % 3 === 0 ? 40.0 : 38.4;
    innerTicks.push(
      `<line x1="${f1(dcx + Math.cos(ang) * r1)}" y1="${f1(dcy + Math.sin(ang) * r1)}" x2="${f1(dcx + Math.cos(ang) * r2)}" y2="${f1(dcy + Math.sin(ang) * r2)}" stroke="${T.donutTick}" stroke-width="${i % 3 === 0 ? '1.0' : '0.65'}"/>`
    );
  }

  const primaryLang = langs[0];

  // Tabular top-5 language legend (x = 186..400)
  const langRows = langs
    .map((l, idx) => {
      const y = 96 + idx * 31;
      const color = T.langSpectrum[idx] || T.langSpectrum[T.langSpectrum.length - 1];
      const barW = 214;
      const fillW = clamp((l.pct / 100) * barW, 5.0, barW);
      return `
      <g>
        <rect x="186" y="${y - 7.5}" width="6" height="6" rx="1.5" fill="${color}"/>
        <text x="198" y="${y}" fill="${T.inkPrimary}" font-size="10.8" font-weight="600" font-family="${FONT_SANS}">${escXml(truncateText(l.name, 14))}</text>
        <text x="400" y="${y}" text-anchor="end" fill="${T.inkSecondary}" font-size="10.0" font-weight="700" font-family="${FONT_MONO}">${l.pct.toFixed(1)}%</text>
        <rect x="186" y="${y + 6.5}" width="${barW}" height="2.8" rx="1.4" fill="${T.trackBg}"/>
        <rect x="186" y="${y + 6.5}" width="${f1(fillW)}" height="2.8" rx="1.4" fill="${color}"/>
      </g>`;
    })
    .join('');

  // --- COL 2 (424..790): Engineering Vitals (Monochrome + Subtle Tungsten Precision Bars) ---
  const vitals = [
    {
      label: 'YEARLY CONTRIBUTIONS',
      value: formatNumber(stats.totalContributions),
      detail: `${stats.totalCommits} COMMITS`,
      pct: clamp((Math.log10(stats.totalContributions + 10) / Math.log10(350)) * 88, 22, 95),
      isTungsten: true,
    },
    {
      label: 'PUBLIC REPOSITORIES',
      value: formatNumber(stats.publicRepoCount),
      detail: `${stats.languageCount} LANGS`,
      pct: clamp((stats.publicRepoCount / 16) * 100, 24, 94),
      isTungsten: false,
    },
    {
      label: 'ACTIVE BUILD DAYS',
      value: `${stats.activeDays} DAYS`,
      detail: `${stats.avgPerActiveDay.toFixed(1)}/DAY`,
      pct: clamp((stats.activeDays / 90) * 100 + 18, 22, 95),
      isTungsten: false,
    },
    {
      label: 'PEAK DAILY OUTPUT',
      value: `${stats.peakDay.count} MAX`,
      detail: `${stats.longestStreak}D STREAK`,
      pct: clamp((stats.peakDay.count / 20) * 100, 22, 95),
      isTungsten: true,
    },
  ];

  const vitalsX = col1End + 24; // 448
  const vitalsRight = col2End - 24; // 766
  const vitalsBarW = vitalsRight - vitalsX; // 318

  const vitalsSvg = vitals
    .map((v, idx) => {
      const y = 96 + idx * 40;
      const fillW = (v.pct / 100) * vitalsBarW;
      const gradId = v.isTungsten ? 'tel-bar-tungsten' : 'tel-bar-titanium';
      const capColor = v.isTungsten ? T.vitalTungstenCap : T.vitalMetalCap;
      const barY = y + 9;
      const q25 = vitalsX + vitalsBarW * 0.25;
      const q50 = vitalsX + vitalsBarW * 0.50;
      const q75 = vitalsX + vitalsBarW * 0.75;
      return `
      <g>
        <text x="${vitalsX}" y="${y}" fill="${T.inkMuted}" font-size="8.6" font-weight="700" letter-spacing="0.95" font-family="${FONT_MONO}">${escXml(v.label)}</text>
        <text x="${vitalsRight}" y="${y}" text-anchor="end" fill="${T.inkPrimary}" font-size="11.0" font-weight="700" font-family="${FONT_MONO}">${escXml(v.value)}<tspan fill="${T.inkMuted}" font-size="8.8" font-weight="600"> · ${escXml(v.detail)}</tspan></text>
        <rect x="${vitalsX}" y="${barY}" width="${vitalsBarW}" height="6" rx="3" fill="${T.trackBg}"/>
        <line x1="${f1(q25)}" y1="${barY}" x2="${f1(q25)}" y2="${barY + 6}" stroke="${T.trackTick}" stroke-width="0.8"/>
        <line x1="${f1(q50)}" y1="${barY}" x2="${f1(q50)}" y2="${barY + 6}" stroke="${T.trackTick}" stroke-width="0.8"/>
        <line x1="${f1(q75)}" y1="${barY}" x2="${f1(q75)}" y2="${barY + 6}" stroke="${T.trackTick}" stroke-width="0.8"/>
        <rect x="${vitalsX}" y="${barY}" width="${f1(fillW)}" height="6" rx="3" fill="url(#${gradId})"/>
        <rect x="${f1(vitalsX + fillW - 3)}" y="${barY + 0.75}" width="2.4" height="4.5" rx="1" fill="${capColor}" opacity="0.92"/>
      </g>`;
    })
    .join('');

  // --- COL 3 (790..1200): Recent Mission Log (Top 4 Recently Pushed Public Repos) ---
  const logX = col2End + 24; // 814
  const logW = W - 28 - logX; // 358

  const missionRows = stats.recentRepos
    .map((repo, idx) => {
      const y = 82 + idx * 40;
      const isLead = idx === 0;
      const isToday = repo.pushedLabel === 'TODAY';
      const dotColor = isLead ? T.accent : T.gunmetal;
      const badgeFill = isLead || isToday ? T.accentSoft : T.subRow;
      const badgeStroke = isLead || isToday ? T.accentBorder : T.border;
      const badgeText = isLead || isToday ? T.accent : T.inkMuted;
      return `
      <g transform="translate(${logX}, ${y})">
        <rect x="0" y="0" width="${logW}" height="33" rx="6" fill="${T.surface}" stroke="${T.border}" stroke-width="1"/>
        <circle cx="14" cy="16.5" r="${isLead ? '3.2' : '2.6'}" fill="${dotColor}"${isLead ? ' class="live-pulse"' : ''}/>
        <text x="26" y="20.4" fill="${T.inkPrimary}" font-size="11.1" font-weight="600" font-family="${FONT_SANS}">${escXml(truncateText(repo.name, 27))}</text>
        <text x="278" y="20.0" text-anchor="end" fill="${T.inkSecondary}" font-size="9.0" font-weight="600" font-family="${FONT_MONO}">${escXml(truncateText(repo.langName, 11))}</text>
        <rect x="286" y="7.5" width="64" height="18" rx="4" fill="${badgeFill}" stroke="${badgeStroke}" stroke-width="1"/>
        <text x="318" y="19.3" text-anchor="middle" fill="${badgeText}" font-size="8.2" font-weight="700" letter-spacing="0.45" font-family="${FONT_MONO}">${escXml(repo.pushedLabel)}</text>
      </g>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="03 Live Telemetry and Language Spectrum for ${escXml(USERNAME)}">
  <defs>
    <clipPath id="tel-clip">
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14"/>
    </clipPath>
    <radialGradient id="tel-vignette" cx="50%" cy="46%" r="60%">
      <stop offset="0%" stop-color="${T.vignetteSpot}" stop-opacity="${T.vignetteOp}"/>
      <stop offset="100%" stop-color="${T.chassisBg}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tel-bar-tungsten" gradientUnits="userSpaceOnUse" x1="${vitalsX}" y1="0" x2="${vitalsRight}" y2="0">
      <stop offset="0%" stop-color="${T.vitalTungstenFrom}"/>
      <stop offset="100%" stop-color="${T.vitalTungstenTo}"/>
    </linearGradient>
    <linearGradient id="tel-bar-titanium" gradientUnits="userSpaceOnUse" x1="${vitalsX}" y1="0" x2="${vitalsRight}" y2="0">
      <stop offset="0%" stop-color="${T.vitalMetalFrom}"/>
      <stop offset="100%" stop-color="${T.vitalMetalTo}"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes spinDial {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes livePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.34; }
    }
    .dial-spin { transform-origin: ${dcx}px ${dcy}px; animation: spinDial 48s linear infinite; }
    .live-pulse { animation: livePulse 2.4s ease-in-out infinite; }
  </style>

  <g clip-path="url(#tel-clip)">
    <rect x="0" y="0" width="${W}" height="${H}" fill="${T.chassisBg}"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#tel-vignette)"/>

    ${buildUnifiedHeader(W, T, '03', 'LIVE TELEMETRY', 'GRAPHQL · LIVE SYNC')}

    <!-- 1px Vertical Architectural Column Hairlines -->
    <line x1="${col1End}" y1="40" x2="${col1End}" y2="${H - 1}" stroke="${T.border}" stroke-width="1"/>
    <line x1="${col2End}" y1="40" x2="${col2End}" y2="${H - 1}" stroke="${T.border}" stroke-width="1"/>

    <!-- Column 1: Language Spectrum Dial -->
    <g>
      <text x="28" y="63" fill="${T.inkMuted}" font-size="9.0" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">LANGUAGE SPECTRUM</text>
      <text x="400" y="63" text-anchor="end" fill="${T.inkMuted}" font-size="8.6" font-weight="600" letter-spacing="0.7" font-family="${FONT_MONO}">${escXml(formatBytes(stats.totalLangBytes))} INDEXED</text>

      <!-- Precision Segmented Donut Dial -->
      <circle cx="${dcx}" cy="${dcy}" r="62.5" fill="none" stroke="${T.donutCompass}" stroke-width="1" stroke-dasharray="1.5 6" class="dial-spin"/>
      <circle cx="${dcx}" cy="${dcy}" r="${donutR}" fill="none" stroke="${T.donutRingBg}" stroke-width="10.5"/>
      <g>
      ${donutSegments}
      </g>
      <circle cx="${dcx}" cy="${dcy}" r="34.5" fill="${T.donutCore}"/>
      <g>${innerTicks.join('')}</g>
      <text x="${dcx}" y="${dcy - 0.5}" text-anchor="middle" fill="${T.inkPrimary}" font-size="17.2" font-weight="800" letter-spacing="-0.3" font-family="${FONT_SANS}">${primaryLang.pct.toFixed(1)}%</text>
      <text x="${dcx}" y="${dcy + 12.5}" text-anchor="middle" fill="${T.accent}" font-size="7.8" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">${escXml(truncateText(primaryLang.name.toUpperCase(), 11))}</text>

      <!-- Tabular Top-5 Legend -->
      ${langRows}
    </g>

    <!-- Column 2: Engineering Vitals -->
    <g>
      <text x="${vitalsX}" y="63" fill="${T.inkMuted}" font-size="9.0" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">ENGINEERING VITALS</text>
      <text x="${vitalsRight}" y="63" text-anchor="end" fill="${T.inkMuted}" font-size="8.6" font-weight="600" letter-spacing="0.7" font-family="${FONT_MONO}">52W WINDOW</text>
      ${vitalsSvg}
    </g>

    <!-- Column 3: Recent Mission Log -->
    <g>
      <text x="${logX}" y="63" fill="${T.inkMuted}" font-size="9.0" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">RECENT MISSION LOG</text>
      <text x="${W - 28}" y="63" text-anchor="end" fill="${T.inkMuted}" font-size="8.6" font-weight="600" letter-spacing="0.7" font-family="${FONT_MONO}">PUBLIC REPOS</text>
      ${missionRows}
    </g>

    ${buildCornerFiducials(W, H, T.fiducial)}
  </g>

  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="none" stroke="${T.border}" stroke-width="1"/>
</svg>`;

  validateSvgXml(svg, `telemetry-${mode}.svg`);
  return svg;
}

// ---------------------------------------------------------------------------
// SEED SNAKE SVG (Obsidian & Molten Tungsten — overwritten by Platane/snk in Actions)
// ---------------------------------------------------------------------------

function buildSeedSnakeSvg(stats, mode) {
  const T = STUDIO_TOKENS[mode];
  const W = 1200;
  const H = 172;
  const weeks = stats.weeks;
  const numWeeks = Math.max(weeks.length, 52);
  const cell = 19.6;
  const size = 14.4;
  const gridW = numWeeks * cell;
  const startX = (W - gridW) / 2;
  const startY = 28;
  const peak = Math.max(stats.peakDay.count, 1);

  const cells = [];
  for (let c = 0; c < weeks.length; c++) {
    for (const d of weeks[c].contributionDays || []) {
      const tier = getContributionTier(d.contributionCount, peak, false);
      const x = startX + c * cell;
      const y = startY + d.weekday * cell;
      cells.push(
        `<rect x="${f1(x)}" y="${f1(y)}" width="${size}" height="${size}" rx="3" fill="${T.snakeDots[tier]}"/>`
      );
    }
  }

  // Serpentine path across the 53x7 matrix for animated seed preview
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
      const r = idx === 0 ? 6.5 : Math.max(3.8, 6.0 - idx * 0.52);
      const fill = idx === 0 ? T.snakeHead : T.snakeBody;
      const strokeAttr = idx === 0 ? ` stroke="${T.snakeHeadStroke}" stroke-width="1.2"` : '';
      const op = (1 - idx * 0.14).toFixed(2);
      return `<circle r="${r}" fill="${fill}"${strokeAttr} opacity="${op}"><animateMotion dur="22s" begin="-${delay}s" repeatCount="indefinite" path="${snakePathD}"/></circle>`;
    })
    .join('\n    ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="06 Contribution Matrix Snake for ${escXml(USERNAME)}">
  <defs>
    <clipPath id="snk-clip">
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14"/>
    </clipPath>
  </defs>
  <g clip-path="url(#snk-clip)">
    <rect x="0" y="0" width="${W}" height="${H}" fill="${T.chassisBg}"/>
    <text x="${f1(startX)}" y="18" fill="${T.inkMuted}" font-size="8.6" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}"><tspan fill="${T.accent}">06</tspan> // CONTRIBUTION MATRIX SNAKE</text>
    <text x="${f1(startX + gridW - 4)}" y="18" text-anchor="end" fill="${T.inkMuted}" font-size="8.4" font-weight="600" letter-spacing="0.9" font-family="${FONT_MONO}">SYNCED ${escXml(stats.syncedLabel.slice(0, 10))}</text>
    <g>${cells.join('')}</g>
    <g>
    ${segments}
    </g>
    ${buildCornerFiducials(W, H, T.fiducial)}
  </g>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="none" stroke="${T.border}" stroke-width="1"/>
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

  // Seed snake SVGs ONLY if absent or explicitly forced via --force-snake
  // (Platane/snk/svg-only@v3 overwrites snake-{dark,light}.svg on GitHub Actions runs)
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
