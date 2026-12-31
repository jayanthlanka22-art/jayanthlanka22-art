/**
 * Shared Live GitHub Studio Data Fetcher & Analytics Engine
 * Repository: jayanthlanka22-art/jayanthlanka22-art
 *
 * Zero external npm dependencies (Node 20+/22+ built-in fetch + fs + child_process).
 * Auth resolution (NEVER logs or exposes any token):
 *   1. CI / GitHub Actions: uses process.env.GITHUB_TOKEN (or GH_TOKEN) via GraphQL + REST fetch.
 *   2. Local workstation: falls back cleanly to GitHub CLI (`gh.cmd` / `gh`) via stdin JSON.
 */

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

export const DEFAULT_USERNAME = process.env.GITHUB_USERNAME || 'jayanthlanka22-art';

export const SHORT_MONTHS = Object.freeze([
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
]);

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
        isArchived
        description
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
        repositoryTopics(first: 10) {
          nodes {
            topic {
              name
            }
          }
        }
      }
    }
  }
}
`;

// Non-code documentation pseudo-languages that should not masquerade as a primary engineering stack
const NON_CODE_LANGUAGES = new Set([
  'markdown',
  'text',
  'rich text format',
  'roff',
  'tex',
]);

// Explicit archive / meta-index repo names excluded from the engineering mission log
const EXCLUDED_MISSION_REPOS = new Set([
  'project-no-000',
]);

// Topic / keyword -> clean canonical engineering stack label
const TOPIC_LANGUAGE_RULES = [
  { match: /^(typescript|ts|tsx)$/i, label: 'TypeScript' },
  { match: /^(kotlin|android-kotlin|jetpack-compose)$/i, label: 'Kotlin' },
  { match: /^(java|core-java|java-projects|java-streams|spring|spring-boot)$/i, label: 'Java' },
  { match: /^(javascript|js|nodejs|node|express|react|nextjs|threejs)$/i, label: 'JavaScript' },
  { match: /^(python|py|pytorch|fastapi|django)$/i, label: 'Python' },
  { match: /^(rust|cargo)$/i, label: 'Rust' },
  { match: /^(cpp|c\+\+|vulkan|opengl|filament)$/i, label: 'C++' },
  { match: /^(glsl|hlsl|shader|shaders|webgl|webgl2)$/i, label: 'GLSL' },
  { match: /^(csharp|c#|unity)$/i, label: 'C#' },
  { match: /^(go|golang)$/i, label: 'Go' },
  { match: /^(blender|3d|pbr|gltf)$/i, label: 'Blender 3D' },
];

// ============================================================================
// Formatting Helpers
// ============================================================================

export function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  if (b >= 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${b} B`;
}

export function formatUtcTimestamp(date) {
  const d = date instanceof Date ? date : new Date(date);
  const iso = d.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export function formatShortDate(isoDateStr) {
  if (!isoDateStr || isoDateStr.length < 10) return 'N/A';
  const m = parseInt(isoDateStr.slice(5, 7), 10);
  const d = isoDateStr.slice(8, 10);
  return `${SHORT_MONTHS[(m - 1) % 12] || 'UNK'} ${d}`;
}

export function formatRelativePush(pushedAtIso, nowDate = new Date()) {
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

// ============================================================================
// Smart Stack Inference & Mission Log Filtering
// ============================================================================

function getTopicNames(repo) {
  const nodes = repo?.repositoryTopics?.nodes || [];
  return nodes
    .map((n) => n?.topic?.name)
    .filter((name) => typeof name === 'string' && name.length > 0);
}

function getRealCodeEdges(repo) {
  const edges = repo?.languages?.edges || [];
  return edges.filter((e) => {
    const name = e?.node?.name;
    const size = Number(e?.size || 0);
    return name && size > 0 && !NON_CODE_LANGUAGES.has(name.toLowerCase());
  });
}

/**
 * Determine whether a repository contains real indexed source code (not just docs/Markdown).
 */
export function hasRealCodeLanguage(repo) {
  const primary = repo?.primaryLanguage?.name;
  if (primary && !NON_CODE_LANGUAGES.has(primary.toLowerCase())) {
    return true;
  }
  return getRealCodeEdges(repo).length > 0;
}

/**
 * Infer a clean canonical engineering language for any repository.
 * NEVER returns 'Markdown' — falls back to indexed languages, repositoryTopics,
 * repo name / description hints, and finally 'Code'.
 */
export function inferRepoLanguage(repo) {
  const primary = repo?.primaryLanguage?.name;
  if (primary && !NON_CODE_LANGUAGES.has(primary.toLowerCase())) {
    return primary;
  }

  const codeEdges = getRealCodeEdges(repo);
  if (codeEdges.length > 0) {
    return codeEdges[0].node.name;
  }

  const topics = getTopicNames(repo);
  for (const rule of TOPIC_LANGUAGE_RULES) {
    if (topics.some((t) => rule.match.test(t))) {
      return rule.label;
    }
  }

  const combinedText = `${repo?.name || ''} ${repo?.description || ''}`;
  if (/\btypescript\b/i.test(combinedText)) return 'TypeScript';
  if (/\bkotlin\b/i.test(combinedText)) return 'Kotlin';
  if (/\bjava\b/i.test(combinedText)) return 'Java';
  if (/\bjavascript\b|\breact\b|\bnode\.?js\b/i.test(combinedText)) return 'JavaScript';
  if (/\bpython\b/i.test(combinedText)) return 'Python';
  if (/\brust\b/i.test(combinedText)) return 'Rust';
  if (/\bvulkan\b|\bc\+\+\b/i.test(combinedText)) return 'C++';
  if (/\bblender\b|\bpbr\b/i.test(combinedText)) return 'Blender 3D';

  return 'Code';
}

function isArchiveOnlyHub(repo) {
  if (!repo) return true;
  const lowerName = String(repo.name || '').toLowerCase();
  if (repo.isArchived || EXCLUDED_MISSION_REPOS.has(lowerName)) {
    return true;
  }
  const topics = getTopicNames(repo).map((t) => t.toLowerCase());
  const desc = String(repo.description || '').toLowerCase();
  const hasCode = hasRealCodeLanguage(repo);
  if (!hasCode && (topics.includes('archive') || /\barchive hub\b|\bmoved to\b/.test(desc))) {
    return true;
  }
  return false;
}

// ============================================================================
// GitHub API Transport (GITHUB_TOKEN fetch + local gh.cmd fallback)
// ============================================================================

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

async function fetchRawGitHubData(login) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  let gqlData = null;
  let restRepos = [];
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
        const parsed = await restResp.json();
        if (Array.isArray(parsed)) restRepos = parsed;
      }
    } catch {
      // Supplementary REST call is optional; GraphQL already returns repository nodes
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
      const parsed = JSON.parse(rawRest);
      if (Array.isArray(parsed)) restRepos = parsed;
    } catch {
      // Non-fatal; GraphQL repos already fetched
    }
  }

  if (!gqlData) {
    throw new Error(`No GitHub user data returned for "${login}"`);
  }

  return { user: gqlData, restRepos, authSource };
}

