#!/usr/bin/env node
/**
 * Jayanth Lanka — GitHub Profile v2 Static SVG Visuals Generator
 * Generates pure native SVG assets (zero <script>, zero <foreignObject>, zero external URLs):
 *  - hero-{dark,light}.svg         (1200x390, 24-frame true 3D PBR spinning Torus Knot + Geodesic Gimbal)
 *  - ironflight-{dark,light}.svg   (1200x300, Cinema Flagship Teaser w/ 3D sweeping radar & Arc-Reactor HUD)
 *  - pipeline-{dark,light}.svg     (1200x280, Animated Blender Shader-Node Graph w/ S-curve noodles & orbs)
 *  - footer-{dark,light}.svg       (1200x122, Seamless CSS-animated Harmonic Wave Horizon)
 *  - pill-{portfolio,linkedin,x,instagram,email}-{dark,light}.svg (154x40 crisp uniform social pills)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '..', 'assets');

// ============================================================================
// UTILITIES: XML Escaping, Compact Formatting, Vector Math, ACES Tone Mapping
// ============================================================================

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n) {
  const s = n.toFixed(1);
  if (s === '-0.0' || s === '0.0') return '0';
  return s.endsWith('.0') ? s.slice(0, -2) : s;
}

function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function vLen(a) { return Math.hypot(a[0], a[1], a[2]); }
function vNorm(a) {
  const l = vLen(a) || 1e-9;
  return [a[0] / l, a[1] / l, a[2] / l];
}

function rotX(v, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}
function rotY(v, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
function rotZ(v, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
}

function acesToneMap(x) {
  const v = Math.max(0, x);
  return Math.min(1, Math.max(0, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14)));
}

function rgbLinearToHex(r, g, b) {
  // ACES Filmic -> sRGB gamma (2.2)
  const sr = Math.pow(acesToneMap(r), 1 / 2.2);
  const sg = Math.pow(acesToneMap(g), 1 / 2.2);
  const sb = Math.pow(acesToneMap(b), 1 / 2.2);
  const toByte = (x) => Math.max(0, Math.min(255, Math.round(x * 255))).toString(16).padStart(2, '0');
  return `#${toByte(sr)}${toByte(sg)}${toByte(sb)}`;
}

// ============================================================================
// 3D GEOMETRY: Torus Knot (p=2, q=3) & 3-Fold-Aligned Icosahedron Gimbal Cage
// ============================================================================

function buildTorusKnotGeometry(U = 40, V = 6) {
  // Exact 2-fold rotational symmetry around X-axis (mapped to vertical Y-axis for true 3D turntable!)
  // Because p=2, q=3, U is even (40), V is even (6): u -> -u maps (x,y,z) -> (x,-y,-z) exactly!
  const R = 0.94;
  const rLoop = 0.40;
  const rTube = 0.255;

  const spineAt = (u) => {
    const rr = R + rLoop * Math.cos(3 * u);
    const x0 = rr * Math.cos(2 * u);
    const y0 = rr * Math.sin(2 * u);
    const z0 = rLoop * Math.sin(3 * u) * 1.18;
    // Map symmetry X-axis -> vertical Y-axis so spinning around Y by 180 deg loops seamlessly!
    return [z0, x0, y0];
  };

  const spine = [];
  const rings = [];
  const eps = 1e-4;

  for (let i = 0; i < U; i++) {
    const u = (i / U) * Math.PI * 2;
    const p = spineAt(u);
    spine.push(p);

    const pNext = spineAt(u + eps);
    const pPrev = spineAt(u - eps);
    const T = vNorm(vSub(pNext, pPrev));

    // Radial vector from torus core circle in mapped coordinates
    const corePt = [0, R * Math.cos(2 * u), R * Math.sin(2 * u)];
    const D = vNorm(vSub(p, corePt));
    const Vvec = vNorm(vCross(T, D));
    const Uvec = vNorm(vCross(Vvec, T));

    const ring = [];
    for (let j = 0; j < V; j++) {
      // Half-step offset preserves mirror symmetry under u -> -u (j <-> V-1-j)
      const phi = ((j + 0.5) / V) * Math.PI * 2;
      const offset = vAdd(vScale(Uvec, Math.cos(phi) * rTube), vScale(Vvec, Math.sin(phi) * rTube));
      ring.push(vAdd(p, offset));
    }
    rings.push(ring);
  }

  const quads = [];
  for (let i = 0; i < U; i++) {
    const iNext = (i + 1) % U;
    const pMid = vScale(vAdd(spine[i], spine[iNext]), 0.5);

    for (let j = 0; j < V; j++) {
      const jNext = (j + 1) % V;
      let v0 = rings[i][j];
      let v1 = rings[iNext][j];
      let v2 = rings[iNext][jNext];
      let v3 = rings[i][jNext];

      const center = vScale(vAdd(vAdd(v0, v1), vAdd(v2, v3)), 0.25);
      let normal = vNorm(vCross(vSub(v1, v0), vSub(v2, v0)));
      const outDir = vSub(center, pMid);
      if (vDot(normal, outDir) < 0) {
        normal = vScale(normal, -1);
        const tmp = v1;
        v1 = v3;
        v3 = tmp;
      }

      quads.push({
        verts: [v0, v1, v2, v3],
        normal,
        center,
        band: j % 2,
      });
    }
  }

  return quads;
}

function buildAlignedIcosahedronCage(radius = 1.96) {
  // Standard golden-ratio icosahedron already has EXACT 2-fold (180 deg) rotational symmetry around Y!
  const phi = (1 + Math.sqrt(5)) / 2;
  const verts = [
    [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
    [ 0, -1,  phi], [ 0,  1,  phi], [ 0, -1, -phi], [ 0,  1, -phi],
    [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1],
  ].map((v) => vScale(vNorm(v), radius));

  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  const edgeSet = new Set();
  const edges = [];
  for (const [a, b, c] of faces) {
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const key = p < q ? `${p}-${q}` : `${q}-${p}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([p, q]);
      }
    }
  }

  return { verts, edges };
}

function renderTurntableFrames(isDark, frameCount = 24) {
  const knotQuads = buildTorusKnotGeometry(36, 6); // 216 quads (~104 visible/frame), exact 2-fold Y symmetry
  const cage = buildAlignedIcosahedronCage(1.94);

  const scalePx = 76.5;
  const camDist = 6.2;

  // Heroic camera tilt looking slightly down onto the spinning vertical-Y turntable
  const tiltX = 0.34;
  const tiltZ = -0.18;

  const worldTilt = (v) => rotZ(rotX(v, tiltX), tiltZ);
  // Local coordinates centered at (0,0) inside parent <g transform="translate(974,212)">
  const project = (v) => {
    const persp = camDist / (camDist - v[2]); // +z is closer to camera
    return [v[0] * scalePx * persp, v[1] * scalePx * persp, v[2]];
  };

  // High-contrast metallic Cycles studio lighting rig (SVG coords: -Y is up, +Z is toward viewer)
  const L_ember  = vNorm([-0.78, -0.58, 0.38]); // Key: molten ember #FF7A18 (upper-left)
  const L_rose   = vNorm([-0.55,  0.74, 0.32]); // Bounce: vivid crimson #F43F5E (lower-left)
  const L_violet = vNorm([ 0.72, -0.52, 0.35]); // Fill: electric violet #A855F7 (upper-right)
  const L_cyan   = vNorm([ 0.86,  0.48, 0.16]); // Rim: cyan #22D3EE (lower-right edge)

  // Saturated linear RGB light colors calibrated for metallic PBR + ACES Filmic
  const C_ember  = [1.00, 0.24, 0.015];
  const C_rose   = [0.95, 0.03, 0.22];
  const C_violet = [0.42, 0.08, 1.00];
  const C_cyan   = [0.01, 0.68, 0.98];
  const C_specW  = [1.00, 0.84, 0.66];

  // Deep obsidian-titanium metallic base so lit facets & speculars EXPLODE with contrast in BOTH dark & light modes
  const baseAmbient = isDark ? [0.012, 0.008, 0.036] : [0.018, 0.012, 0.052];
  const strokeFacet = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.28)';
  const backCageStroke = isDark ? '#A78BFA' : '#6366F1';
  const frontCageStroke = isDark ? '#38BDF8' : '#0284C7';
  const nodeHot = isDark ? '#FF8C42' : '#EA580C';
  const nodeCool = isDark ? '#67E8F9' : '#0284C7';

  const framesXml = [];
  let totalVisiblePolys = 0;

  const basePhase = Math.PI * 0.44; // Start Frame 0 at the iconic heroic 3/4 wide trefoil showcase angle!

  for (let f = 0; f < frameCount; f++) {
    // 180 deg (PI) around vertical Y-axis over 24 frames = exact 7.5 deg/frame true 3D turntable!
    const spinKnot = basePhase + (f / frameCount) * Math.PI;
    const spinCage = -basePhase * 0.5 - (f / frameCount) * Math.PI; // Counter-rotating outer geodesic gimbal cage!

    // 1. Transform & split cage edges into back (z < 0) and front (z >= 0)
    const cageWorld = cage.verts.map((v) => worldTilt(rotY(v, spinCage)));
    const cageProj = cageWorld.map(project);

    let backPath = '';
    let frontPath = '';
    for (const [a, b] of cage.edges) {
      const zMid = (cageWorld[a][2] + cageWorld[b][2]) * 0.5;
      const seg = `M${fmt(cageProj[a][0])},${fmt(cageProj[a][1])}L${fmt(cageProj[b][0])},${fmt(cageProj[b][1])}`;
      if (zMid < 0) backPath += seg;
      else frontPath += seg;
    }

    // 2. Transform, backface-cull, PBR-shade, and painter-sort Torus Knot quads
    const visibleQuads = [];
    for (const q of knotQuads) {
      const nWorld = worldTilt(rotY(q.normal, spinKnot));
      const cWorld = worldTilt(rotY(q.center, spinKnot));

      // Perspective view vector from facet centroid to camera at (0, 0, camDist)
      const Vdir = vNorm([-cWorld[0], -cWorld[1], camDist - cWorld[2]]);
      const NdotV = vDot(nWorld, Vdir);
      if (NdotV <= 0.0) continue; // Strict backface cull

      const pts = q.verts.map((v) => project(worldTilt(rotY(v, spinKnot))));

      // Focused metallic PBR lighting lobes (prevents pastel washout, maximizes sculptural contrast!)
      const dEmber  = Math.pow(Math.max(0, vDot(nWorld, L_ember)), 1.75);
      const dRose   = Math.pow(Math.max(0, vDot(nWorld, L_rose)), 1.85);
      const dViolet = Math.pow(Math.max(0, vDot(nWorld, L_violet)), 1.75);
      const dCyan   = Math.pow(Math.max(0, vDot(nWorld, L_cyan)), 1.9);

      // Sharp Blinn-Phong metallic clearcoat specular highlights
      const H1 = vNorm(vAdd(L_ember, Vdir));
      const H2 = vNorm(vAdd(L_violet, Vdir));
      const H3 = vNorm(vAdd(L_cyan, Vdir));
      const s1 = Math.pow(Math.max(0, vDot(nWorld, H1)), 36);
      const s2 = Math.pow(Math.max(0, vDot(nWorld, H2)), 28);
      const s3 = Math.pow(Math.max(0, vDot(nWorld, H3)), 24);

      // Dramatic Schlick Fresnel cyan rim along grazing silhouettes
      const fresnel = Math.pow(1 - Math.max(0, Math.min(1, NdotV)), 2.9);
      // Subtle machined armor facet banding
      const bandBoost = q.band === 0 ? 1.05 : 0.84;

      // Strong depth cue: back loops fall slightly into moody shadow while front loops gleam!
      const depthShade = 0.62 + 0.44 * Math.max(0, Math.min(1, (cWorld[2] + 1.5) / 3.0));

      let r = baseAmbient[0]
        + (dEmber * 1.15 * C_ember[0] + dRose * 0.56 * C_rose[0] + dViolet * 0.62 * C_violet[0] + dCyan * 0.40 * C_cyan[0]) * bandBoost
        + fresnel * 0.72 * C_cyan[0]
        + s1 * 1.35 * C_specW[0] + s2 * 0.52 * C_violet[0] + s3 * 0.68 * C_cyan[0];

      let g = baseAmbient[1]
        + (dEmber * 1.15 * C_ember[1] + dRose * 0.56 * C_rose[1] + dViolet * 0.62 * C_violet[1] + dCyan * 0.40 * C_cyan[1]) * bandBoost
        + fresnel * 0.72 * C_cyan[1]
        + s1 * 1.35 * C_specW[1] + s2 * 0.52 * C_violet[1] + s3 * 0.68 * C_cyan[1];

      let b = baseAmbient[2]
        + (dEmber * 1.15 * C_ember[2] + dRose * 0.56 * C_rose[2] + dViolet * 0.62 * C_violet[2] + dCyan * 0.40 * C_cyan[2]) * bandBoost
        + fresnel * 0.72 * C_cyan[2]
        + s1 * 1.35 * C_specW[2] + s2 * 0.52 * C_violet[2] + s3 * 0.68 * C_cyan[2];

      r *= depthShade;
      g *= depthShade;
      b *= depthShade;

      const x0 = Math.round(pts[0][0] * 10) / 10;
      const y0 = Math.round(pts[0][1] * 10) / 10;
      const x1 = Math.round(pts[1][0] * 10) / 10;
      const y1 = Math.round(pts[1][1] * 10) / 10;
      const x2 = Math.round(pts[2][0] * 10) / 10;
      const y2 = Math.round(pts[2][1] * 10) / 10;
      const x3 = Math.round(pts[3][0] * 10) / 10;
      const y3 = Math.round(pts[3][1] * 10) / 10;

      const dStr = `M${fmt(x0)} ${fmt(y0)}l${fmt(x1 - x0)} ${fmt(y1 - y0)} ${fmt(x2 - x1)} ${fmt(y2 - y1)} ${fmt(x3 - x2)} ${fmt(y3 - y2)}z`;

      visibleQuads.push({
        z: cWorld[2],
        dStr,
        fill: rgbLinearToHex(r, g, b),
      });
    }

    // Painter's sort: farthest (smallest z) first, closest (largest z) last
    visibleQuads.sort((a, b) => a.z - b.z);
    totalVisiblePolys += visibleQuads.length;

    // Front gimbal cage vertex nodes (only z > 0.25 for crisp foreground depth sparkle)
    const frontNodes = [];
    for (let vi = 0; vi < cageWorld.length; vi++) {
      if (cageWorld[vi][2] > 0.2) {
        const isHot = vi % 3 === 0;
        frontNodes.push(`<circle cx="${fmt(cageProj[vi][0])}" cy="${fmt(cageProj[vi][1])}" r="${isHot ? '2.7' : '1.9'}" fill="${isHot ? nodeHot : nodeCool}"/>`);
      }
    }

    const polyStr = visibleQuads
      .map((q) => `<path d="${q.dStr}" fill="${q.fill}"/>`)
      .join('');

    framesXml.push(
      `<g class="f f${f}">` +
      `<path d="${backPath}" fill="none" stroke="${backCageStroke}" stroke-width="0.9" stroke-opacity="${isDark ? '0.24' : '0.22'}" stroke-dasharray="3 3"/>` +
      `<g stroke="${strokeFacet}" stroke-width="0.55" stroke-linejoin="round">${polyStr}</g>` +
      `<path d="${frontPath}" fill="none" stroke="${frontCageStroke}" stroke-width="1.15" stroke-opacity="${isDark ? '0.62' : '0.52'}"/>` +
      frontNodes.join('') +
      `</g>`
    );
  }

  return {
    framesXml: framesXml.join('\n'),
    avgPolysPerFrame: Math.round(totalVisiblePolys / frameCount),
    frameCount,
  };
}

// ============================================================================
// 1. HERO SVG (1200 x 390) — TRUE 24-FRAME 3D SPINNING TURNTABLE HERO
// ============================================================================

function generateHeroSvg(mode) {
  const isDark = mode === 'dark';
  const frameCount = 24;
  const durSec = 2.88; // 24 * 0.12s = 2.88s exact loop (zero rounding drift)
  const stepSec = durSec / frameCount;

  const { framesXml, avgPolysPerFrame } = renderTurntableFrames(isDark, frameCount);

  // Perspective floor grid (vanishing point slightly behind turntable)
  const vpX = 918;
  const vpY = 236;
  const gridColor = isDark ? '#A78BFA' : '#6366F1';
  const gridBaseOp = isDark ? 0.13 : 0.10;
  let floorLines = '';
  for (let x = -340; x <= 2360; x += 112) {
    floorLines += `<line x1="${vpX}" y1="${vpY}" x2="${x}" y2="394" stroke="${gridColor}" stroke-width="0.85" stroke-opacity="${gridBaseOp}"/>`;
  }
  const hSteps = 9;
  for (let i = 1; i <= hSteps; i++) {
    const t = Math.pow(i / hSteps, 1.85);
    const y = vpY + t * (390 - vpY);
    const op = ((isDark ? 0.04 : 0.032) + t * (isDark ? 0.14 : 0.10)).toFixed(3);
    floorLines += `<line x1="0" y1="${fmt(y)}" x2="1200" y2="${fmt(y)}" stroke="${gridColor}" stroke-width="0.85" stroke-opacity="${op}"/>`;
  }

  // Generate exact CSS animation delays for 24 frames
  let frameCss = '';
  for (let f = 0; f < frameCount; f++) {
    const delay = f === 0 ? '0s' : `-${(durSec - f * stepSec).toFixed(2)}s`;
    frameCss += `.f${f}{animation-delay:${delay}}`;
  }

  // Palette tokens
  const t = isDark ? {
    bg0: '#07070D', bg1: '#120B24', bg2: '#081422',
    b0: '#FF6B35', b1: '#A855F7', b2: '#22D3EE',
    orbE: '0.34', orbV: '0.30', orbC: '0.24',
    floorFade: '#120B24',
    chromeFill: 'rgba(255,255,255,0.04)', chromeLine: 'rgba(255,255,255,0.09)',
    chromeText: '#94A3B8',
    pillFill: 'rgba(255,255,255,0.06)', pillStroke: 'rgba(255,255,255,0.14)', pillText: '#CBD5E1',
    namePrimary: '#F8FAFC',
    sub1: '#CBD5E1', sub2: '#94A3B8',
    orbit1: '#C084FC', orbit2: '#22D3EE', orbitArc: '#FF7A18',
    hudFill: 'rgba(10,12,26,0.82)', hudStroke: 'rgba(167,139,250,0.34)', hudSub: '#94A3B8', hudVal: '#22D3EE',
    shadowColor: '#050310', shadowOp: '0.62',
    sheenPeak: '0.68',
  } : {
    bg0: '#FAF9FF', bg1: '#EFEBFF', bg2: '#E9F4FF',
    b0: '#EA580C', b1: '#7C3AED', b2: '#0284C7',
    orbE: '0.16', orbV: '0.14', orbC: '0.13',
    floorFade: '#EFEBFF',
    chromeFill: 'rgba(15,23,42,0.045)', chromeLine: 'rgba(15,23,42,0.10)',
    chromeText: '#475569',
    pillFill: 'rgba(255,255,255,0.78)', pillStroke: 'rgba(79,70,229,0.22)', pillText: '#1E293B',
    namePrimary: '#0F172A',
    sub1: '#1E293B', sub2: '#475569',
    orbit1: '#7C3AED', orbit2: '#0284C7', orbitArc: '#EA580C',
    hudFill: 'rgba(255,255,255,0.90)', hudStroke: 'rgba(124,58,237,0.28)', hudSub: '#475569', hudVal: '#0284C7',
    shadowColor: '#312E81', shadowOp: '0.20',
    sheenPeak: '0.62',
  };

  // Craft chips with crisp symmetrical padding so zero letters touch pill borders
  const chips = [
    { label: 'BLENDER PBR',       w: 128, dot: '#FF7A18' },
    { label: 'VULKAN · FILAMENT', w: 170, dot: '#F43F5E' },
    { label: 'THREE.JS / R3F',    w: 148, dot: '#A855F7' },
    { label: 'KOTLIN · TS · JAVA', w: 178, dot: '#22D3EE' },
  ];
  let chipX = 54;
  const chipsXml = chips.map((c) => {
    const out = `<g transform="translate(${chipX}, 312)">
      <rect x="0" y="0" width="${c.w}" height="32" rx="16" fill="${t.pillFill}" stroke="${t.pillStroke}" stroke-width="1"/>
      <circle cx="16" cy="16" r="3.6" fill="${c.dot}"/>
      <text x="29" y="19.8" fill="${t.pillText}" font-size="10.8" font-weight="700" letter-spacing="0.65" font-family="ui-monospace, 'Cascadia Code', Consolas, monospace">${escXml(c.label)}</text>
    </g>`;
    chipX += c.w + 10;
    return out;
  }).join('\n');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 390" width="100%" role="img" aria-label="Jayanth Lanka — Creative 3D Artist, Game Developer and Full-Stack Engineer">
  <defs>
    <clipPath id="hero-clip">
      <rect x="1" y="1" width="1198" height="388" rx="20"/>
    </clipPath>
    <linearGradient id="bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg0}"/>
      <stop offset="52%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="border-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.b0}" stop-opacity="0.82"/>
      <stop offset="50%" stop-color="${t.b1}" stop-opacity="0.74"/>
      <stop offset="100%" stop-color="${t.b2}" stop-opacity="0.82"/>
    </linearGradient>
    <linearGradient id="name-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF7A18"/>
      <stop offset="35%" stop-color="#FF2E63"/>
      <stop offset="72%" stop-color="#A855F7"/>
      <stop offset="100%" stop-color="#22D3EE"/>
    </linearGradient>
    <linearGradient id="holo-sheen" x1="-45%" y1="0%" x2="0%" y2="18%" gradientUnits="objectBoundingBox">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="35%" stop-color="#67E8F9" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="${t.sheenPeak}"/>
      <stop offset="65%" stop-color="#FDE047" stop-opacity="0"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      <animate attributeName="x1" values="-55%;135%;135%" keyTimes="0;0.48;1" dur="4.2s" repeatCount="indefinite"/>
      <animate attributeName="x2" values="-10%;180%;180%" keyTimes="0;0.48;1" dur="4.2s" repeatCount="indefinite"/>
    </linearGradient>
    <radialGradient id="orb-ember" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF5E3A" stop-opacity="${t.orbE}"/>
      <stop offset="60%" stop-color="#EC4899" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#FF5E3A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orb-violet" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#8B5CF6" stop-opacity="${t.orbV}"/>
      <stop offset="60%" stop-color="#6366F1" stop-opacity="0.07"/>
      <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orb-cyan" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#06B6D4" stop-opacity="${t.orbC}"/>
      <stop offset="65%" stop-color="#22D3EE" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#06B6D4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="floor-shadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${t.shadowColor}" stop-opacity="${t.shadowOp}"/>
      <stop offset="60%" stop-color="${t.shadowColor}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${t.shadowColor}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="floor-fade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${t.floorFade}" stop-opacity="0.96"/>
      <stop offset="42%" stop-color="${t.floorFade}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${t.floorFade}" stop-opacity="0"/>
    </linearGradient>
    <filter id="glow-soft" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="4.5" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <path id="orbit-path" d="M 808 262 A 174 52 -17 1 0 1140 162 A 174 52 -17 1 0 808 262"/>
  </defs>

  <style>
    @keyframes tt{0%{opacity:1}4.167%{opacity:0}100%{opacity:0}}
    @keyframes floatSculpt{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
    @keyframes pulseGlow{0%,100%{opacity:.72}50%{opacity:1}}
    @keyframes dashOrbit{from{stroke-dashoffset:0}to{stroke-dashoffset:-120}}
    @keyframes dashOrbitRev{from{stroke-dashoffset:0}to{stroke-dashoffset:160}}
    @keyframes blinkDot{0%,100%{opacity:1}50%{opacity:.25}}
    .f{opacity:0;animation:tt ${durSec}s steps(1,end) infinite}
    .f0{opacity:1}
    ${frameCss}
    .sculpt-float{animation:floatSculpt 5.2s ease-in-out infinite}
    .glow-pulse{animation:pulseGlow 4.2s ease-in-out infinite}
    .orbit-flow{animation:dashOrbit 7s linear infinite}
    .orbit-flow-rev{animation:dashOrbitRev 11s linear infinite}
    .live-dot{animation:blinkDot 2.1s ease-in-out infinite}
  </style>

  <g clip-path="url(#hero-clip)">
    <rect x="0" y="0" width="1200" height="390" fill="url(#bg-grad)"/>

    <!-- Volumetric Studio Lighting -->
    <circle cx="966" cy="208" r="245" fill="url(#orb-violet)" class="glow-pulse"/>
    <circle cx="860" cy="138" r="190" fill="url(#orb-ember)" class="glow-pulse"/>
    <circle cx="1072" cy="264" r="185" fill="url(#orb-cyan)"/>
    <circle cx="185" cy="96" r="215" fill="url(#orb-ember)"/>

    <!-- 3D Perspective Viewport Floor Grid -->
    <g>${floorLines}</g>
    <rect x="0" y="224" width="1200" height="68" fill="url(#floor-fade)"/>

    <!-- Grounded Studio Turntable Contact Shadow -->
    <ellipse cx="974" cy="352" rx="122" ry="18" fill="url(#floor-shadow)"/>

    <!-- Top Blender Studio Viewport Chrome Bar -->
    <rect x="0" y="0" width="1200" height="44" fill="${t.chromeFill}"/>
    <line x1="0" y1="44" x2="1200" y2="44" stroke="${t.chromeLine}" stroke-width="1"/>
    <circle cx="28" cy="22" r="5.2" fill="#FF5F56"/>
    <circle cx="47" cy="22" r="5.2" fill="#FFBD2E"/>
    <circle cx="66" cy="22" r="5.2" fill="#27C93F"/>
    <text x="90" y="26" fill="${t.chromeText}" font-size="11.5" font-weight="700" letter-spacing="1.4" font-family="ui-monospace, 'Cascadia Code', Consolas, monospace">STUDIO VIEWPORT // CYCLES PBR · ACES FILMIC · 120 HZ</text>

    <!-- Live Status Pill (balanced left/right padding) -->
    <g transform="translate(1004, 10)">
      <rect x="0" y="0" width="172" height="24" rx="12" fill="${t.pillFill}" stroke="${t.pillStroke}" stroke-width="1"/>
      <circle cx="14" cy="12" r="3.8" fill="#10B981" class="live-dot"/>
      <text x="26" y="15.7" fill="${t.pillText}" font-size="10.2" font-weight="700" letter-spacing="0.85" font-family="ui-monospace, Consolas, monospace">OPEN TO INTERNSHIPS</text>
    </g>

    <!-- Left Editorial Identity Block -->
    <g transform="translate(54, 82)">
      <rect x="0" y="0" width="286" height="28" rx="14" fill="${t.pillFill}" stroke="url(#border-grad)" stroke-width="1.1"/>
      <text x="143" y="18" text-anchor="middle" fill="${t.pillText}" font-size="10.8" font-weight="800" letter-spacing="1.6" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">3D ARTIST · GAME DEV · FULL-STACK</text>

      <!-- Single <text> with <tspan> for flawless kerning + Holographic Sheen Sweep -->
      <text x="0" y="98" fill="${t.namePrimary}" font-size="64" font-weight="900" letter-spacing="-1.2" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, sans-serif">JAYANTH <tspan fill="url(#name-grad)">LANKA</tspan></text>
      <text x="0" y="98" fill="url(#holo-sheen)" font-size="64" font-weight="900" letter-spacing="-1.2" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, sans-serif">JAYANTH <tspan>LANKA</tspan></text>

      <rect x="2" y="116" width="182" height="4.2" rx="2.1" fill="url(#name-grad)"/>

      <text x="0" y="154" fill="${t.sub1}" font-size="18.4" font-weight="600" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">Real-time 3D worlds, Blender PBR pipelines &amp; full-stack software.</text>
      <text x="0" y="183" fill="${t.sub2}" font-size="14" font-weight="500" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">Final-Year ECE Engineer @ BVCITS · Native Vulkan 3D games, shaders &amp; web apps.</text>
    </g>

    <!-- Bottom Craft Chips (generous padding) -->
    ${chipsXml}

    <!-- Right 24-Frame True 3D PBR Spinning Turntable Centerpiece -->
    <g>
      <!-- Back Orbital Rig Tracks -->
      <ellipse cx="974" cy="212" rx="174" ry="52" transform="rotate(-17 974 212)" fill="none" stroke="${t.orbit1}" stroke-width="1.3" stroke-opacity="0.38" stroke-dasharray="10 8" class="orbit-flow"/>
      <ellipse cx="974" cy="212" rx="152" ry="62" transform="rotate(24 974 212)" fill="none" stroke="${t.orbit2}" stroke-width="1.2" stroke-opacity="0.44" stroke-dasharray="18 10" class="orbit-flow-rev"/>

      <!-- 24-Frame Depth-Sorted 3D PBR Torus Knot + Counter-Rotating Geodesic Cage -->
      <g transform="translate(974, 212)">
        <g class="sculpt-float">
${framesXml}
        </g>
      </g>

      <!-- Front Specular Orbital Arc + Orbiting Light Particle -->
      <path d="M 808 262 A 174 52 -17 0 0 1140 162" fill="none" stroke="${t.orbitArc}" stroke-width="2" stroke-opacity="0.82" stroke-linecap="round"/>
      <circle r="4.2" fill="#FFFFFF" filter="url(#glow-soft)">
        <animateMotion dur="6.2s" repeatCount="indefinite" rotate="auto">
          <mpath href="#orbit-path"/>
        </animateMotion>
      </circle>

      <!-- Viewport Mesh Telemetry Badge (cleanly cleared from wireframe gimbal) -->
      <g transform="translate(658, 56)">
        <rect x="0" y="0" width="218" height="44" rx="10" fill="${t.hudFill}" stroke="${t.hudStroke}" stroke-width="1"/>
        <text x="12" y="18" fill="${t.hudSub}" font-size="9.0" font-weight="700" letter-spacing="0.6" font-family="ui-monospace, Consolas, monospace">TURNTABLE // 24F 3D VECTOR · PBR</text>
        <text x="12" y="34" fill="${t.hudVal}" font-size="9.7" font-weight="700" letter-spacing="0.45" font-family="ui-monospace, Consolas, monospace">KNOT(2,3) · ACES · 2.88s LOOP</text>
      </g>

      <!-- Blender 3D Viewport XYZ Axis Gizmo -->
      <g transform="translate(1136, 330)">
        <circle cx="0" cy="0" r="32" fill="${t.hudFill}" stroke="${t.hudStroke}" stroke-width="1"/>
        <line x1="0" y1="0" x2="20" y2="7" stroke="#FF4D6D" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="-18" y2="9" stroke="#22C55E" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="0" y2="-21" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="21" cy="7.5" r="5.8" fill="#FF4D6D"/>
        <circle cx="-19" cy="9.5" r="5.8" fill="#22C55E"/>
        <circle cx="0" cy="-22" r="5.8" fill="#38BDF8"/>
        <text x="21" y="10.2" text-anchor="middle" fill="#FFFFFF" font-size="7.6" font-weight="800" font-family="sans-serif">X</text>
        <text x="-19" y="12.2" text-anchor="middle" fill="#FFFFFF" font-size="7.6" font-weight="800" font-family="sans-serif">Y</text>
        <text x="0" y="-19.3" text-anchor="middle" fill="#FFFFFF" font-size="7.6" font-weight="800" font-family="sans-serif">Z</text>
      </g>
    </g>
  </g>

  <rect x="1" y="1" width="1198" height="388" rx="20" fill="none" stroke="url(#border-grad)" stroke-width="1.6"/>
</svg>
`;

  return { svg, meta: { frames: frameCount, avgPolysPerFrame } };
}

// ============================================================================
// 2. IRONFLIGHT64 SVG (1200 x 300) — CINEMA FLAGSHIP TEASER + 3D RADAR HUD
// ============================================================================

function generateIronFlightSvg(mode) {
  const isDark = mode === 'dark';
  const cx = 1018;
  const cy = 148;

  // 36 azimuth ticks around outer HUD ring
  const ticks = [];
  for (let i = 0; i < 36; i++) {
    const deg = i * 10;
    const rad = (deg * Math.PI) / 180;
    const isMajor = i % 3 === 0;
    const rIn = isMajor ? 99 : 105;
    const rOut = isMajor ? 114 : 112;
    const x1 = cx + Math.cos(rad) * rIn;
    const y1 = cy + Math.sin(rad) * rIn;
    const x2 = cx + Math.cos(rad) * rOut;
    const y2 = cy + Math.sin(rad) * rOut;
    const color = isMajor ? '#FF7A18' : (isDark ? '#38BDF8' : '#0284C7');
    const op = isMajor ? '0.85' : (isDark ? '0.40' : '0.35');
    ticks.push(`<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${color}" stroke-width="${isMajor ? '1.7' : '1.2'}" stroke-opacity="${op}"/>`);
  }

  // 10 segmented Arc-Reactor energy blades
  const blades = [];
  for (let i = 0; i < 10; i++) {
    const a0 = ((i * 36 + 5) * Math.PI) / 180;
    const a1 = ((i * 36 + 29) * Math.PI) / 180;
    const rIn = 34;
    const rOut = 51;
    const p1 = `${fmt(cx + Math.cos(a0) * rIn)},${fmt(cy + Math.sin(a0) * rIn)}`;
    const p2 = `${fmt(cx + Math.cos(a0) * rOut)},${fmt(cy + Math.sin(a0) * rOut)}`;
    const p3 = `${fmt(cx + Math.cos(a1) * rOut)},${fmt(cy + Math.sin(a1) * rOut)}`;
    const p4 = `${fmt(cx + Math.cos(a1) * rIn)},${fmt(cy + Math.sin(a1) * rIn)}`;
    blades.push(`<polygon points="${p1} ${p2} ${p3} ${p4}" fill="${isDark ? '#38BDF8' : '#0284C7'}" fill-opacity="${isDark ? '0.88' : '0.82'}"/>`);
  }

  // 3D radar sweep wedge path (65-degree glowing cone from center to r=104)
  const sweepR = 104;
  const sweepDeg = 68;
  const sweepRad = (sweepDeg * Math.PI) / 180;
  const sxEnd = cx + Math.cos(-sweepRad) * sweepR;
  const syEnd = cy + Math.sin(-sweepRad) * sweepR;
  const radarWedgePath = `M ${cx} ${cy} L ${cx + sweepR} ${cy} A ${sweepR} ${sweepR} 0 0 0 ${fmt(sxEnd)} ${fmt(syEnd)} Z`;

  // Tactical diamond lock-on blips around radar field (timed to light up as beam sweeps!)
  const blips = [
    { x: cx + 52, y: cy - 54, color: isDark ? '#FF7A18' : '#EA580C', textColor: isDark ? '#FDBA74' : '#EA580C', delay: '0.2s', label: 'B-01', lx: -11, anchor: 'end' },
    { x: cx - 60, y: cy - 40, color: isDark ? '#FB7185' : '#E11D48', textColor: isDark ? '#FDA4AF' : '#E11D48', delay: '1.7s', label: 'B-02', lx: 11,  anchor: 'start' },
    { x: cx - 38, y: cy + 58, color: isDark ? '#22D3EE' : '#0284C7', textColor: isDark ? '#67E8F9' : '#0284C7', delay: '3.1s', label: 'B-03', lx: 11,  anchor: 'start' },
  ];
  const blipsXml = blips.map((b) => `
    <g class="blip" style="animation-delay:${b.delay}">
      <polygon points="${b.x},${b.y - 7.5} ${b.x + 7.5},${b.y} ${b.x},${b.y + 7.5} ${b.x - 7.5},${b.y}" fill="${isDark ? 'rgba(9,17,32,0.78)' : 'rgba(255,255,255,0.88)'}" stroke="${b.color}" stroke-width="1.8"/>
      <circle cx="${b.x}" cy="${b.y}" r="2.4" fill="${b.color}"/>
      <text x="${b.x + b.lx}" y="${b.y + 3}" text-anchor="${b.anchor}" fill="${b.textColor}" font-size="8.4" font-weight="800" letter-spacing="0.6" font-family="ui-monospace, Consolas, monospace">${b.label}</text>
    </g>`).join('');

  const t = isDark ? {
    bg0: '#0B0712', bg1: '#180A18', bg2: '#091120',
    emberOp: '0.35', cyanOp: '0.28',
    badgeFill: 'rgba(255,255,255,0.055)', badgeStroke: 'rgba(255,122,24,0.36)',
    privStroke: 'rgba(255,255,255,0.14)', privText: '#94A3B8',
    titleText: '#F8FAFC', subText: '#CBD5E1', mutedText: '#94A3B8',
    cardFill: 'rgba(255,255,255,0.05)', cardStroke: 'rgba(255,255,255,0.12)',
    pipeText: '#CBD5E1',
    hudCyan: '#38BDF8', hudRing2: '#22D3EE', hudAccent: '#FF7A18',
    radarFill: '#22D3EE', radarOp: '0.46',
    coreBg: '#0B192C',
  } : {
    bg0: '#FFF9F5', bg1: '#FEF2F2', bg2: '#F3F0FF',
    emberOp: '0.16', cyanOp: '0.14',
    badgeFill: 'rgba(255,255,255,0.82)', badgeStroke: 'rgba(234,88,12,0.32)',
    privStroke: 'rgba(15,23,42,0.16)', privText: '#475569',
    titleText: '#0F172A', subText: '#1E293B', mutedText: '#475569',
    cardFill: 'rgba(255,255,255,0.90)', cardStroke: 'rgba(234,88,12,0.22)',
    pipeText: '#1E293B',
    hudCyan: '#0284C7', hudRing2: '#0EA5E9', hudAccent: '#EA580C',
    radarFill: '#0284C7', radarOp: '0.36',
    coreBg: '#0F172A',
  };

  const stats = [
    { val: '61',       lbl: 'STUDIO .GLB PBR ASSETS', accent: '#FF7A18', x: 48 },
    { val: '120 Hz',   lbl: 'VULKAN + ACES BLOOM',    accent: '#22D3EE', x: 234 },
    { val: '6 SUITS',  lbl: 'ARTICULATED GLTF RIGS',  accent: '#F43F5E', x: 420 },
    { val: '5 BIOMES', lbl: 'MULTI-PHASE BOSSES',     accent: '#A855F7', x: 606 },
  ];
  const statsXml = stats.map((s) => `<g transform="translate(${s.x}, 172)">
      <rect x="0" y="0" width="174" height="64" rx="12" fill="${t.cardFill}" stroke="${t.cardStroke}" stroke-width="1"/>
      <rect x="0" y="13" width="3.6" height="38" rx="1.8" fill="${s.accent}"/>
      <text x="16" y="31" fill="${t.titleText}" font-size="20" font-weight="800" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">${escXml(s.val)}</text>
      <text x="16" y="50" fill="${t.mutedText}" font-size="9.4" font-weight="700" letter-spacing="0.6" font-family="ui-monospace, Consolas, monospace">${escXml(s.lbl)}</text>
    </g>`).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" width="100%" role="img" aria-label="IronFlight64 v15.3 Flagship Android 3D Vulkan Game Spotlight">
  <defs>
    <clipPath id="if-clip">
      <rect x="1" y="1" width="1198" height="298" rx="18"/>
    </clipPath>
    <linearGradient id="if-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg0}"/>
      <stop offset="55%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="if-border" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF7A18" stop-opacity="0.80"/>
      <stop offset="50%" stop-color="#F43F5E" stop-opacity="0.68"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0.80"/>
    </linearGradient>
    <linearGradient id="if-title" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFB703"/>
      <stop offset="48%" stop-color="#FF5E3A"/>
      <stop offset="100%" stop-color="#F43F5E"/>
    </linearGradient>
    <linearGradient id="radar-sweep-grad" x1="100%" y1="100%" x2="18%" y2="0%">
      <stop offset="0%" stop-color="${t.radarFill}" stop-opacity="${t.radarOp}"/>
      <stop offset="55%" stop-color="${t.radarFill}" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="${t.radarFill}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="core-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="${isDark ? '0.88' : '0.68'}"/>
      <stop offset="34%" stop-color="#06B6D4" stop-opacity="${isDark ? '0.36' : '0.24'}"/>
      <stop offset="70%" stop-color="#FF5E3A" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#FF5E3A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ember-wash" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FF5E3A" stop-opacity="${t.emberOp}"/>
      <stop offset="100%" stop-color="#FF5E3A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cyan-wash" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#22D3EE" stop-opacity="${t.cyanOp}"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/>
    </radialGradient>
    <filter id="reactor-blur" x="-35%" y="-35%" width="170%" height="170%">
      <feGaussianBlur stdDeviation="5" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <style>
    @keyframes spinCW{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    @keyframes spinCCW{from{transform:rotate(360deg)}to{transform:rotate(0deg)}}
    @keyframes corePulse{0%,100%{opacity:.78}50%{opacity:1}}
    @keyframes blipPing{0%,100%{opacity:.32}14%{opacity:1}42%{opacity:.78}75%{opacity:.28}}
    .radar-sweep{transform-origin:${cx}px ${cy}px;animation:spinCW 4.6s linear infinite}
    .ring-cw{transform-origin:${cx}px ${cy}px;animation:spinCW 22s linear infinite}
    .ring-ccw{transform-origin:${cx}px ${cy}px;animation:spinCCW 14s linear infinite}
    .reactor-spin{transform-origin:${cx}px ${cy}px;animation:spinCW 12s linear infinite}
    .core-pulse{animation:corePulse 2.8s ease-in-out infinite}
    .blip{animation:blipPing 4.6s ease-in-out infinite}
  </style>

  <g clip-path="url(#if-clip)">
    <rect x="0" y="0" width="1200" height="300" fill="url(#if-bg)"/>
    <circle cx="260" cy="70" r="235" fill="url(#ember-wash)"/>
    <circle cx="${cx}" cy="${cy}" r="210" fill="url(#cyan-wash)"/>

    <!-- HUD Crosshair Axes -->
    <line x1="844" y1="${cy}" x2="1190" y2="${cy}" stroke="${t.hudCyan}" stroke-width="0.75" stroke-opacity="0.22" stroke-dasharray="4 6"/>
    <line x1="${cx}" y1="18" x2="${cx}" y2="278" stroke="${t.hudCyan}" stroke-width="0.75" stroke-opacity="0.22" stroke-dasharray="4 6"/>

    <!-- Top Badge Row -->
    <g transform="translate(48, 28)">
      <rect x="0" y="0" width="236" height="26" rx="13" fill="${t.badgeFill}" stroke="${t.badgeStroke}" stroke-width="1"/>
      <circle cx="15" cy="13" r="3.6" fill="#FF7A18"/>
      <text x="27" y="16.6" fill="${isDark ? '#FF7A18' : '#EA580C'}" font-size="10.2" font-weight="800" letter-spacing="1.0" font-family="ui-monospace, Consolas, monospace">FLAGSHIP 3D BUILD · v15.3</text>

      <rect x="248" y="0" width="176" height="26" rx="13" fill="${t.badgeFill}" stroke="${t.privStroke}" stroke-width="1"/>
      <text x="336" y="16.6" text-anchor="middle" fill="${t.privText}" font-size="10" font-weight="700" letter-spacing="0.95" font-family="ui-monospace, Consolas, monospace">PRIVATE REPO TEASER</text>
    </g>

    <!-- Title + Description -->
    <text x="48" y="102" fill="${t.titleText}" font-size="40" font-weight="900" letter-spacing="-0.6" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">IRONFLIGHT<tspan fill="url(#if-title)">64</tspan><tspan dx="16" fill="${t.mutedText}" font-size="13" font-weight="700" letter-spacing="0.8" font-family="ui-monospace, Consolas, monospace">arm64-v8a · ANDROID NATIVE</tspan></text>

    <text x="48" y="131" fill="${t.subText}" font-size="15.5" font-weight="500" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">Native 3D aerial combat engine in Kotlin, Google Filament 1.82 Vulkan &amp; custom Blender PBR.</text>
    <text x="48" y="153" fill="${t.mutedText}" font-size="12.4" font-weight="600" font-family="ui-monospace, Consolas, monospace">ACES Filmic Tone Mapping · HDR Bloom · Zero-GC Entity Pools · ~2ms Median GPU</text>

    <!-- 4 Verified Stat Pills -->
    ${statsXml}

    <!-- Bottom Pipeline Strip -->
    <text x="48" y="270" fill="${t.pipeText}" font-size="11.4" font-weight="600" letter-spacing="0.35" font-family="ui-monospace, Consolas, monospace">PIPELINE // Blender Cycles Baking (ORM · Normal · Emissive) → gltfio Rigs → 120 Hz Choreographer</text>

    <!-- Right Animated Arc-Reactor and 3D Sweeping Flight HUD Reticle -->
    <g>
      <circle cx="${cx}" cy="${cy}" r="130" fill="url(#core-glow)" class="core-pulse"/>

      <!-- 3D Perspective Attitude Horizon Ring -->
      <ellipse cx="${cx}" cy="${cy}" rx="124" ry="38" transform="rotate(-16 ${cx} ${cy})" fill="none" stroke="${t.hudCyan}" stroke-width="1.0" stroke-opacity="0.34" stroke-dasharray="6 5"/>

      <!-- Animated 3D Sweeping Radar Beam -->
      <g class="radar-sweep">
        <path d="${radarWedgePath}" fill="url(#radar-sweep-grad)"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + sweepR}" y2="${cy}" stroke="${t.hudRing2}" stroke-width="2" stroke-opacity="0.92" filter="url(#reactor-blur)"/>
      </g>

      <!-- Outer Azimuth Ring and Ticks (CW) -->
      <g class="ring-cw">
        ${ticks.join('\n        ')}
        <circle cx="${cx}" cy="${cy}" r="93" fill="none" stroke="${t.hudAccent}" stroke-width="2" stroke-opacity="0.78" stroke-dasharray="48 22 14 26"/>
      </g>

      <!-- Counter-Rotating Targeting Arcs (CCW) -->
      <g class="ring-ccw">
        <circle cx="${cx}" cy="${cy}" r="74" fill="none" stroke="${t.hudRing2}" stroke-width="2.2" stroke-opacity="0.86" stroke-dasharray="32 16 10 18"/>
        <circle cx="${cx}" cy="${cy}" r="63" fill="none" stroke="#F43F5E" stroke-width="1.3" stroke-opacity="0.64" stroke-dasharray="8 10"/>
      </g>

      <!-- Rotating Segmented Arc-Reactor Core -->
      <g class="reactor-spin" filter="url(#reactor-blur)">
        ${blades.join('\n        ')}
      </g>

      <!-- Inner Glowing Reactor Housing -->
      <circle cx="${cx}" cy="${cy}" r="26" fill="${t.coreBg}" stroke="#38BDF8" stroke-width="2.5"/>
      <polygon points="${cx},${cy - 18} ${cx + 15.6},${cy - 9} ${cx + 15.6},${cy + 9} ${cx},${cy + 18} ${cx - 15.6},${cy + 9} ${cx - 15.6},${cy - 9}" fill="none" stroke="#67E8F9" stroke-width="1.1" stroke-opacity="0.75"/>
      <circle cx="${cx}" cy="${cy}" r="14" fill="#38BDF8" class="core-pulse" filter="url(#reactor-blur)"/>
      <circle cx="${cx}" cy="${cy}" r="7.2" fill="#FFFFFF"/>

      <!-- Animated Diamond Tactical Lock-On Blips -->
      ${blipsXml}

      <!-- HUD Corner Brackets and Micro Telemetry -->
      <path d="M 886 36 L 872 36 L 872 50 M 1150 36 L 1164 36 L 1164 50 M 886 254 L 872 254 L 872 240 M 1150 254 L 1164 254 L 1164 240" fill="none" stroke="${t.hudAccent}" stroke-width="2" stroke-opacity="0.72" stroke-linecap="round"/>
      <text x="880" y="30" fill="${t.mutedText}" font-size="8.4" font-weight="700" letter-spacing="0.9" font-family="ui-monospace, Consolas, monospace">HUD // MACH 2.4</text>
      <text x="1156" y="30" text-anchor="end" fill="${t.hudCyan}" font-size="8.4" font-weight="700" letter-spacing="0.9" font-family="ui-monospace, Consolas, monospace">ALT 4.2K</text>
      <text x="${cx}" y="282" text-anchor="middle" fill="${t.mutedText}" font-size="9.5" font-weight="700" letter-spacing="1.6" font-family="ui-monospace, Consolas, monospace">VULKAN PBR · LOCK-ON READY</text>
    </g>
  </g>

  <rect x="1" y="1" width="1198" height="298" rx="18" fill="none" stroke="url(#if-border)" stroke-width="1.5"/>
</svg>
`;
}

// ============================================================================
// 3. PIPELINE SVG (1200 x 280) — ANIMATED BLENDER SHADER-NODE GRAPH
// ============================================================================

function generatePipelineSvg(mode) {
  const isDark = mode === 'dark';

  const t = isDark ? {
    bg0: '#080810', bg1: '#0F1020',
    dot: 'rgba(148,163,184,0.18)',
    headerText: '#94A3B8',
    cardFill: '#121324', cardStroke: 'rgba(255,255,255,0.13)',
    rowFill: 'rgba(255,255,255,0.058)',
    rowTitle: '#F8FAFC', rowSub: '#94A3B8',
    socketRing: '#121324',
    outerStroke: 'rgba(167,139,250,0.34)',
  } : {
    bg0: '#FAF9FF', bg1: '#F1F4FC',
    dot: 'rgba(99,102,241,0.16)',
    headerText: '#475569',
    cardFill: '#FFFFFF', cardStroke: 'rgba(15,23,42,0.13)',
    rowFill: 'rgba(15,23,42,0.045)',
    rowTitle: '#0F172A', rowSub: '#475569',
    socketRing: '#FFFFFF',
    outerStroke: 'rgba(99,102,241,0.28)',
  };

  const nodes = [
    {
      x: 40, id: 'nh-0', code: 'NODE 01', title: '3D Art & PBR Pipeline',
      grad: ['#FF7A18', '#EC4899'],
      rows: [
        ['Blender 5.x',   'Hard-Surface & UVs',      '#FF7A18'],
        ['Cycles Baking', 'ORM · Normal · Emissive', '#F59E0B'],
        ['Look-Dev',      'Shader Nodes & Lighting', '#EC4899'],
        ['Motion & Edit', 'Short-Form Visuals',      '#F43F5E'],
      ],
      inSockets: [],
      outSockets: [{ y: 122, c: '#FF7A18' }, { y: 158, c: '#F59E0B' }, { y: 194, c: '#EC4899' }],
    },
    {
      x: 432, id: 'nh-1', code: 'NODE 02', title: 'Real-Time 3D & Engines',
      grad: ['#A855F7', '#6366F1'],
      rows: [
        ['Google Filament',  'Vulkan · GLES 3 · ACES',  '#A855F7'],
        ['glTF 2.0 / gltfio','Instanced PBR Rigs',      '#8B5CF6'],
        ['Three.js & R3F',   'WebGL Shaders & Scenes',  '#6366F1'],
        ['Android 120 Hz',   'Kotlin · Zero-GC Pools',  '#38BDF8'],
      ],
      inSockets:  [{ y: 122, c: '#A855F7' }, { y: 158, c: '#8B5CF6' }, { y: 194, c: '#6366F1' }],
      outSockets: [{ y: 122, c: '#A855F7' }, { y: 158, c: '#6366F1' }, { y: 194, c: '#38BDF8' }],
    },
    {
      x: 824, id: 'nh-2', code: 'NODE 03', title: 'Full-Stack Engineering',
      grad: ['#059669', '#0EA5E9'],
      rows: [
        ['TypeScript & React', 'Vite · Tailwind · Motion', '#10B981'],
        ['Node.js & Express',  'REST · Socket.IO · Zod',   '#06D6A0'],
        ['Java & Python',      'OOP Systems & Algos',      '#0EA5E9'],
        ['MongoDB & Prisma',   'SQL · JWT Auth Flows',     '#22D3EE'],
      ],
      inSockets:  [{ y: 122, c: '#10B981' }, { y: 158, c: '#0EA5E9' }, { y: 194, c: '#22D3EE' }],
      outSockets: [],
    },
  ];

  // Graceful S-curve cubic Bezier shader noodles between nodes (gap: 376->432 and 768->824)
  // All paths have non-zero vertical sweep AND userSpaceOnUse gradients for 100% browser/Camo reliability
  const noodles = [
    { id: 'np1', d: 'M 376 122 C 404 122, 404 158, 432 158', grad: 'noodle-1',  orbColor: '#FF7A18', dur: '2.4s', begin: '0s' },
    { id: 'np2', d: 'M 376 158 C 404 158, 404 122, 432 122', grad: 'noodle-1b', orbColor: '#F59E0B', dur: '2.8s', begin: '0.9s' },
    { id: 'np3', d: 'M 376 194 C 396 183, 412 205, 432 194', grad: 'noodle-1c', orbColor: '#EC4899', dur: '2.2s', begin: '1.4s' },
    { id: 'np4', d: 'M 768 122 C 796 122, 796 158, 824 158', grad: 'noodle-2',  orbColor: '#A855F7', dur: '2.4s', begin: '0.6s' },
    { id: 'np5', d: 'M 768 158 C 796 158, 796 122, 824 122', grad: 'noodle-2b', orbColor: '#06D6A0', dur: '2.8s', begin: '1.5s' },
    { id: 'np6', d: 'M 768 194 C 788 183, 804 205, 824 194', grad: 'noodle-2c', orbColor: '#22D3EE', dur: '2.2s', begin: '0.2s' },
  ];

  const defsPaths = noodles.map((n) => `<path id="${n.id}" d="${n.d}"/>`).join('\n    ');
  const noodlesVisual = noodles.map((n) => `
    <path d="${n.d}" fill="none" stroke="url(#${n.grad})" stroke-width="5.5" stroke-opacity="${isDark ? '0.22' : '0.16'}" stroke-linecap="round"/>
    <path d="${n.d}" fill="none" stroke="url(#${n.grad})" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${n.d}" fill="none" stroke="#FFFFFF" stroke-width="1.1" stroke-opacity="${isDark ? '0.45' : '0.65'}" stroke-dasharray="4 10" class="noodle-flow"/>`).join('');

  const orbsXml = noodles.map((n) => `
    <g>
      <circle r="5.2" fill="${n.orbColor}" fill-opacity="0.45">
        <animateMotion dur="${n.dur}" begin="${n.begin}" repeatCount="indefinite"><mpath href="#${n.id}"/></animateMotion>
      </circle>
      <circle r="2.7" fill="#FFFFFF">
        <animateMotion dur="${n.dur}" begin="${n.begin}" repeatCount="indefinite"><mpath href="#${n.id}"/></animateMotion>
      </circle>
    </g>`).join('');

  const nodesXml = nodes.map((nd, idx) => {
    const w = 336;
    const rowsHtml = nd.rows.map(([left, right, dot], rIdx) => {
      const ry = 104 + rIdx * 35;
      return `
      <rect x="${nd.x + 16}" y="${ry}" width="304" height="29" rx="7.5" fill="${t.rowFill}"/>
      <circle cx="${nd.x + 28}" cy="${ry + 14.5}" r="3" fill="${dot}"/>
      <text x="${nd.x + 38}" y="${ry + 18.5}" fill="${t.rowTitle}" font-size="11.4" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">${escXml(left)}</text>
      <text x="${nd.x + 310}" y="${ry + 18.5}" text-anchor="end" fill="${t.rowSub}" font-size="10.2" font-weight="600" font-family="ui-monospace, Consolas, monospace">${escXml(right)}</text>`;
    }).join('');

    const renderSocket = (sx, sy, col, delay) => `
      <circle cx="${sx}" cy="${sy}" r="8.5" fill="${col}" fill-opacity="0.22" class="sock-pulse" style="animation-delay:${delay}"/>
      <circle cx="${sx}" cy="${sy}" r="5.2" fill="${col}" stroke="${t.socketRing}" stroke-width="2"/>`;

    const socketsHtml = [
      ...nd.inSockets.map((s, si) => renderSocket(nd.x, s.y, s.c, `${(idx * 0.4 + si * 0.35).toFixed(2)}s`)),
      ...nd.outSockets.map((s, si) => renderSocket(nd.x + w, s.y, s.c, `${(idx * 0.4 + si * 0.35 + 0.2).toFixed(2)}s`)),
    ].join('');

    return `
    <g>
      <rect x="${nd.x}" y="54" width="${w}" height="202" rx="14" fill="${t.cardFill}" stroke="${t.cardStroke}" stroke-width="1.2"/>
      <path d="M ${nd.x} 68 A 14 14 0 0 1 ${nd.x + 14} 54 L ${nd.x + w - 14} 54 A 14 14 0 0 1 ${nd.x + w} 68 L ${nd.x + w} 92 L ${nd.x} 92 Z" fill="url(#${nd.id})"/>
      <text x="${nd.x + 16}" y="77" fill="#FFFFFF" font-size="12.6" font-weight="800" letter-spacing="0.3" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">${escXml(nd.title)}</text>
      <text x="${nd.x + w - 16}" y="77" text-anchor="end" fill="rgba(255,255,255,0.88)" font-size="9.5" font-weight="700" letter-spacing="1.0" font-family="ui-monospace, Consolas, monospace">${escXml(nd.code)}</text>
      ${rowsHtml}
      ${socketsHtml}
    </g>`;
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 280" width="100%" role="img" aria-label="Creative 3D, Real-Time Engine and Full-Stack Node Pipeline">
  <defs>
    <clipPath id="pl-clip">
      <rect x="1" y="1" width="1198" height="278" rx="18"/>
    </clipPath>
    <pattern id="dot-matrix" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="13" cy="13" r="1.15" fill="${t.dot}"/>
    </pattern>
    <linearGradient id="pl-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg0}"/>
      <stop offset="100%" stop-color="${t.bg1}"/>
    </linearGradient>
    <linearGradient id="nh-0" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF7A18"/><stop offset="100%" stop-color="#EC4899"/>
    </linearGradient>
    <linearGradient id="nh-1" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#A855F7"/><stop offset="100%" stop-color="#6366F1"/>
    </linearGradient>
    <linearGradient id="nh-2" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#059669"/><stop offset="100%" stop-color="#0EA5E9"/>
    </linearGradient>
    <linearGradient id="noodle-1" gradientUnits="userSpaceOnUse" x1="376" y1="0" x2="432" y2="0">
      <stop offset="0%" stop-color="#FF7A18"/><stop offset="100%" stop-color="#8B5CF6"/>
    </linearGradient>
    <linearGradient id="noodle-1b" gradientUnits="userSpaceOnUse" x1="376" y1="0" x2="432" y2="0">
      <stop offset="0%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#A855F7"/>
    </linearGradient>
    <linearGradient id="noodle-1c" gradientUnits="userSpaceOnUse" x1="376" y1="0" x2="432" y2="0">
      <stop offset="0%" stop-color="#EC4899"/><stop offset="100%" stop-color="#6366F1"/>
    </linearGradient>
    <linearGradient id="noodle-2" gradientUnits="userSpaceOnUse" x1="768" y1="0" x2="824" y2="0">
      <stop offset="0%" stop-color="#A855F7"/><stop offset="100%" stop-color="#0EA5E9"/>
    </linearGradient>
    <linearGradient id="noodle-2b" gradientUnits="userSpaceOnUse" x1="768" y1="0" x2="824" y2="0">
      <stop offset="0%" stop-color="#6366F1"/><stop offset="100%" stop-color="#10B981"/>
    </linearGradient>
    <linearGradient id="noodle-2c" gradientUnits="userSpaceOnUse" x1="768" y1="0" x2="824" y2="0">
      <stop offset="0%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#22D3EE"/>
    </linearGradient>
    ${defsPaths}
  </defs>

  <style>
    @keyframes flowDash{from{stroke-dashoffset:0}to{stroke-dashoffset:-28}}
    @keyframes sockPulse{0%,100%{opacity:.18}50%{opacity:.65}}
    @keyframes liveLed{0%,100%{opacity:1}50%{opacity:.3}}
    .noodle-flow{animation:flowDash 1.8s linear infinite}
    .sock-pulse{animation:sockPulse 2.4s ease-in-out infinite}
    .live-led{animation:liveLed 2s ease-in-out infinite}
  </style>

  <g clip-path="url(#pl-clip)">
    <rect x="0" y="0" width="1200" height="280" fill="url(#pl-bg)"/>
    <rect x="0" y="0" width="1200" height="280" fill="url(#dot-matrix)"/>

    <text x="40" y="34" fill="${t.headerText}" font-size="11" font-weight="700" letter-spacing="1.45" font-family="ui-monospace, Consolas, monospace">CREATIVE &amp; ENGINEERING NODE GRAPH // ASSET → ENGINE → PRODUCTION</text>
    <circle cx="1012" cy="30" r="3.6" fill="#10B981" class="live-led"/>
    <text x="1160" y="34" text-anchor="end" fill="${t.headerText}" font-size="10.5" font-weight="600" letter-spacing="1.0" font-family="ui-monospace, Consolas, monospace">SHADER EDITOR · LIVE</text>

    <!-- Glowing Cubic Bezier Shader Noodles -->
    ${noodlesVisual}

    <!-- Animated Traveling Energy Orbs -->
    ${orbsXml}

    <!-- 3 Shader Nodes + Pulsing Sockets -->
    ${nodesXml}
  </g>

  <rect x="1" y="1" width="1198" height="278" rx="18" fill="none" stroke="${t.outerStroke}" stroke-width="1.3"/>
</svg>
`;
}

// ============================================================================
// 4. FOOTER SVG (1200 x 122) — SEAMLESS ANIMATED HARMONIC WAVE HORIZON
// ============================================================================

function buildHarmonicWavePath({ period, baseY, amp1, amp2, phase1, phase2, width = 1200, bottomY = 126 }) {
  // Exact spatial periodicity P so translateX(0 -> -P) loops with zero seam
  const totalW = width + period;
  const step = 16;
  const pts = [];
  for (let x = 0; x <= totalW; x += step) {
    const t1 = (x / period) * Math.PI * 2;
    const y = baseY + amp1 * Math.sin(t1 + phase1) + amp2 * Math.sin(2 * t1 + phase2);
    pts.push(`${x},${fmt(y)}`);
  }
  const strokePath = `M ${pts[0]} L ${pts.slice(1).join(' L ')}`;
  const fillPath = `${strokePath} L ${totalW},${bottomY} L 0,${bottomY} Z`;
  return { strokePath, fillPath };
}

function generateFooterSvg(mode) {
  const isDark = mode === 'dark';

  // Strictly positioned in y = [80..116], keeping >= 18px clean gap beneath subtitle at y = 58!
  const w1 = buildHarmonicWavePath({ period: 600, baseY: 94,  amp1: 7.5, amp2: 3.0, phase1: 0.2, phase2: 1.1 });
  const w2 = buildHarmonicWavePath({ period: 400, baseY: 100, amp1: 6.5, amp2: 2.5, phase1: 1.6, phase2: 0.4 });
  const w3 = buildHarmonicWavePath({ period: 600, baseY: 105, amp1: 6.0, amp2: 2.2, phase1: 3.4, phase2: 2.3 });

  const t = isDark ? {
    bg0: '#07070D', bg1: '#130B24', bg2: '#07070D',
    title: '#F1F5F9', sub: '#94A3B8',
    border: 'rgba(167,139,250,0.34)',
    w1Op: '0.68', w2Op: '0.72', w3Op: '0.66',
    fillOp: '0.16',
  } : {
    bg0: '#FAF9FF', bg1: '#EEF2FF', bg2: '#FAF9FF',
    title: '#0F172A', sub: '#475569',
    border: 'rgba(99,102,241,0.26)',
    w1Op: '0.66', w2Op: '0.64', w3Op: '0.62',
    fillOp: '0.11',
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 122" width="100%" role="img" aria-label="Crafted in 3D, Code and Motion">
  <defs>
    <clipPath id="ft-clip">
      <rect x="1" y="1" width="1198" height="120" rx="16"/>
    </clipPath>
    <linearGradient id="ft-bg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.bg0}"/>
      <stop offset="50%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="ft-line" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF7A18" stop-opacity="0"/>
      <stop offset="22%" stop-color="#FF7A18"/>
      <stop offset="50%" stop-color="#A855F7"/>
      <stop offset="78%" stop-color="#22D3EE"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="wf-ember" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FF7A18" stop-opacity="${t.fillOp}"/>
      <stop offset="100%" stop-color="#FF7A18" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="wf-violet" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#A855F7" stop-opacity="${t.fillOp}"/>
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="wf-cyan" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#22D3EE" stop-opacity="${t.fillOp}"/>
      <stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes slide600{from{transform:translateX(0)}to{transform:translateX(-600px)}}
    @keyframes slide400Rev{from{transform:translateX(-400px)}to{transform:translateX(0)}}
    .wave-1{animation:slide600 9.5s linear infinite}
    .wave-2{animation:slide400Rev 7.2s linear infinite}
    .wave-3{animation:slide600 13s linear infinite}
  </style>

  <g clip-path="url(#ft-clip)">
    <rect x="0" y="0" width="1200" height="122" fill="url(#ft-bg)"/>

    <!-- Seamless Tiled Animated Harmonic Waves (strictly below text) -->
    <g class="wave-1">
      <path d="${w1.fillPath}" fill="url(#wf-ember)"/>
      <path d="${w1.strokePath}" fill="none" stroke="#FF7A18" stroke-width="1.65" stroke-opacity="${t.w1Op}"/>
    </g>
    <g class="wave-2">
      <path d="${w2.fillPath}" fill="url(#wf-violet)"/>
      <path d="${w2.strokePath}" fill="none" stroke="#A855F7" stroke-width="1.6" stroke-opacity="${t.w2Op}"/>
    </g>
    <g class="wave-3">
      <path d="${w3.fillPath}" fill="url(#wf-cyan)"/>
      <path d="${w3.strokePath}" fill="none" stroke="#22D3EE" stroke-width="1.55" stroke-opacity="${t.w3Op}"/>
    </g>

    <rect x="0" y="0" width="1200" height="2.6" fill="url(#ft-line)"/>

    <!-- Crisp Centered Typography (y=36 and y=58, clear of waves at y>=82) -->
    <text x="600" y="36" text-anchor="middle" fill="${t.title}" font-size="14" font-weight="800" letter-spacing="2.5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">CRAFTED IN 3D, CODE &amp; MOTION</text>
    <text x="600" y="58" text-anchor="middle" fill="${t.sub}" font-size="10.8" font-weight="600" letter-spacing="1.2" font-family="ui-monospace, Consolas, monospace">JAYANTH LANKA · OPEN FOR CREATIVE TECH, GAME DEV &amp; FULL-STACK ROLES</text>
  </g>

  <rect x="1" y="1" width="1198" height="120" rx="16" fill="none" stroke="${t.border}" stroke-width="1.2"/>
</svg>
`;
}

// ============================================================================
// 5. SOCIAL PILLS (154 x 40) — 5 UNIFORM SELF-HOSTED PILLS (DARK + LIGHT)
// ============================================================================

const SOCIAL_PILLS = [
  {
    key: 'portfolio',
    title: 'PORTFOLIO',
    sub: 'vercel.app',
    c0: '#FF7A18',
    c1: '#F43F5E',
    icon: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  },
  {
    key: 'linkedin',
    title: 'LINKEDIN',
    sub: 'jayanth-lanka',
    c0: '#0284C7',
    c1: '#38BDF8',
    icon: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
  },
  {
    key: 'x',
    title: 'X / TWITTER',
    sub: '@Kazuya_lanka',
    c0: '#7C3AED',
    c1: '#A855F7',
    icon: '<path d="M4 4l16 16M20 4L4 20"/>',
  },
  {
    key: 'instagram',
    title: 'INSTAGRAM',
    sub: '@Kazuya_lanka',
    c0: '#EC4899',
    c1: '#FF7A18',
    icon: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8"/>',
  },
  {
    key: 'email',
    title: 'EMAIL ME',
    sub: 'gmail.com',
    c0: '#059669',
    c1: '#22D3EE',
    icon: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 6l10 7 10-7"/>',
  },
];

function generatePillSvg(pill, mode) {
  const isDark = mode === 'dark';
  const bg = isDark ? '#111222' : '#FFFFFF';
  const stroke = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.15)';
  const titleColor = isDark ? '#F8FAFC' : '#0F172A';
  const subColor = isDark ? '#94A3B8' : '#475569';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 154 40" width="154" height="40" role="img" aria-label="${escXml(pill.title)}">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pill.c0}"/>
      <stop offset="100%" stop-color="${pill.c1}"/>
    </linearGradient>
    <linearGradient id="b" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${pill.c0}" stop-opacity="${isDark ? '0.45' : '0.35'}"/>
      <stop offset="50%" stop-color="${stroke}"/>
      <stop offset="100%" stop-color="${pill.c1}" stop-opacity="${isDark ? '0.45' : '0.35'}"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="152" height="38" rx="19" fill="${bg}" stroke="url(#b)" stroke-width="1.25"/>
  <circle cx="21" cy="20" r="12" fill="url(#g)"/>
  <g transform="translate(13, 12) scale(0.67)" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    ${pill.icon}
  </g>
  <text x="40" y="17.5" fill="${titleColor}" font-size="10.8" font-weight="800" letter-spacing="0.35" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">${escXml(pill.title)}</text>
  <text x="40" y="30.5" fill="${subColor}" font-size="9.2" font-weight="600" font-family="ui-monospace, Consolas, monospace">${escXml(pill.sub)}</text>
</svg>
`;
}

// ============================================================================
// STRICT AUTOMATED XML WELL-FORMEDNESS & SECURITY VALIDATOR
// ============================================================================

function validateSvgXml(filename, content) {
  const errors = [];

  // 1. Forbidden elements / external links
  if (/<script\b/i.test(content)) errors.push('Contains forbidden <script> tag');
  if (/<foreignObject\b/i.test(content)) errors.push('Contains forbidden <foreignObject> tag');
  if (/https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(content)) {
    errors.push('Contains external http(s) URL');
  }
  if (/@import\b/i.test(content)) errors.push('Contains forbidden CSS @import');

  // 2. Unescaped ampersands (any & not followed by amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)
  const badAmp = content.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
  if (badAmp) errors.push(`Found ${badAmp.length} unescaped '&' character(s)`);

  // 3. NaN / undefined / Infinity guard
  if (/\b(?:NaN|undefined|Infinity)\b/.test(content)) {
    errors.push('Found NaN, undefined, or Infinity in SVG output');
  }

  // 4. Tag stack balance checker (strips comments & style text content first)
  const stripped = content
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>');

  const tagRe = /<\/?([a-zA-Z_][\w:.-]*)(?:\s[^<>]*?)?\/?>/g;
  const stack = [];
  let m;
  while ((m = tagRe.exec(stripped)) !== null) {
    const raw = m[0];
    const name = m[1];
    if (raw.endsWith('/>')) continue;
    if (raw.startsWith('</')) {
      const top = stack.pop();
      if (top !== name) {
        errors.push(`Mismatched closing tag </${name}> (expected </${top || 'NONE'}>)`);
        break;
      }
    } else {
      stack.push(name);
    }
  }
  if (stack.length > 0) {
    errors.push(`Unclosed XML tags remaining: ${stack.join(', ')}`);
  }

  // 5. Verify root <svg ...> and closing </svg>
  if (!content.trim().startsWith('<svg ') || !content.trim().endsWith('</svg>')) {
    errors.push('Root element must be <svg>...</svg>');
  }

  if (errors.length > 0) {
    throw new Error(`XML validation FAILED for ${filename}:\n  - ${errors.join('\n  - ')}`);
  }
}

// ============================================================================
// MAIN GENERATOR
// ============================================================================

function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const outputs = [];

  for (const mode of ['dark', 'light']) {
    const hero = generateHeroSvg(mode);
    outputs.push({
      file: `hero-${mode}.svg`,
      content: hero.svg,
      note: `${hero.meta.frames} frames, ~${hero.meta.avgPolysPerFrame} polys/frame`,
    });

    outputs.push({
      file: `ironflight-${mode}.svg`,
      content: generateIronFlightSvg(mode),
      note: '1200x300 radar + reactor HUD',
    });

    outputs.push({
      file: `pipeline-${mode}.svg`,
      content: generatePipelineSvg(mode),
      note: '1200x280 6-orb S-curve graph',
    });

    outputs.push({
      file: `footer-${mode}.svg`,
      content: generateFooterSvg(mode),
      note: '1200x122 3-layer seamless waves',
    });

    for (const pill of SOCIAL_PILLS) {
      outputs.push({
        file: `pill-${pill.key}-${mode}.svg`,
        content: generatePillSvg(pill, mode),
        note: '154x40 social pill',
      });
    }
  }

  console.log(`\nGenerating ${outputs.length} static SVG assets into ${ASSETS_DIR}...\n`);
  for (const item of outputs) {
    validateSvgXml(item.file, item.content);
    const outPath = path.join(ASSETS_DIR, item.file);
    fs.writeFileSync(outPath, item.content, 'utf8');
    const bytes = Buffer.byteLength(item.content, 'utf8');
    const kb = (bytes / 1024).toFixed(1).padStart(6, ' ');
    console.log(`  [XML OK] ${item.file.padEnd(28, ' ')} ${kb} KB  (${item.note})`);

    if (item.file.startsWith('hero-') && bytes > 245760) {
      throw new Error(`${item.file} exceeded 240 KB budget (${bytes} bytes)`);
    }
  }

  console.log(`\nAll ${outputs.length} SVGs generated and strictly XML-validated!\n`);
}

main();