// ============================================================================
// Live Analytics Computation
// ============================================================================

export function computeStudioAnalytics(user, restRepos = [], nowDate = new Date(), login = DEFAULT_USERNAME) {
  const cc = user.contributionsCollection || {};
  const calendar = cc.contributionCalendar || {};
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
  let peakDay = {
    date: flatDays[flatDays.length - 1]?.date || '',
    count: 0,
    col: 0,
    weekday: 0,
  };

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

  // Current streak backwards from today (if today is 0, keep active streak through yesterday)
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
        langMap.set(name, { name, bytes: size });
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

  // Smart Mission Log: exclude profile meta-repo & archive-only hubs, prioritize real code repos
  const eligibleRepos = gqlRepos.filter((r) => {
    const lower = String(r.name || '').toLowerCase();
    if (lower === String(login).toLowerCase()) return false;
    if (isArchiveOnlyHub(r)) return false;
    return true;
  });

  const rankedRepos = [...eligibleRepos].sort((a, b) => {
    const aReal = hasRealCodeLanguage(a) ? 1 : 0;
    const bReal = hasRealCodeLanguage(b) ? 1 : 0;
    if (aReal !== bReal) return bReal - aReal;

    const aTime = new Date(a.pushedAt || 0).getTime();
    const bTime = new Date(b.pushedAt || 0).getTime();
    if (aTime !== bTime) return bTime - aTime;

    const aBytes = getRealCodeEdges(a).reduce((s, e) => s + Number(e.size || 0), 0);
    const bBytes = getRealCodeEdges(b).reduce((s, e) => s + Number(e.size || 0), 0);
    return bBytes - aBytes;
  });

  const recentRepos = rankedRepos.slice(0, 4).map((r) => ({
    name: r.name,
    pushedAt: r.pushedAt,
    pushedLabel: formatRelativePush(r.pushedAt, nowDate),
    stars: Number(r.stargazerCount || 0),
    langName: inferRepoLanguage(r),
    hasRealCode: hasRealCodeLanguage(r),
    topics: getTopicNames(r),
  }));

  return {
    username: user.login || login,
    name: user.name || login,
    followers: Number(user.followers?.totalCount || 0),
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

/**
 * Fetch live GitHub GraphQL + REST data and return normalized Studio analytics.
 *
 * @param {object} [options]
 * @param {string} [options.login] - GitHub username (defaults to GITHUB_USERNAME or 'jayanthlanka22-art')
 * @param {Date} [options.nowDate] - Timestamp anchor (defaults to new Date())
 * @returns {Promise<object>} Studio analytics payload with `authSource` metadata
 */
export async function fetchGitHubStudioData(options = {}) {
  const login = options.login || DEFAULT_USERNAME;
  const nowDate = options.nowDate instanceof Date ? options.nowDate : new Date();
  const { user, restRepos, authSource } = await fetchRawGitHubData(login);
  const analytics = computeStudioAnalytics(user, restRepos, nowDate, login);
  return {
    ...analytics,
    authSource,
  };
}
