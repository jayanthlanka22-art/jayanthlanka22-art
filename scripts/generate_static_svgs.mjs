#!/usr/bin/env node
/**
 * Jayanth Lanka — GitHub Profile v3 "Obsidian & Molten Tungsten Studio Monograph"
 * Static 3D & Architectural SVG Visuals Generator
 *
 * Pure native SVG assets (zero <script>, zero <foreignObject>, zero external URLs,
 * zero emojis, zero rainbow gradients, userSpaceOnUse gradients everywhere):
 *  - hero-{dark,light}.svg                      (1200 x 400, 32-frame brushed titanium 3D Torus Knot)
 *  - ironflight-{dark,light}.svg                (1200 x 304, Flagship Engine + Monochrome/Tungsten Radar)
 *  - card-portfolio-{dark,light}.svg            (590 x 216, Clickable Bento Card 01)
 *  - card-shophub-{dark,light}.svg              (590 x 216, Clickable Bento Card 02)
 *  - card-taskflow-{dark,light}.svg             (590 x 216, Clickable Bento Card 03)
 *  - card-bytestream-{dark,light}.svg           (590 x 216, Clickable Bento Card 04)
 *  - pipeline-{dark,light}.svg                  (1200 x 276, Authentic Blender Shader-Node Graph)
 *  - footer-{dark,light}.svg                    (1200 x 108, Architectural Colophon & Contour Waves)
 *  - pill-{portfolio,linkedin,x,instagram,email}-{dark,light}.svg (156 x 42, Titanium Studio Keycaps)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '..', 'assets');

// ============================================================================
// UNIFIED DESIGN SYSTEM TOKENS (EXACT MATCH WITH @live-studio)
// ============================================================================

const FONT_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO = "ui-monospace, 'SFMono-Regular', 'Cascadia Code', Consolas, Menlo, monospace";

function getTheme(mode) {
  const isDark = mode === 'dark';
  return isDark
    ? {
        isDark: true,
        bg: '#0B0C0E',
        spot: '#151820',
        headerBg: '#0E1014',
        surface: '#111318',
        subRow: '#161921',
        keywell: '#1A1D26',
        keywellBorder: '#2A2E3A',
        border: '#23262F',
        divider: '#1C1F28',
        fiducial: '#3F4554',
        inkPrimary: '#F4F5F7',
        inkSecondary: '#A1A7B3',
        inkMuted: '#6B7280',
        accent: '#FF6A1A',
        accentBright: '#FF8A47',
        accentTint: 'rgba(255,106,26,0.12)',
        accentBorder: 'rgba(255,106,26,0.36)',
        specular: '#DCE4F0',
        coolRim: '#8BB8D6',
        nodeHeader: '#181B23',
        dotMatrix: 'rgba(161,167,179,0.16)',
        gridLine: '#2B303D',
        bevelTop: 'rgba(255,255,255,0.08)',
        shadowCol: '#040507',
      }
    : {
        isDark: false,
        bg: '#FAFAFB',
        spot: '#F2F4F7',
        headerBg: '#F4F5F8',
        surface: '#FFFFFF',
        subRow: '#F3F4F6',
        keywell: '#F1F3F7',
        keywellBorder: '#E1E5ED',
        border: '#DDE1E9',
        divider: '#E2E5EC',
        fiducial: '#B8C0CE',
        inkPrimary: '#0E1014',
        inkSecondary: '#4B5563',
        inkMuted: '#6B7280',
        accent: '#E8540D',
        accentBright: '#F26B2B',
        accentTint: 'rgba(232,84,13,0.08)',
        accentBorder: 'rgba(232,84,13,0.32)',
        specular: '#475569',
        coolRim: '#64748B',
        nodeHeader: '#F1F3F7',
        dotMatrix: 'rgba(107,114,128,0.18)',
        gridLine: '#D3D8E3',
        bevelTop: 'rgba(255,255,255,0.95)',
        shadowCol: '#0E1014',
      };
}

// ============================================================================
// UTILITIES: XML Escaping, Compact Number Formatting, Vector Math, ACES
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

function fmtHalf(n) {
  const q = Math.round(n * 2) / 2;
  if (q === 0) return '0';
  return Number.isInteger(q) ? String(q) : q.toFixed(1);
}

function compactPair(x, y) {
  const xs = fmtHalf(x);
  const ys = fmtHalf(y);
  return ys.startsWith('-') ? `${xs}${ys}` : `${xs} ${ys}`;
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
  const sr = Math.pow(acesToneMap(r), 1 / 2.2);
  const sg = Math.pow(acesToneMap(g), 1 / 2.2);
  const sb = Math.pow(acesToneMap(b), 1 / 2.2);
  const toByte = (x) => Math.max(0, Math.min(255, Math.round(x * 255))).toString(16).padStart(2, '0');
  return `#${toByte(sr)}${toByte(sg)}${toByte(sb)}`;
}

// Shared architectural corner drafting fiducial ticks (7px legs)
function renderCornerFiducials(w, h, color, pad = 10, len = 7) {
  const x0 = pad;
  const y0 = pad;
  const x1 = w - pad;
  const y1 = h - pad;
  const d =
    `M${x0} ${y0 + len}V${y0}H${x0 + len}` +
    `M${x1 - len} ${y0}H${x1}V${y0 + len}` +
    `M${x0} ${y1 - len}V${y1}H${x0 + len}` +
    `M${x1 - len} ${y1}H${x1}V${y1 - len}`;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1" stroke-linecap="square"/>`;
}

// Shared unified 40px studio header bar for full-width 1200px cards
function renderUnifiedHeader(t, num, title, rightXml) {
  return `
    <rect x="0" y="0" width="1200" height="40" fill="${t.headerBg}"/>
    <line x1="0" y1="40" x2="1200" y2="40" stroke="${t.isDark ? '#23262F' : '#E2E5EC'}" stroke-width="1"/>
    <text x="28" y="24" fill="${t.inkSecondary}" font-size="10" font-weight="700" letter-spacing="1.5" font-family="${FONT_MONO}"><tspan fill="${t.accent}">${escXml(num)}</tspan> // ${escXml(title)}</text>
    ${rightXml}`;
}

// ============================================================================
// 3D GEOMETRY: Torus Knot (p=2, q=3) & Aligned Icosahedron Measurement Cage
// ============================================================================

function buildTorusKnotGeometry(U = 34, V = 6) {
  // Exact 2-fold rotational symmetry around vertical Y-axis (U even, V even):
  // spinning 180 deg (PI) around Y loops seamlessly with zero jump!
  const R = 0.94;
  const rLoop = 0.41;
  const rTube = 0.258;

  const spineAt = (u) => {
    const rr = R + rLoop * Math.cos(3 * u);
    const x0 = rr * Math.cos(2 * u);
    const y0 = rr * Math.sin(2 * u);
    const z0 = rLoop * Math.sin(3 * u) * 1.18;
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

    const corePt = [0, R * Math.cos(2 * u), R * Math.sin(2 * u)];
    const D = vNorm(vSub(p, corePt));
    const Vvec = vNorm(vCross(T, D));
    const Uvec = vNorm(vCross(Vvec, T));

    const ring = [];
    for (let j = 0; j < V; j++) {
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

function buildAlignedIcosahedronCage(radius = 1.94) {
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

function renderTurntableFrames(isDark, frameCount = 32) {
  // U=34, V=6 => 204 quads (~98 visible/frame) x 32 frames, compact half-px precision => ~195 KB!
  const knotQuads = buildTorusKnotGeometry(34, 6);
  const cage = buildAlignedIcosahedronCage(1.94);

  const scalePx = 74.5;
  const camDist = 6.3;

  const tiltX = 0.34;
  const tiltZ = -0.16;

  const worldTilt = (v) => rotZ(rotX(v, tiltX), tiltZ);
  const project = (v) => {
    const persp = camDist / (camDist - v[2]);
    return [v[0] * scalePx * persp, v[1] * scalePx * persp, v[2]];
  };

  // Brushed Anodized Titanium & Molten Tungsten Cycles Studio Rig (SVG: -Y up, +Z camera)
  const L_softbox  = vNorm([-0.38, -0.78, 0.50]); // Overhead titanium softbox key
  const L_tungsten = vNorm([ 0.84, -0.26, 0.22]); // Razor-sharp Molten Tungsten rim/key
  const L_bounce   = vNorm([-0.74,  0.56, 0.24]); // Subtle warm tungsten under-bounce
  const L_coolRim  = vNorm([-0.82, -0.22, -0.14]); // Crisp cool titanium silhouette rim

  // Calibrated Linear RGB Studio Lights (ACES Filmic -> Dark Brushed Titanium & Molten Tungsten)
  const C_titanium = [0.68, 0.78, 0.94]; // Cool brushed gunmetal-titanium silver
  const C_specHot  = [0.96, 0.98, 1.00]; // Crisp metallic clearcoat highlight
  const C_tungsten = [1.00, 0.21, 0.014]; // Molten Tungsten #FF6A1A after ACES
  const C_coolRim  = [0.42, 0.68, 0.92]; // Metallic cool steel rim #8BB8D6

  // Deep charcoal-obsidian anodized titanium base (#12151C dark / #171B24 light)
  const baseAmbient = isDark ? [0.0055, 0.0072, 0.0115] : [0.0085, 0.0108, 0.0165];
  const strokeFacet = isDark ? 'rgba(220,228,240,0.12)' : 'rgba(14,16,20,0.16)';
  const backCageStroke = isDark ? '#3F4554' : '#B8C0CE';
  const frontCageStroke = isDark ? '#7B8494' : '#475569';
  const nodeTungsten = isDark ? '#FF6A1A' : '#E8540D';
  const nodeSilver = isDark ? '#DCE4F0' : '#334155';

  const framesXml = [];
  let totalVisiblePolys = 0;
  const basePhase = Math.PI * 0.44;

  for (let f = 0; f < frameCount; f++) {
    const spinKnot = basePhase + (f / frameCount) * Math.PI;
    const spinCage = -basePhase * 0.5 - (f / frameCount) * Math.PI;

    const cageWorld = cage.verts.map((v) => worldTilt(rotY(v, spinCage)));
    const cageProj = cageWorld.map(project);

    let backPath = '';
    let frontPath = '';
    for (const [a, b] of cage.edges) {
      const zMid = (cageWorld[a][2] + cageWorld[b][2]) * 0.5;
      const seg = `M${compactPair(cageProj[a][0], cageProj[a][1])}L${compactPair(cageProj[b][0], cageProj[b][1])}`;
      if (zMid < 0) backPath += seg;
      else frontPath += seg;
    }

    const visibleQuads = [];
    for (const q of knotQuads) {
      const nWorld = worldTilt(rotY(q.normal, spinKnot));
      const cWorld = worldTilt(rotY(q.center, spinKnot));

      const Vdir = vNorm([-cWorld[0], -cWorld[1], camDist - cWorld[2]]);
      const NdotV = vDot(nWorld, Vdir);
      if (NdotV <= 0.0) continue;

      const pts = q.verts.map((v) => project(worldTilt(rotY(v, spinKnot))));

      // Focused dark brushed-titanium PBR lobes (deep obsidian body + crisp metallic gleams)
      const dSoftbox  = Math.pow(Math.max(0, vDot(nWorld, L_softbox)), 2.15);
      const dTungsten = Math.pow(Math.max(0, vDot(nWorld, L_tungsten)), 2.35);
      const dBounce   = Math.pow(Math.max(0, vDot(nWorld, L_bounce)), 2.4);
      const dCoolRim  = Math.pow(Math.max(0, vDot(nWorld, L_coolRim)), 2.0);

      // Razor-sharp Blinn-Phong metallic clearcoat specular highlights
      const H_soft = vNorm(vAdd(L_softbox, Vdir));
      const H_tung = vNorm(vAdd(L_tungsten, Vdir));
      const sSoft = Math.pow(Math.max(0, vDot(nWorld, H_soft)), 24);
      const sTung = Math.pow(Math.max(0, vDot(nWorld, H_tung)), 22);

      // Dramatic Schlick Fresnel grazing reflections — fiery molten tungsten rim + cool steel edge
      const fresnel = Math.pow(1 - Math.max(0, Math.min(1, NdotV)), 2.55);
      const warmEdgeMix = Math.max(0, Math.min(1, nWorld[0] * 0.78 + 0.44));
      const coolEdgeMix = 1 - warmEdgeMix;

      // Machined anisotropic brushed-titanium facet banding
      const bandBoost = q.band === 0 ? 1.09 : 0.84;
      // Depth attenuation: back loops drop into rich obsidian while foreground titanium gleams
      const depthShade = 0.56 + 0.48 * Math.max(0, Math.min(1, (cWorld[2] + 1.45) / 2.9));

      let r = baseAmbient[0]
        + (dSoftbox * 0.24 * C_titanium[0] + dTungsten * 0.82 * C_tungsten[0] + dBounce * 0.18 * C_tungsten[0] + dCoolRim * 0.18 * C_coolRim[0]) * bandBoost
        + fresnel * (warmEdgeMix * 0.96 * C_tungsten[0] + coolEdgeMix * 0.36 * C_coolRim[0])
        + sSoft * 1.42 * C_specHot[0] + sTung * 1.38 * C_tungsten[0];

      let g = baseAmbient[1]
        + (dSoftbox * 0.24 * C_titanium[1] + dTungsten * 0.82 * C_tungsten[1] + dBounce * 0.18 * C_tungsten[1] + dCoolRim * 0.18 * C_coolRim[1]) * bandBoost
        + fresnel * (warmEdgeMix * 0.96 * C_tungsten[1] + coolEdgeMix * 0.36 * C_coolRim[1])
        + sSoft * 1.42 * C_specHot[1] + sTung * 1.38 * C_tungsten[1];

      let b = baseAmbient[2]
        + (dSoftbox * 0.24 * C_titanium[2] + dTungsten * 0.82 * C_tungsten[2] + dBounce * 0.18 * C_tungsten[2] + dCoolRim * 0.18 * C_coolRim[2]) * bandBoost
        + fresnel * (warmEdgeMix * 0.96 * C_tungsten[2] + coolEdgeMix * 0.36 * C_coolRim[2])
        + sSoft * 1.42 * C_specHot[2] + sTung * 1.38 * C_tungsten[2];

      r *= depthShade;
      g *= depthShade;
      b *= depthShade;

      const x0 = Math.round(pts[0][0] * 2) / 2;
      const y0 = Math.round(pts[0][1] * 2) / 2;
      const x1 = Math.round(pts[1][0] * 2) / 2;
      const y1 = Math.round(pts[1][1] * 2) / 2;
      const x2 = Math.round(pts[2][0] * 2) / 2;
      const y2 = Math.round(pts[2][1] * 2) / 2;
      const x3 = Math.round(pts[3][0] * 2) / 2;
      const y3 = Math.round(pts[3][1] * 2) / 2;

      const dStr =
        `M${compactPair(x0, y0)}` +
        `l${compactPair(x1 - x0, y1 - y0)}` +
        `${(x2 - x1) < 0 ? '' : ' '}${compactPair(x2 - x1, y2 - y1)}` +
        `${(x3 - x2) < 0 ? '' : ' '}${compactPair(x3 - x2, y3 - y2)}z`;

      visibleQuads.push({
        z: cWorld[2],
        dStr,
        fill: rgbLinearToHex(r, g, b),
      });
    }

    visibleQuads.sort((a, b) => a.z - b.z);
    totalVisiblePolys += visibleQuads.length;

    const frontNodes = [];
    for (let vi = 0; vi < cageWorld.length; vi++) {
      if (cageWorld[vi][2] > 0.35) {
        const isTungsten = vi % 4 === 0;
        frontNodes.push(
          `<circle cx="${fmtHalf(cageProj[vi][0])}" cy="${fmtHalf(cageProj[vi][1])}" r="${isTungsten ? '2.3' : '1.6'}" fill="${isTungsten ? nodeTungsten : nodeSilver}"/>`
        );
      }
    }

    const polyStr = visibleQuads.map((q) => `<path d="${q.dStr}" fill="${q.fill}"/>`).join('');

    framesXml.push(
      `<g class="f f${f}">` +
      `<path d="${backPath}" fill="none" stroke="${backCageStroke}" stroke-width="0.75" stroke-opacity="${isDark ? '0.32' : '0.38'}" stroke-dasharray="2.5 3.5"/>` +
      `<g stroke="${strokeFacet}" stroke-width="0.45" stroke-linejoin="round">${polyStr}</g>` +
      `<path d="${frontPath}" fill="none" stroke="${frontCageStroke}" stroke-width="0.9" stroke-opacity="${isDark ? '0.54' : '0.48'}"/>` +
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
// 1. HERO SVG (1200 x 400) — 32-FRAME BRUSHED TITANIUM & MOLTEN TUNGSTEN HERO
// ============================================================================

function generateHeroSvg(mode) {
  const t = getTheme(mode);
  const frameCount = 32;
  const durSec = 2.88; // 32 * 0.09s = 2.88s exact, 100/32 = 3.125% exact!
  const stepSec = durSec / frameCount;

  const { framesXml, avgPolysPerFrame } = renderTurntableFrames(t.isDark, frameCount);

  // Subtle architectural perspective drafting floor grid anchored behind sculpture
  const vpX = 955;
  const vpY = 238;
  const gridBaseOp = t.isDark ? 0.34 : 0.42;
  let floorLines = '';
  for (let x = 220; x <= 1780; x += 96) {
    floorLines += `<line x1="${vpX}" y1="${vpY}" x2="${x}" y2="402" stroke="${t.gridLine}" stroke-width="0.75" stroke-opacity="${gridBaseOp}"/>`;
  }
  const hSteps = 8;
  for (let i = 1; i <= hSteps; i++) {
    const k = Math.pow(i / hSteps, 1.8);
    const y = vpY + k * (400 - vpY);
    const op = ((t.isDark ? 0.08 : 0.10) + k * (t.isDark ? 0.28 : 0.32)).toFixed(3);
    floorLines += `<line x1="660" y1="${fmt(y)}" x2="1200" y2="${fmt(y)}" stroke="${t.gridLine}" stroke-width="0.75" stroke-opacity="${op}"/>`;
  }

  let frameCss = '';
  for (let f = 0; f < frameCount; f++) {
    const delay = f === 0 ? '0s' : `-${(durSec - f * stepSec).toFixed(2)}s`;
    frameCss += `.f${f}{animation-delay:${delay}}`;
  }

  // 4 Uniform Monochrome Hardware Spec Tags (generous symmetric padding)
  const tags = [
    { label: 'BLENDER PBR',        w: 124 },
    { label: 'VULKAN / FILAMENT',  w: 168 },
    { label: 'THREE.JS',           w: 102 },
    { label: 'KOTLIN · TS · JAVA', w: 170 },
  ];
  let tagX = 52;
  const tagsXml = tags.map((tag) => {
    const out = `<g transform="translate(${tagX}, 306)">
      <rect x="0" y="0" width="${tag.w}" height="30" rx="6" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
      <rect x="12" y="13" width="4" height="4" rx="1" fill="${t.inkMuted}"/>
      <text x="24" y="18.6" fill="${t.inkSecondary}" font-size="9.8" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${escXml(tag.label)}</text>
    </g>`;
    tagX += tag.w + 10;
    return out;
  }).join('\n    ');

  // Header Right: Clean Monochrome Pill + Pulsing Molten Tungsten Status LED (symmetric padding)
  const headerRight = `
    <g transform="translate(1010, 8)">
      <rect x="0" y="0" width="162" height="24" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
      <circle cx="14" cy="12" r="5.2" fill="${t.accent}" fill-opacity="0.20" class="live-dot"/>
      <circle cx="14" cy="12" r="2.8" fill="${t.accent}"/>
      <text x="25" y="15.5" fill="${t.inkPrimary}" font-size="9.3" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">OPEN TO INTERNSHIPS</text>
    </g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" width="100%" role="img" aria-label="Jayanth Lanka — Creative 3D Artist, Real-Time Engine Developer and Full-Stack Engineer">
  <defs>
    <clipPath id="hero-clip">
      <rect x="0.5" y="0.5" width="1199" height="399" rx="14"/>
    </clipPath>
    <radialGradient id="studio-spot" gradientUnits="userSpaceOnUse" cx="955" cy="216" r="340">
      <stop offset="0%" stop-color="${t.spot}" stop-opacity="1"/>
      <stop offset="68%" stop-color="${t.bg}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="tungsten-rim-wash" gradientUnits="userSpaceOnUse" cx="1032" cy="204" r="195">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.09' : '0.06'}"/>
      <stop offset="62%" stop-color="${t.accent}" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="floor-fade" gradientUnits="userSpaceOnUse" x1="0" y1="230" x2="0" y2="310">
      <stop offset="0%" stop-color="${t.bg}" stop-opacity="1"/>
      <stop offset="52%" stop-color="${t.bg}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="floor-left-fade" gradientUnits="userSpaceOnUse" x1="655" y1="0" x2="770" y2="0">
      <stop offset="0%" stop-color="${t.bg}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="floor-shadow" gradientUnits="userSpaceOnUse" cx="955" cy="354" r="118">
      <stop offset="0%" stop-color="${t.shadowCol}" stop-opacity="${t.isDark ? '0.68' : '0.16'}"/>
      <stop offset="60%" stop-color="${t.shadowCol}" stop-opacity="${t.isDark ? '0.20' : '0.05'}"/>
      <stop offset="100%" stop-color="${t.shadowCol}" stop-opacity="0"/>
    </radialGradient>
    <path id="hero-orbit-path" d="M 792 268 A 168 46 -15 1 0 1118 180 A 168 46 -15 1 0 792 268"/>
  </defs>

  <style>
    @keyframes tt{0%{opacity:1}3.125%{opacity:0}100%{opacity:0}}
    @keyframes floatSculpt{0%,100%{transform:translateY(0)}50%{transform:translateY(-4.5px)}}
    @keyframes dashOrbit{from{stroke-dashoffset:0}to{stroke-dashoffset:-96}}
    @keyframes blinkDot{0%,100%{opacity:1}50%{opacity:.25}}
    .f{opacity:0;animation:tt ${durSec}s steps(1,end) infinite}
    .f0{opacity:1}
    ${frameCss}
    .sculpt-float{animation:floatSculpt 5.6s ease-in-out infinite}
    .orbit-flow{animation:dashOrbit 9s linear infinite}
    .live-dot{animation:blinkDot 2.2s ease-in-out infinite}
  </style>

  <g clip-path="url(#hero-clip)">
    <!-- Obsidian / Swiss Paper Studio Chassis -->
    <rect x="0" y="0" width="1200" height="400" fill="${t.bg}"/>
    <rect x="0" y="40" width="1200" height="360" fill="url(#studio-spot)"/>
    <circle cx="1032" cy="204" r="195" fill="url(#tungsten-rim-wash)"/>

    <!-- Subtle Vertical Viewport Split Hairline -->
    <line x1="704" y1="40" x2="704" y2="400" stroke="${t.divider}" stroke-width="1"/>

    <!-- Architectural Perspective Drafting Floor Grid (Right Viewport) -->
    <g>${floorLines}</g>
    <rect x="655" y="230" width="545" height="82" fill="url(#floor-fade)"/>
    <rect x="655" y="230" width="118" height="170" fill="url(#floor-left-fade)"/>

    <!-- Grounded Turntable Contact Shadow -->
    <ellipse cx="955" cy="354" rx="116" ry="15" fill="url(#floor-shadow)"/>

    <!-- Unified Top Studio Header Bar (40px) -->
    ${renderUnifiedHeader(t, '00', 'VIEWPORT · CYCLES PBR · ACESCG', headerRight)}

    <!-- Left Swiss Editorial Identity Block -->
    <g>
      <text x="52" y="96" fill="${t.inkMuted}" font-size="10.2" font-weight="700" letter-spacing="1.8" font-family="${FONT_MONO}">CREATIVE 3D · REAL-TIME ENGINES · FULL-STACK</text>

      <!-- Solid-Ink Display Title + Molten Tungsten Period -->
      <text x="52" y="168" fill="${t.inkPrimary}" font-size="64" font-weight="900" letter-spacing="-1.6" font-family="${FONT_SANS}">JAYANTH LANKA<tspan fill="${t.accent}">.</tspan></text>

      <!-- 32px x 2.5px Molten Tungsten Accent Rule -->
      <rect x="52" y="190" width="32" height="2.5" rx="1.25" fill="${t.accent}"/>

      <!-- Crisp Two-Line Positioning Statement -->
      <text x="52" y="228" fill="${t.inkPrimary}" font-size="17" font-weight="500" font-family="${FONT_SANS}">Real-time 3D worlds, Blender PBR pipelines &amp; full-stack systems.</text>
      <text x="52" y="254" fill="${t.inkSecondary}" font-size="13.5" font-weight="500" font-family="${FONT_SANS}">Final-Year ECE @ BVCITS · Vulkan 3D Games, Shaders &amp; Web Architecture.</text>

      <!-- 4 Uniform Monochrome Hardware Spec Tags -->
      ${tagsXml}

      <!-- Architectural Colophon Micro-Note -->
      <text x="52" y="374" fill="${t.inkMuted}" font-size="9" font-weight="600" letter-spacing="1.2" font-family="${FONT_MONO}">STUDIO EDITION 03 · OBSIDIAN &amp; TUNGSTEN MONOGRAPH</text>
    </g>

    <!-- Right 32-Frame True 3D Brushed Titanium and Molten Tungsten Turntable -->
    <g>
      <!-- Camera Viewfinder Crop Marks and Optical Telemetry -->
      <path d="M 730 74 V 62 H 742 M 1166 62 H 1178 V 74 M 730 364 V 376 H 742 M 1166 376 H 1178 V 364" fill="none" stroke="${t.fiducial}" stroke-width="1.15" stroke-linecap="square"/>
      <text x="748" y="71" fill="${t.inkMuted}" font-size="9" font-weight="700" letter-spacing="1.1" font-family="${FONT_MONO}">35MM · F/1.8 · CAM 01</text>
      <text x="1160" y="71" text-anchor="end" fill="${t.inkMuted}" font-size="9" font-weight="700" letter-spacing="1.1" font-family="${FONT_MONO}">KNOT(2,3) · 32F · PBR</text>
      <text x="748" y="373" fill="${t.inkMuted}" font-size="8.8" font-weight="600" letter-spacing="1.0" font-family="${FONT_MONO}">TITANIUM / TUNGSTEN · 2.88S LOOP</text>

      <!-- Back Equatorial Measurement Orbit Track -->
      <ellipse cx="955" cy="224" rx="168" ry="46" transform="rotate(-15 955 224)" fill="none" stroke="${t.fiducial}" stroke-width="1" stroke-opacity="${t.isDark ? '0.55' : '0.65'}" stroke-dasharray="6 6" class="orbit-flow"/>

      <!-- 32-Frame Backface-Culled Painter-Sorted 3D Sculpture + Wireframe Cage -->
      <g transform="translate(955, 224)">
        <g class="sculpt-float">
${framesXml}
        </g>
      </g>

      <!-- Front Specular Tungsten Measurement Arc + Orbiting Tracking Bead -->
      <path d="M 792 268 A 168 46 -15 0 0 1118 180" fill="none" stroke="${t.accent}" stroke-width="1.5" stroke-opacity="0.82" stroke-linecap="round"/>
      <circle r="3.2" fill="${t.accent}">
        <animateMotion dur="6.4s" repeatCount="indefinite">
          <mpath href="#hero-orbit-path"/>
        </animateMotion>
      </circle>
      <circle r="1.4" fill="#FFFFFF">
        <animateMotion dur="6.4s" repeatCount="indefinite">
          <mpath href="#hero-orbit-path"/>
        </animateMotion>
      </circle>

      <!-- Blender XYZ Axis Gizmo (Restrained Studio Monochrome + Tungsten X) -->
      <g transform="translate(1142, 342)">
        <circle cx="0" cy="0" r="26" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
        <line x1="0" y1="0" x2="15" y2="5.5" stroke="${t.accent}" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="-14" y2="6.5" stroke="${t.inkSecondary}" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="0" y2="-16" stroke="${t.coolRim}" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="16.5" cy="6" r="4.8" fill="${t.accent}"/>
        <circle cx="-15" cy="7" r="4.8" fill="${t.isDark ? '#3F4554' : '#475569'}"/>
        <circle cx="0" cy="-17" r="4.8" fill="${t.isDark ? '#4E6B82' : '#64748B'}"/>
        <text x="16.5" y="8.4" text-anchor="middle" fill="#FFFFFF" font-size="6.8" font-weight="800" font-family="${FONT_MONO}">X</text>
        <text x="-15" y="9.4" text-anchor="middle" fill="#FFFFFF" font-size="6.8" font-weight="800" font-family="${FONT_MONO}">Y</text>
        <text x="0" y="-14.6" text-anchor="middle" fill="#FFFFFF" font-size="6.8" font-weight="800" font-family="${FONT_MONO}">Z</text>
      </g>
    </g>

    <!-- Corner Architectural Drafting Fiducials -->
    ${renderCornerFiducials(1200, 400, t.fiducial, 10, 7)}
  </g>

  <rect x="0.5" y="0.5" width="1199" height="399" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;

  return { svg, meta: { frames: frameCount, avgPolysPerFrame } };
}

// ============================================================================
// 2. MONOCHROME TITANIUM STUDIO KEYCAPS (156 x 42) — 5 SOCIAL PILLS
// ============================================================================

const STUDIO_KEYCAPS = [
  {
    key: 'portfolio',
    title: 'PORTFOLIO',
    sub: 'vercel.app',
    active: true,
    icon: '<circle cx="12" cy="12" r="8.5"/><path d="M4 9.5h16M4 14.5h16M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17"/>',
  },
  {
    key: 'linkedin',
    title: 'LINKEDIN',
    sub: 'jayanth-lanka',
    active: false,
    icon: '<path d="M16 8.5a5.5 5.5 0 0 1 5.5 5.5v6.5h-3.8v-6.5a1.8 1.8 0 0 0-3.6 0v6.5h-3.8V14A5.5 5.5 0 0 1 16 8.5z"/><rect x="2.8" y="9" width="3.8" height="11.5"/><circle cx="4.7" cy="4.5" r="1.9"/>',
  },
  {
    key: 'x',
    title: 'X',
    sub: '@Kazuya_lanka',
    active: false,
    icon: '<path d="M4.5 4.5l15 15M19.5 4.5l-15 15"/>',
  },
  {
    key: 'instagram',
    title: 'INSTAGRAM',
    sub: '@Kazuya_lanka',
    active: false,
    icon: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.8"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.2" cy="6.8" r="0.8"/>',
  },
  {
    key: 'email',
    title: 'EMAIL',
    sub: 'gmail.com',
    active: false,
    icon: '<rect x="2.8" y="4.8" width="18.4" height="14.4" rx="2.8"/><path d="M3.2 6.4L12 13l8.8-6.6"/>',
  },
];

function generateKeycapSvg(pill, mode) {
  const t = getTheme(mode);
  const borderCol = pill.active ? t.accentBorder : t.border;
  const iconStroke = pill.active ? t.accent : (t.isDark ? '#DCE4F0' : '#1E2430');

  const indicatorXml = pill.active
    ? `<circle cx="144" cy="11.5" r="5" fill="${t.accent}" fill-opacity="0.18"/>
  <circle cx="144" cy="11.5" r="2.6" fill="${t.accent}"/>`
    : `<circle cx="144" cy="11.5" r="1.6" fill="${t.fiducial}" fill-opacity="0.7"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 42" width="156" height="42" role="img" aria-label="${escXml(pill.title)} — ${escXml(pill.sub)}">
  <rect x="0.75" y="0.75" width="154.5" height="40.5" rx="10" fill="${t.surface}" stroke="${borderCol}" stroke-width="1"/>
  <line x1="12" y1="1.75" x2="144" y2="1.75" stroke="${t.bevelTop}" stroke-width="1" stroke-linecap="round"/>
  <rect x="9" y="9" width="24" height="24" rx="6" fill="${t.keywell}" stroke="${t.keywellBorder}" stroke-width="1"/>
  <g transform="translate(13.5, 13.5) scale(0.625)" fill="none" stroke="${iconStroke}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    ${pill.icon}
  </g>
  <text x="41" y="18.8" fill="${t.inkPrimary}" font-size="10.2" font-weight="800" letter-spacing="0.65" font-family="${FONT_SANS}">${escXml(pill.title)}</text>
  <text x="41" y="31.5" fill="${t.inkMuted}" font-size="8.8" font-weight="600" font-family="${FONT_MONO}">${escXml(pill.sub)}</text>
  ${indicatorXml}
</svg>
`;
}

// ============================================================================
// 3. IRONFLIGHT64 SVG (1200 x 304) — 01 // FLAGSHIP ENGINE · PRIVATE v15.3
// ============================================================================

function generateIronFlightSvg(mode) {
  const t = getTheme(mode);
  const cx = 1008;
  const cy = 172;

  // 36 precision azimuth ticks around outer range ring
  const ticks = [];
  for (let i = 0; i < 36; i++) {
    const rad = (i * 10 * Math.PI) / 180;
    const isMajor = i % 3 === 0;
    const rIn = isMajor ? 92 : 97;
    const rOut = isMajor ? 103 : 102;
    const x1 = cx + Math.cos(rad) * rIn;
    const y1 = cy + Math.sin(rad) * rIn;
    const x2 = cx + Math.cos(rad) * rOut;
    const y2 = cy + Math.sin(rad) * rOut;
    const stroke = isMajor ? t.accent : (t.isDark ? '#4B5563' : '#94A3B8');
    const op = isMajor ? '0.90' : '0.52';
    ticks.push(
      `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${stroke}" stroke-width="${isMajor ? '1.5' : '1'}" stroke-opacity="${op}"/>`
    );
  }

  // 10 machined segmented titanium core blades
  const blades = [];
  for (let i = 0; i < 10; i++) {
    const a0 = ((i * 36 + 6) * Math.PI) / 180;
    const a1 = ((i * 36 + 30) * Math.PI) / 180;
    const rIn = 31;
    const rOut = 45;
    const p1 = `${fmt(cx + Math.cos(a0) * rIn)},${fmt(cy + Math.sin(a0) * rIn)}`;
    const p2 = `${fmt(cx + Math.cos(a0) * rOut)},${fmt(cy + Math.sin(a0) * rOut)}`;
    const p3 = `${fmt(cx + Math.cos(a1) * rOut)},${fmt(cy + Math.sin(a1) * rOut)}`;
    const p4 = `${fmt(cx + Math.cos(a1) * rIn)},${fmt(cy + Math.sin(a1) * rIn)}`;
    blades.push(
      `<polygon points="${p1} ${p2} ${p3} ${p4}" fill="${t.isDark ? '#8F98A8' : '#334155'}" fill-opacity="${t.isDark ? '0.78' : '0.72'}" stroke="${t.isDark ? '#DCE4F0' : '#0E1014'}" stroke-width="0.6" stroke-opacity="0.35"/>`
    );
  }

  // 58-degree rotating molten tungsten radar sweep wedge
  const sweepR = 98;
  const sweepRad = (58 * Math.PI) / 180;
  const sxEnd = cx + Math.cos(-sweepRad) * sweepR;
  const syEnd = cy + Math.sin(-sweepRad) * sweepR;
  const radarWedgePath = `M ${cx} ${cy} L ${cx + sweepR} ${cy} A ${sweepR} ${sweepR} 0 0 0 ${fmt(sxEnd)} ${fmt(syEnd)} Z`;

  // 3 synchronized tactical lock-on reticles (T-01, T-02, T-03) with chassis-matched external callout pills
  const targets = [
    { x: cx + 50, y: cy - 42, primary: true,  delay: '0.3s', label: 'T-01', px: cx + 108, py: cy - 56, lx1: cx + 57, ly1: cy - 45, lx2: cx + 108, ly2: cy - 48 },
    { x: cx - 54, y: cy - 36, primary: false, delay: '1.8s', label: 'T-02', px: cx - 148, py: cy - 50, lx1: cx - 61, ly1: cy - 39, lx2: cx - 112, ly2: cy - 42 },
    { x: cx - 34, y: cy + 54, primary: true,  delay: '3.2s', label: 'T-03', px: cx - 138, py: cy + 62, lx1: cx - 41, ly1: cy + 58, lx2: cx - 102, ly2: cy + 70 },
  ];
  const targetsXml = targets.map((tg) => {
    const col = tg.primary ? t.accent : (t.isDark ? '#DCE4F0' : '#334155');
    const pillStroke = tg.primary ? t.accentBorder : t.border;
    const b = 6.5;
    const leg = 3.2;
    const brackets =
      `M${tg.x - b} ${tg.y - b + leg}V${tg.y - b}H${tg.x - b + leg}` +
      `M${tg.x + b - leg} ${tg.y - b}H${tg.x + b}V${tg.y - b + leg}` +
      `M${tg.x - b} ${tg.y + b - leg}V${tg.y + b}H${tg.x - b + leg}` +
      `M${tg.x + b - leg} ${tg.y + b}H${tg.x + b}V${tg.y + b - leg}`;
    return `
    <g class="target-blip" style="animation-delay:${tg.delay}">
      <line x1="${tg.lx1}" y1="${tg.ly1}" x2="${tg.lx2}" y2="${tg.ly2}" stroke="${col}" stroke-width="0.9" stroke-opacity="0.65" stroke-dasharray="2 2"/>
      <path d="${brackets}" fill="none" stroke="${col}" stroke-width="1.35"/>
      <circle cx="${tg.x}" cy="${tg.y}" r="2.2" fill="${col}"/>
      <rect x="${tg.px}" y="${tg.py}" width="36" height="16" rx="3" fill="${t.bg}" fill-opacity="0.94" stroke="${pillStroke}" stroke-width="0.9"/>
      <text x="${tg.px + 18}" y="${tg.py + 11}" text-anchor="middle" fill="${col}" font-size="8.4" font-weight="700" letter-spacing="0.7" font-family="${FONT_MONO}">${tg.label}</text>
    </g>`;
  }).join('');

  // 4-Column Architectural Hairline Stat Grid
  const stats = [
    { val: '61',       lbl: 'STUDIO .GLB ASSETS', x: 0 },
    { val: '120 Hz',   lbl: 'VULKAN + ACES',      x: 183 },
    { val: '6 SUITS',  lbl: 'GLTFIO RIGS',        x: 366 },
    { val: '5 BIOMES', lbl: 'BOSS PHASES',        x: 549 },
  ];
  const statCellsXml = stats.map((s, idx) => `
      ${idx > 0 ? `<line x1="${s.x}" y1="0" x2="${s.x}" y2="74" stroke="${t.border}" stroke-width="1"/>` : ''}
      <circle cx="${s.x + 165}" cy="16" r="2.2" fill="${t.accent}" fill-opacity="${idx === 0 || idx === 1 ? '0.9' : '0.45'}"/>
      <text x="${s.x + 18}" y="35" fill="${t.inkPrimary}" font-size="21" font-weight="800" letter-spacing="-0.4" font-family="${FONT_SANS}">${escXml(s.val)}</text>
      <text x="${s.x + 18}" y="56" fill="${t.inkMuted}" font-size="8.8" font-weight="700" letter-spacing="0.85" font-family="${FONT_MONO}">${escXml(s.lbl)}</text>`).join('');

  const headerRight = `<text x="1172" y="24" text-anchor="end" fill="${t.inkMuted}" font-size="10" font-weight="600" letter-spacing="1.2" font-family="${FONT_MONO}">PRIVATE REPO TEASER · v15.3</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 304" width="100%" role="img" aria-label="IronFlight 64 v15.3 — Native Android Vulkan 3D Engine Private Build Teaser">
  <defs>
    <clipPath id="if-clip">
      <rect x="0.5" y="0.5" width="1199" height="303" rx="14"/>
    </clipPath>
    <radialGradient id="if-spot" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="185">
      <stop offset="0%" stop-color="${t.spot}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="if-core-wash" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="88">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.20' : '0.13'}"/>
      <stop offset="55%" stop-color="${t.accent}" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="radar-sweep-grad" gradientUnits="userSpaceOnUse" x1="${cx + sweepR}" y1="${cy}" x2="${fmt(cx + sweepR * 0.38)}" y2="${fmt(cy - sweepR * 0.85)}">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.36' : '0.28'}"/>
      <stop offset="55%" stop-color="${t.accent}" stop-opacity="0.09"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes spinCW{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    @keyframes spinCCW{from{transform:rotate(360deg)}to{transform:rotate(0deg)}}
    @keyframes corePulse{0%,100%{opacity:.74}50%{opacity:1}}
    @keyframes targetPing{0%,100%{opacity:.58}15%{opacity:1}44%{opacity:.88}76%{opacity:.55}}
    .radar-sweep{transform-origin:${cx}px ${cy}px;animation:spinCW 4.8s linear infinite}
    .ring-cw{transform-origin:${cx}px ${cy}px;animation:spinCW 26s linear infinite}
    .ring-ccw{transform-origin:${cx}px ${cy}px;animation:spinCCW 16s linear infinite}
    .core-pulse{animation:corePulse 2.6s ease-in-out infinite}
    .target-blip{animation:targetPing 4.8s ease-in-out infinite}
  </style>

  <g clip-path="url(#if-clip)">
    <rect x="0" y="0" width="1200" height="304" fill="${t.bg}"/>
    <circle cx="${cx}" cy="${cy}" r="185" fill="url(#if-spot)"/>
    <circle cx="${cx}" cy="${cy}" r="88" fill="url(#if-core-wash)" class="core-pulse"/>

    <!-- Unified Top Studio Header Bar (40px) -->
    ${renderUnifiedHeader(t, '01', 'FLAGSHIP ENGINE', headerRight)}

    <!-- Architectural Vertical Split Rule -->
    <line x1="808" y1="40" x2="808" y2="304" stroke="${t.divider}" stroke-width="1"/>

    <!-- Left Engineering Specification Plate -->
    <g>
      <text x="44" y="96" fill="${t.inkPrimary}" font-size="38" font-weight="900" letter-spacing="-0.8" font-family="${FONT_SANS}">IRONFLIGHT <tspan fill="${t.accent}">64</tspan></text>

      <!-- Architecture Tag -->
      <g transform="translate(362, 70)">
        <rect x="0" y="0" width="194" height="24" rx="5" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
        <text x="97" y="15.5" text-anchor="middle" fill="${t.inkSecondary}" font-size="9.2" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">ARM64-V8A · ANDROID NATIVE</text>
      </g>

      <!-- Two-Line Engineering Brief -->
      <text x="44" y="126" fill="${t.inkSecondary}" font-size="14.5" font-weight="500" font-family="${FONT_SANS}">Native 3D aerial combat engine in Kotlin, Google Filament 1.82 Vulkan &amp; custom Blender PBR.</text>
      <text x="44" y="148" fill="${t.inkMuted}" font-size="11.2" font-weight="600" letter-spacing="0.4" font-family="${FONT_MONO}">ACES Filmic Tone Mapping · HDR Bloom · Zero-GC Entity Pools · 2.0ms Median GPU</text>

      <!-- 4-Column Architectural Hairline Stat Grid -->
      <g transform="translate(44, 170)">
        <rect x="0" y="0" width="732" height="74" rx="8" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
        ${statCellsXml}
      </g>

      <!-- Bottom Pipeline Spec Strip -->
      <text x="44" y="276" fill="${t.inkSecondary}" font-size="10.2" font-weight="700" letter-spacing="0.7" font-family="${FONT_MONO}"><tspan fill="${t.accent}">PIPELINE</tspan> // BLENDER CYCLES ORM/NORMAL → GLTFIO INSTANCING → 120 HZ CHOREOGRAPHER</text>
    </g>

    <!-- Right Aerospace Targeting Radar and Machined Arc-Core Chamber -->
    <g>
      <!-- Precision Crosshairs -->
      <line x1="846" y1="${cy}" x2="1170" y2="${cy}" stroke="${t.divider}" stroke-width="1" stroke-dasharray="3 5"/>
      <line x1="${cx}" y1="62" x2="${cx}" y2="282" stroke="${t.divider}" stroke-width="1" stroke-dasharray="3 5"/>

      <!-- Geometric Concentric Range Rings -->
      <circle cx="${cx}" cy="${cy}" r="102" fill="none" stroke="${t.border}" stroke-width="1"/>
      <circle cx="${cx}" cy="${cy}" r="76" fill="none" stroke="${t.border}" stroke-width="1" stroke-dasharray="4 4"/>
      <circle cx="${cx}" cy="${cy}" r="53" fill="none" stroke="${t.border}" stroke-width="1"/>

      <!-- Rotating Molten Tungsten Radar Sweep Wedge -->
      <g class="radar-sweep">
        <path d="${radarWedgePath}" fill="url(#radar-sweep-grad)"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + sweepR}" y2="${cy}" stroke="${t.accent}" stroke-width="1.6" stroke-opacity="0.92"/>
      </g>

      <!-- Outer Azimuth Ticks + Segmented Calibration Arc (CW) -->
      <g class="ring-cw">
        ${ticks.join('\n        ')}
        <circle cx="${cx}" cy="${cy}" r="86" fill="none" stroke="${t.isDark ? '#6B7280' : '#94A3B8'}" stroke-width="1.3" stroke-opacity="0.65" stroke-dasharray="38 18 10 22"/>
      </g>

      <!-- Counter-Rotating Machined Segmented Titanium Core Ring (CCW) -->
      <g class="ring-ccw">
        <circle cx="${cx}" cy="${cy}" r="66" fill="none" stroke="${t.accent}" stroke-width="1.4" stroke-opacity="0.65" stroke-dasharray="22 20 8 20"/>
        ${blades.join('\n        ')}
      </g>

      <!-- Machined Central Arc-Core Housing -->
      <circle cx="${cx}" cy="${cy}" r="23" fill="${t.surface}" stroke="${t.isDark ? '#DCE4F0' : '#334155'}" stroke-width="1.5"/>
      <polygon points="${cx},${cy - 15} ${cx + 13},${cy - 7.5} ${cx + 13},${cy + 7.5} ${cx},${cy + 15} ${cx - 13},${cy + 7.5} ${cx - 13},${cy - 7.5}" fill="none" stroke="${t.inkMuted}" stroke-width="0.95"/>
      <circle cx="${cx}" cy="${cy}" r="9.5" fill="${t.accent}" fill-opacity="0.24" class="core-pulse"/>
      <circle cx="${cx}" cy="${cy}" r="5.2" fill="${t.accent}" class="core-pulse"/>
      <circle cx="${cx}" cy="${cy}" r="2.2" fill="#FFF3EB"/>

      <!-- 3 Synchronized Target Lock-On Reticles -->
      ${targetsXml}

      <!-- Chamber Corner Range Ticks and Micro Telemetry -->
      <path d="M 840 70 V 58 H 852 M 1164 58 H 1176 V 70 M 840 274 V 286 H 852 M 1164 286 H 1176 V 274" fill="none" stroke="${t.fiducial}" stroke-width="1.15" stroke-linecap="square"/>
      <text x="858" y="67" fill="${t.inkMuted}" font-size="8.4" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">MACH 2.4 · HUD</text>
      <text x="1158" y="67" text-anchor="end" fill="${t.inkMuted}" font-size="8.4" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">ALT 4.2K · 2.0MS GPU</text>
      <text x="${cx}" y="293" text-anchor="middle" fill="${t.inkMuted}" font-size="8.6" font-weight="700" letter-spacing="1.4" font-family="${FONT_MONO}">VULKAN PBR · LOCK-ON READY</text>
    </g>

    ${renderCornerFiducials(1200, 304, t.fiducial, 10, 7)}
  </g>

  <rect x="0.5" y="0.5" width="1199" height="303" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

// ============================================================================
// 4. 4 CLICKABLE BENTO PROJECT CARDS (590 x 216, DARK + LIGHT = 8 FILES)
// ============================================================================

const BENTO_PROJECTS = [
  {
    key: 'portfolio',
    num: '01',
    category: 'WEB · 3D',
    status: 'LIVE ON VERCEL ↗',
    isLive: true,
    title: 'Digital HQ & 3D Portfolio',
    desc1: 'Full-stack studio HQ with Three.js / R3F interactive',
    desc2: 'shaders, telemetry analytics & JWT-secured CMS.',
    tags: ['React', 'TypeScript', 'Three.js', 'Express', 'MongoDB'],
    repo: 'github.com/jayanthlanka22-art/portfolio',
    emblem: 'cube',
  },
  {
    key: 'shophub',
    num: '02',
    category: 'COMMERCE',
    status: 'LIVE ON RENDER ↗',
    isLive: true,
    title: 'ShopHub E-Commerce',
    desc1: 'Commerce engine with guest-to-auth cart merge, order',
    desc2: 'state machine, httpOnly refresh auth & admin suite.',
    tags: ['React', 'TypeScript', 'Zustand', 'Express', 'MongoDB'],
    repo: 'github.com/jayanthlanka22-art/shophub',
    emblem: 'commerce',
  },
  {
    key: 'taskflow',
    num: '03',
    category: 'REAL-TIME',
    status: 'OPEN SOURCE ↗',
    isLive: false,
    title: 'TaskFlow Real-Time Kanban',
    desc1: 'Collaborative workspace with Socket.IO multi-tab sync,',
    desc2: 'rotating token reuse detection, RBAC & Zod schemas.',
    tags: ['React', 'TypeScript', 'Socket.IO', 'Express', 'MongoDB'],
    repo: 'github.com/jayanthlanka22-art/taskflow',
    emblem: 'kanban',
  },
  {
    key: 'bytestream',
    num: '04',
    category: 'PUBLISHING',
    status: 'OPEN SOURCE ↗',
    isLive: false,
    title: 'ByteStream Publishing',
    desc1: 'Layered monorepo CMS with Controller → Service → ORM',
    desc2: 'isolation, in-memory JWT & silent refresh flows.',
    tags: ['React', 'TypeScript', 'Prisma', 'Express', 'Tailwind'],
    repo: 'github.com/jayanthlanka22-art/blogging-platform',
    emblem: 'strata',
  },
];

function renderMiniEmblem(kind, t) {
  const monoStrong = t.isDark ? '#DCE4F0' : '#1E2430';
  const monoMid = t.isDark ? '#7B8494' : '#64748B';
  const monoFaint = t.isDark ? '#323744' : '#CBD2DE';

  if (kind === 'cube') {
    // 3D isometric wireframe cube + axes inside 84x64 box (centered at 42, 32)
    return `
      <!-- Subtle drafting cross -->
      <line x1="8" y1="32" x2="76" y2="32" stroke="${monoFaint}" stroke-width="0.7" stroke-dasharray="2 3"/>
      <line x1="42" y1="6" x2="42" y2="58" stroke="${monoFaint}" stroke-width="0.7" stroke-dasharray="2 3"/>
      <!-- Back hidden isometric edges -->
      <path d="M42 12V32M42 32L24 42M42 32L60 42" fill="none" stroke="${monoMid}" stroke-width="0.9" stroke-dasharray="2 2"/>
      <!-- Front isometric wireframe cube -->
      <polygon points="42,12 60,22 60,42 42,52 24,42 24,22" fill="none" stroke="${monoStrong}" stroke-width="1.25" stroke-linejoin="round"/>
      <path d="M24 22L42 32L60 22M42 32V52" fill="none" stroke="${monoStrong}" stroke-width="1.15" stroke-linejoin="round"/>
      <!-- Inner floating isometric diamond core -->
      <polygon points="42,22 50,26.5 42,31 34,26.5" fill="${t.accentTint}" stroke="${t.accent}" stroke-width="1"/>
      <!-- Precision axis indicator ticks -->
      <line x1="60" y1="42" x2="69" y2="47" stroke="${t.accent}" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="42" cy="12" r="2.3" fill="${t.accent}"/>
      <circle cx="60" cy="22" r="1.6" fill="${monoStrong}"/>
      <circle cx="24" cy="22" r="1.6" fill="${monoStrong}"/>`;
  }

  if (kind === 'commerce') {
    // Isometric stacked commerce strata / order state machine nodes inside 84x64
    return `
      <!-- Vertical registration axis -->
      <line x1="42" y1="8" x2="42" y2="56" stroke="${monoFaint}" stroke-width="0.8" stroke-dasharray="2 2"/>
      <!-- Bottom layer: Order FSM -->
      <polygon points="42,36 66,46 42,56 18,46" fill="${t.subRow}" stroke="${monoMid}" stroke-width="1.05" stroke-linejoin="round"/>
      <!-- Middle layer: Cart Merge -->
      <polygon points="42,23 66,33 42,43 18,33" fill="${t.surface}" stroke="${monoStrong}" stroke-width="1.1" stroke-linejoin="round"/>
      <!-- Top layer: Active Checkout State -->
      <polygon points="42,10 66,20 42,30 18,20" fill="${t.accentTint}" stroke="${t.accent}" stroke-width="1.2" stroke-linejoin="round"/>
      <!-- State machine side nodes -->
      <path d="M70 20V33M70 33V46" fill="none" stroke="${monoMid}" stroke-width="0.9"/>
      <circle cx="70" cy="20" r="2.2" fill="${t.accent}"/>
      <circle cx="70" cy="33" r="1.8" fill="${monoStrong}"/>
      <circle cx="70" cy="46" r="1.8" fill="${monoMid}"/>
      <circle cx="42" cy="20" r="2" fill="${t.accent}"/>`;
  }

  if (kind === 'kanban') {
    // 3-column minimalist Kanban lanes with animated tungsten sync pulse inside 84x64
    return `
      <!-- 3 Minimalist Kanban Columns -->
      <rect x="8"  y="10" width="20" height="44" rx="3" fill="${t.subRow}" stroke="${monoFaint}" stroke-width="0.9"/>
      <rect x="32" y="10" width="20" height="44" rx="3" fill="${t.subRow}" stroke="${monoFaint}" stroke-width="0.9"/>
      <rect x="56" y="10" width="20" height="44" rx="3" fill="${t.subRow}" stroke="${monoFaint}" stroke-width="0.9"/>
      <!-- Column 1 cards -->
      <rect x="11" y="15" width="14" height="7" rx="1.5" fill="none" stroke="${monoMid}" stroke-width="1"/>
      <rect x="11" y="25" width="14" height="7" rx="1.5" fill="none" stroke="${monoMid}" stroke-width="1"/>
      <rect x="11" y="35" width="14" height="7" rx="1.5" fill="none" stroke="${monoFaint}" stroke-width="1"/>
      <!-- Column 2 active card (Tungsten) -->
      <rect x="35" y="15" width="14" height="9" rx="1.5" fill="${t.accentTint}" stroke="${t.accent}" stroke-width="1.15"/>
      <rect x="35" y="27" width="14" height="7" rx="1.5" fill="none" stroke="${monoMid}" stroke-width="1"/>
      <!-- Column 3 done cards -->
      <rect x="59" y="15" width="14" height="7" rx="1.5" fill="none" stroke="${monoStrong}" stroke-width="1"/>
      <rect x="59" y="25" width="14" height="7" rx="1.5" fill="none" stroke="${monoMid}" stroke-width="1"/>
      <rect x="59" y="35" width="14" height="7" rx="1.5" fill="none" stroke="${monoMid}" stroke-width="1"/>
      <!-- Animated Socket.IO Sync Bus -->
      <path d="M 18 48 C 30 56, 54 56, 66 48" fill="none" stroke="${t.accent}" stroke-width="1" stroke-opacity="0.7" stroke-dasharray="2 2"/>
      <circle r="2.4" fill="${t.accent}">
        <animateMotion dur="2.6s" repeatCount="indefinite" path="M 18 48 C 30 56, 54 56, 66 48"/>
      </circle>`;
  }

  // 'strata': Layered clean-architecture strata (SPA -> API -> ORM)
  return `
    <!-- Clean Architecture Vertical Bus -->
    <line x1="20" y1="22" x2="20" y2="44" stroke="${t.accent}" stroke-width="1.1"/>
    <line x1="64" y1="22" x2="64" y2="44" stroke="${monoMid}" stroke-width="0.9" stroke-dasharray="2 2"/>
    <!-- Plate 1: SPA -->
    <rect x="10" y="9" width="64" height="12" rx="2.5" fill="${t.surface}" stroke="${monoStrong}" stroke-width="1.05"/>
    <text x="42" y="17.5" text-anchor="middle" fill="${monoStrong}" font-size="7.2" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">SPA</text>
    <!-- Plate 2: API (Tungsten highlight) -->
    <rect x="10" y="26" width="64" height="12" rx="2.5" fill="${t.accentTint}" stroke="${t.accent}" stroke-width="1.1"/>
    <text x="42" y="34.5" text-anchor="middle" fill="${t.accent}" font-size="7.2" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">API</text>
    <!-- Plate 3: ORM -->
    <rect x="10" y="43" width="64" height="12" rx="2.5" fill="${t.subRow}" stroke="${monoMid}" stroke-width="1.05"/>
    <text x="42" y="51.5" text-anchor="middle" fill="${monoMid}" font-size="7.2" font-weight="700" letter-spacing="1.2" font-family="${FONT_MONO}">ORM</text>
    <!-- Bus junction nodes -->
    <circle cx="20" cy="15" r="1.8" fill="${monoStrong}"/>
    <circle cx="20" cy="32" r="2.2" fill="${t.accent}"/>
    <circle cx="20" cy="49" r="1.8" fill="${monoMid}"/>`;
}

function generateBentoCardSvg(proj, mode) {
  const t = getTheme(mode);

  // Measure & lay out monochrome tech pills cleanly on 1 single line (y=134)
  let px = 22;
  const pillsXml = proj.tags.map((tag) => {
    const w = Math.max(58, Math.round(tag.length * 7.2 + 24));
    const out = `<g transform="translate(${px}, 134)">
      <rect x="0" y="0" width="${w}" height="24" rx="5" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
      <text x="${fmt(w / 2)}" y="15.5" text-anchor="middle" fill="${t.inkSecondary}" font-size="10.2" font-weight="700" letter-spacing="0.3" font-family="${FONT_MONO}">${escXml(tag)}</text>
    </g>`;
    px += w + 8;
    return out;
  }).join('\n    ');

  // Right status in micro-header: tungsten LED dot on live deployments
  const statusTextWidth = Math.round(proj.status.length * 6.5);
  const liveDotX = 568 - statusTextWidth - 10;
  const statusXml = proj.isLive
    ? `<circle cx="${liveDotX}" cy="17.5" r="4.8" fill="${t.accent}" fill-opacity="0.20"/>
    <circle cx="${liveDotX}" cy="17.5" r="2.5" fill="${t.accent}"/>
    <text x="568" y="21" text-anchor="end" fill="${t.inkPrimary}" font-size="9.6" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">${escXml(proj.status)}</text>`
    : `<text x="568" y="21" text-anchor="end" fill="${t.inkMuted}" font-size="9.6" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">${escXml(proj.status)}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 590 216" width="100%" role="img" aria-label="${escXml(proj.title)} — ${escXml(proj.category)}">
  <defs>
    <clipPath id="card-clip-${proj.key}">
      <rect x="0.5" y="0.5" width="589" height="215" rx="12"/>
    </clipPath>
  </defs>

  <g clip-path="url(#card-clip-${proj.key})">
    <!-- Obsidian / Swiss Paper Chassis -->
    <rect x="0" y="0" width="590" height="216" fill="${t.bg}"/>

    <!-- Micro-Header Strip (34px) -->
    <rect x="0" y="0" width="590" height="34" fill="${t.headerBg}"/>
    <line x1="0" y1="34" x2="590" y2="34" stroke="${t.isDark ? '#23262F' : '#E2E5EC'}" stroke-width="1"/>
    <text x="22" y="21" fill="${t.inkSecondary}" font-size="9.8" font-weight="700" letter-spacing="1.4" font-family="${FONT_MONO}"><tspan fill="${t.accent}">${escXml(proj.num)}</tspan> / ${escXml(proj.category)}</text>
    ${statusXml}

    <!-- Left Editorial Body (strictly cleared before x=482 mini-emblem!) -->
    <text x="22" y="69" fill="${t.inkPrimary}" font-size="20.5" font-weight="800" letter-spacing="-0.4" font-family="${FONT_SANS}">${escXml(proj.title)}</text>
    <text x="22" y="94" fill="${t.inkSecondary}" font-size="13.2" font-weight="500" font-family="${FONT_SANS}">${escXml(proj.desc1)}</text>
    <text x="22" y="113" fill="${t.inkSecondary}" font-size="13.2" font-weight="500" font-family="${FONT_SANS}">${escXml(proj.desc2)}</text>

    <!-- Top-Right Bespoke Minimalist Architectural Wireframe Mini-Emblem (84 x 64) -->
    <g transform="translate(484, 48)">
      <rect x="0" y="0" width="84" height="64" rx="8" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
      ${renderMiniEmblem(proj.emblem, t)}
    </g>

    <!-- Monochrome Tech Stack Pills (1 single line) -->
    ${pillsXml}

    <!-- Bottom Architectural Hairline Footer -->
    <rect x="0" y="176" width="590" height="40" fill="${t.headerBg}"/>
    <line x1="0" y1="176" x2="590" y2="176" stroke="${t.isDark ? '#23262F' : '#E2E5EC'}" stroke-width="1"/>
    <text x="22" y="199.5" fill="${t.inkMuted}" font-size="10.4" font-weight="600" letter-spacing="0.2" font-family="${FONT_MONO}">${escXml(proj.repo)}</text>
    <text x="568" y="199.5" text-anchor="end" fill="${t.accent}" font-size="10.4" font-weight="800" letter-spacing="1.0" font-family="${FONT_MONO}">EXPLORE ↗</text>

    ${renderCornerFiducials(590, 216, t.fiducial, 7, 5)}
  </g>

  <rect x="0.5" y="0.5" width="589" height="215" rx="12" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

// ============================================================================
// 5. PIPELINE SVG (1200 x 276) — 05 // STUDIO PIPELINE (BLENDER SHADER EDITOR)
// ============================================================================

function generatePipelineSvg(mode) {
  const t = getTheme(mode);

  const silverSocket = t.isDark ? '#A1A7B3' : '#64748B';
  const steelCap = t.isDark ? '#64748B' : '#64748B';
  const titaniumCap = t.isDark ? '#A1A7B3' : '#475569';

  const nodes = [
    {
      x: 38,
      code: 'NODE 01',
      title: '3D & PBR ART',
      cap: t.accent,
      accentCode: true,
      rows: [
        ['Blender 5.x',   'Hard-Surface & UVs',      true],
        ['Cycles Baking', 'ORM · Normal · Emissive', false],
        ['Look-Dev',      'Shader Nodes & ACES',     false],
        ['Motion & Edit', 'Turntables & Shorts',     false],
      ],
      inSockets: [],
      outSockets: [
        { y: 115, c: t.accent, primary: true },
        { y: 151, c: silverSocket, primary: false },
        { y: 187, c: silverSocket, primary: false },
      ],
    },
    {
      x: 432,
      code: 'NODE 02',
      title: 'REAL-TIME ENGINE',
      cap: titaniumCap,
      accentCode: false,
      rows: [
        ['Google Filament',   'Vulkan · GLES 3 · ACES', true],
        ['glTF 2.0 / gltfio', 'Instanced PBR Rigs',     false],
        ['Three.js & R3F',    'WebGL Shaders & Scenes', false],
        ['Android 120 Hz',    'Kotlin · Zero-GC Pools', false],
      ],
      inSockets: [
        { y: 115, c: t.accent, primary: true },
        { y: 151, c: silverSocket, primary: false },
        { y: 187, c: silverSocket, primary: false },
      ],
      outSockets: [
        { y: 115, c: t.accent, primary: true },
        { y: 151, c: silverSocket, primary: false },
        { y: 187, c: silverSocket, primary: false },
      ],
    },
    {
      x: 826,
      code: 'NODE 03',
      title: 'FULL-STACK SYSTEMS',
      cap: steelCap,
      accentCode: false,
      rows: [
        ['TypeScript & React', 'Vite · Tailwind · Motion', true],
        ['Node.js & Express',  'REST · Socket.IO · Zod',   false],
        ['Java & Python',      'OOP Systems & Algos',      false],
        ['MongoDB & Prisma',   'SQL · JWT Auth Flows',     false],
      ],
      inSockets: [
        { y: 115, c: t.accent, primary: true },
        { y: 151, c: silverSocket, primary: false },
        { y: 187, c: silverSocket, primary: false },
      ],
      outSockets: [],
    },
  ];

  // 6 Graceful S-Curve Cubic Bezier Noodles (374->432 and 768->826)
  // Primary molten tungsten signal path + sleek monochrome titanium secondary paths
  const noodles = [
    { id: 'np1', d: 'M 374 115 C 403 115, 403 151, 432 151', grad: 'noodle-hot-1',  orb: t.accent,        primary: true,  dur: '2.4s', begin: '0s' },
    { id: 'np2', d: 'M 374 151 C 403 151, 403 115, 432 115', grad: 'noodle-mono-1', orb: t.specular,      primary: false, dur: '2.8s', begin: '0.8s' },
    { id: 'np3', d: 'M 374 187 C 395 177, 411 197, 432 187', grad: 'noodle-mono-1', orb: t.inkSecondary,  primary: false, dur: '2.5s', begin: '1.3s' },
    { id: 'np4', d: 'M 768 115 C 797 115, 797 151, 826 151', grad: 'noodle-hot-2',  orb: t.accent,        primary: true,  dur: '2.4s', begin: '0.5s' },
    { id: 'np5', d: 'M 768 151 C 797 151, 797 115, 826 115', grad: 'noodle-mono-2', orb: t.specular,      primary: false, dur: '2.8s', begin: '1.4s' },
    { id: 'np6', d: 'M 768 187 C 789 177, 805 197, 826 187', grad: 'noodle-mono-2', orb: t.inkSecondary,  primary: false, dur: '2.5s', begin: '0.2s' },
  ];

  const defsPaths = noodles.map((n) => `<path id="${n.id}" d="${n.d}"/>`).join('\n    ');
  const noodlesVisual = noodles.map((n) => `
    <path d="${n.d}" fill="none" stroke="url(#${n.grad})" stroke-width="${n.primary ? '4.8' : '3.6'}" stroke-opacity="${n.primary ? (t.isDark ? '0.20' : '0.14') : '0.10'}" stroke-linecap="round"/>
    <path d="${n.d}" fill="none" stroke="url(#${n.grad})" stroke-width="${n.primary ? '2.1' : '1.5'}" stroke-linecap="round"/>
    <path d="${n.d}" fill="none" stroke="${n.primary ? '#FFFFFF' : t.specular}" stroke-width="0.9" stroke-opacity="${n.primary ? (t.isDark ? '0.45' : '0.65') : '0.28'}" stroke-dasharray="3 9" class="noodle-flow"/>`).join('');

  const orbsXml = noodles.map((n) => `
    <g>
      <circle r="${n.primary ? '4.8' : '3.6'}" fill="${n.orb}" fill-opacity="0.34">
        <animateMotion dur="${n.dur}" begin="${n.begin}" repeatCount="indefinite"><mpath href="#${n.id}"/></animateMotion>
      </circle>
      <circle r="${n.primary ? '2.3' : '1.7'}" fill="${n.primary ? t.accent : t.specular}">
        <animateMotion dur="${n.dur}" begin="${n.begin}" repeatCount="indefinite"><mpath href="#${n.id}"/></animateMotion>
      </circle>
    </g>`).join('');

  const nodesXml = nodes.map((nd, idx) => {
    const w = 336;
    const rowsHtml = nd.rows.map(([left, right, isPrimaryRow], rIdx) => {
      const ry = 100 + rIdx * 36;
      const pipCol = isPrimaryRow ? t.accent : t.inkMuted;
      return `
      <rect x="${nd.x + 14}" y="${ry}" width="308" height="30" rx="5" fill="${t.subRow}" stroke="${t.divider}" stroke-width="1"/>
      <rect x="${nd.x + 25}" y="${ry + 13}" width="4" height="4" rx="1" fill="${pipCol}"/>
      <text x="${nd.x + 36}" y="${ry + 18.8}" fill="${t.inkPrimary}" font-size="11" font-weight="700" font-family="${FONT_SANS}">${escXml(left)}</text>
      <text x="${nd.x + 312}" y="${ry + 18.8}" text-anchor="end" fill="${t.isDark ? '#8E96A4' : '#4B5563'}" font-size="9.6" font-weight="600" font-family="${FONT_MONO}">${escXml(right)}</text>`;
    }).join('');

    const renderSocket = (sx, sy, col, primary, delay) => `
      <circle cx="${sx}" cy="${sy}" r="${primary ? '8' : '6.8'}" fill="${col}" fill-opacity="${primary ? '0.22' : '0.14'}" class="sock-pulse" style="animation-delay:${delay}"/>
      <circle cx="${sx}" cy="${sy}" r="4.6" fill="${col}" stroke="${t.surface}" stroke-width="2"/>`;

    const socketsHtml = [
      ...nd.inSockets.map((s, si) => renderSocket(nd.x, s.y, s.c, s.primary, `${(idx * 0.4 + si * 0.3).toFixed(2)}s`)),
      ...nd.outSockets.map((s, si) => renderSocket(nd.x + w, s.y, s.c, s.primary, `${(idx * 0.4 + si * 0.3 + 0.2).toFixed(2)}s`)),
    ].join('');

    return `
    <g>
      <rect x="${nd.x}" y="56" width="${w}" height="198" rx="10" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
      <!-- Sleek Authentic Dark-Studio Blender Node Header -->
      <path d="M ${nd.x + 0.5} 66 A 9.5 9.5 0 0 1 ${nd.x + 10} 56.5 L ${nd.x + w - 10} 56.5 A 9.5 9.5 0 0 1 ${nd.x + w - 0.5} 66 L ${nd.x + w - 0.5} 90 L ${nd.x + 0.5} 90 Z" fill="${t.nodeHeader}"/>
      <!-- Subtle 2px Top Accent Cap -->
      <rect x="${nd.x + 10}" y="56.5" width="${w - 20}" height="2" rx="1" fill="${nd.cap}"/>
      <line x1="${nd.x}" y1="90" x2="${nd.x + w}" y2="90" stroke="${t.border}" stroke-width="1"/>
      <text x="${nd.x + 14}" y="77" fill="${t.inkPrimary}" font-size="11.2" font-weight="800" letter-spacing="0.6" font-family="${FONT_MONO}">${escXml(nd.title)}</text>
      <text x="${nd.x + w - 14}" y="77" text-anchor="end" fill="${nd.accentCode ? t.accent : t.inkMuted}" font-size="9.2" font-weight="700" letter-spacing="1.0" font-family="${FONT_MONO}">${escXml(nd.code)}</text>
      ${rowsHtml}
      ${socketsHtml}
    </g>`;
  }).join('\n');

  const headerRight = `
    <circle cx="980" cy="20.5" r="4.5" fill="${t.accent}" fill-opacity="0.22" class="live-led"/>
    <circle cx="980" cy="20.5" r="2.4" fill="${t.accent}"/>
    <text x="1172" y="24" text-anchor="end" fill="${t.inkMuted}" font-size="10" font-weight="600" letter-spacing="1.2" font-family="${FONT_MONO}">BLENDER NODE GRAPH · LIVE</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 276" width="100%" role="img" aria-label="Studio Pipeline — Blender Shader-Node Graph">
  <defs>
    <clipPath id="pl-clip">
      <rect x="0.5" y="0.5" width="1199" height="275" rx="14"/>
    </clipPath>
    <pattern id="dot-matrix" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="1" fill="${t.dotMatrix}"/>
    </pattern>
    <linearGradient id="noodle-hot-1" gradientUnits="userSpaceOnUse" x1="374" y1="0" x2="432" y2="0">
      <stop offset="0%" stop-color="${t.accent}"/>
      <stop offset="100%" stop-color="${t.specular}"/>
    </linearGradient>
    <linearGradient id="noodle-mono-1" gradientUnits="userSpaceOnUse" x1="374" y1="0" x2="432" y2="0">
      <stop offset="0%" stop-color="${t.isDark ? '#8F98A8' : '#64748B'}"/>
      <stop offset="100%" stop-color="${t.isDark ? '#4B5563' : '#94A3B8'}"/>
    </linearGradient>
    <linearGradient id="noodle-hot-2" gradientUnits="userSpaceOnUse" x1="768" y1="0" x2="826" y2="0">
      <stop offset="0%" stop-color="${t.accent}"/>
      <stop offset="100%" stop-color="${t.specular}"/>
    </linearGradient>
    <linearGradient id="noodle-mono-2" gradientUnits="userSpaceOnUse" x1="768" y1="0" x2="826" y2="0">
      <stop offset="0%" stop-color="${t.isDark ? '#8F98A8' : '#64748B'}"/>
      <stop offset="100%" stop-color="${t.isDark ? '#4B5563' : '#94A3B8'}"/>
    </linearGradient>
    ${defsPaths}
  </defs>

  <style>
    @keyframes flowDash{from{stroke-dashoffset:0}to{stroke-dashoffset:-24}}
    @keyframes sockPulse{0%,100%{opacity:.22}50%{opacity:.72}}
    @keyframes liveLed{0%,100%{opacity:1}50%{opacity:.28}}
    .noodle-flow{animation:flowDash 2.0s linear infinite}
    .sock-pulse{animation:sockPulse 2.6s ease-in-out infinite}
    .live-led{animation:liveLed 2.2s ease-in-out infinite}
  </style>

  <g clip-path="url(#pl-clip)">
    <rect x="0" y="0" width="1200" height="276" fill="${t.bg}"/>
    <rect x="0" y="40" width="1200" height="236" fill="url(#dot-matrix)"/>

    <!-- Unified Top Studio Header Bar (40px) -->
    ${renderUnifiedHeader(t, '05', 'STUDIO PIPELINE', headerRight)}

    <!-- S-Curve Bezier Noodles -->
    ${noodlesVisual}

    <!-- Traveling Signal Orbs -->
    ${orbsXml}

    <!-- 3 Authentic Blender Studio Nodes -->
    ${nodesXml}

    ${renderCornerFiducials(1200, 276, t.fiducial, 10, 7)}
  </g>

  <rect x="0.5" y="0.5" width="1199" height="275" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

// ============================================================================
// 6. FOOTER SVG (1200 x 108) — ARCHITECTURAL COLOPHON & TOPOGRAPHIC WAVES
// ============================================================================

function buildHarmonicWavePath({ period, baseY, amp1, amp2, phase1, phase2, width = 1200, bottomY = 112 }) {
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
  const t = getTheme(mode);

  // Topographic contour wave lines strictly in y=[74..104] (>=19px beneath text at y=53)
  const w1 = buildHarmonicWavePath({ period: 600, baseY: 85, amp1: 5.2, amp2: 2.0, phase1: 0.25, phase2: 1.1 });
  const w2 = buildHarmonicWavePath({ period: 400, baseY: 91, amp1: 4.5, amp2: 1.7, phase1: 1.7,  phase2: 0.4 });
  const w3 = buildHarmonicWavePath({ period: 600, baseY: 96, amp1: 3.8, amp2: 1.4, phase1: 3.5,  phase2: 2.2 });

  const waveMono1 = t.isDark ? '#6B7280' : '#94A3B8';
  const waveMono2 = t.isDark ? '#3F4554' : '#B8C0CE';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 108" width="100%" role="img" aria-label="Crafted in 3D, Code and Motion — Jayanth Lanka">
  <defs>
    <clipPath id="ft-clip">
      <rect x="0.5" y="0.5" width="1199" height="107" rx="14"/>
    </clipPath>
    <linearGradient id="wf-tungsten" gradientUnits="userSpaceOnUse" x1="0" y1="76" x2="0" y2="108">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.isDark ? '0.11' : '0.08'}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="wf-mono" gradientUnits="userSpaceOnUse" x1="0" y1="82" x2="0" y2="108">
      <stop offset="0%" stop-color="${waveMono1}" stop-opacity="${t.isDark ? '0.09' : '0.07'}"/>
      <stop offset="100%" stop-color="${waveMono1}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <style>
    @keyframes slide600{from{transform:translateX(0)}to{transform:translateX(-600px)}}
    @keyframes slide400Rev{from{transform:translateX(-400px)}to{transform:translateX(0)}}
    .wave-1{animation:slide600 10.5s linear infinite}
    .wave-2{animation:slide400Rev 8.2s linear infinite}
    .wave-3{animation:slide600 14.5s linear infinite}
  </style>

  <g clip-path="url(#ft-clip)">
    <rect x="0" y="0" width="1200" height="108" fill="${t.bg}"/>

    <!-- Subtle Top Center Molten Tungsten Index Mark -->
    <rect x="568" y="0.5" width="64" height="2" rx="1" fill="${t.accent}"/>

    <!-- Animated Monochrome and Single-Tungsten Topographic Contour Waves (Strictly Below Copy) -->
    <g class="wave-3">
      <path d="${w3.strokePath}" fill="none" stroke="${waveMono2}" stroke-width="1" stroke-opacity="0.52"/>
    </g>
    <g class="wave-2">
      <path d="${w2.fillPath}" fill="url(#wf-mono)"/>
      <path d="${w2.strokePath}" fill="none" stroke="${waveMono1}" stroke-width="1.15" stroke-opacity="0.58"/>
    </g>
    <g class="wave-1">
      <path d="${w1.fillPath}" fill="url(#wf-tungsten)"/>
      <path d="${w1.strokePath}" fill="none" stroke="${t.accent}" stroke-width="1.4" stroke-opacity="${t.isDark ? '0.78' : '0.72'}"/>
    </g>

    <!-- Centered Architectural Colophon -->
    <text x="600" y="34" text-anchor="middle" fill="${t.inkPrimary}" font-size="12.5" font-weight="800" letter-spacing="2.6" font-family="${FONT_SANS}">CRAFTED IN 3D, CODE &amp; MOTION</text>
    <text x="600" y="53" text-anchor="middle" fill="${t.inkMuted}" font-size="10" font-weight="600" letter-spacing="1.25" font-family="${FONT_MONO}">JAYANTH LANKA <tspan fill="${t.accent}">·</tspan> OPEN FOR 3D, GAME DEV &amp; FULL-STACK ROLES</text>

    ${renderCornerFiducials(1200, 108, t.fiducial, 10, 7)}
  </g>

  <rect x="0.5" y="0.5" width="1199" height="107" rx="14" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

// ============================================================================
// STRICT AUTOMATED XML WELL-FORMEDNESS, ANTI-SLOP & SECURITY VALIDATOR
// ============================================================================

function validateSvgXml(filename, content) {
  const errors = [];

  if (/<script\b/i.test(content)) errors.push('Contains forbidden <script> tag');
  if (/<foreignObject\b/i.test(content)) errors.push('Contains forbidden <foreignObject> tag');
  if (/https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(content)) {
    errors.push('Contains external http(s) URL');
  }
  if (/@import\b/i.test(content)) errors.push('Contains forbidden CSS @import');

  // Strict zero-emoji guard (Extended Pictographics)
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(content)) {
    errors.push('Contains forbidden emoji character');
  }

  // Strict gradientUnits="objectBoundingBox" guard (all gradients must use userSpaceOnUse)
  if (/gradientUnits="objectBoundingBox"/i.test(content)) {
    errors.push('Contains forbidden objectBoundingBox gradient');
  }
  const gradTags = content.match(/<(?:linear|radial)Gradient\b[^>]*>/g) || [];
  for (const g of gradTags) {
    if (!/gradientUnits="userSpaceOnUse"/.test(g)) {
      errors.push(`Gradient missing gradientUnits="userSpaceOnUse": ${g}`);
    }
  }

  // Unescaped ampersands
  const badAmp = content.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
  if (badAmp) errors.push(`Found ${badAmp.length} unescaped '&' character(s)`);

  // NaN / undefined / Infinity guard
  if (/\b(?:NaN|undefined|Infinity)\b/.test(content)) {
    errors.push('Found NaN, undefined, or Infinity in SVG output');
  }

  // Tag stack balance checker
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

  if (!content.trim().startsWith('<svg ') || !content.trim().endsWith('</svg>')) {
    errors.push('Root element must be <svg>...</svg>');
  }

  if (errors.length > 0) {
    throw new Error(`XML validation FAILED for ${filename}:\n  - ${errors.join('\n  - ')}`);
  }
}

// ============================================================================
// MAIN GENERATOR (26 STATIC SVGS)
// ============================================================================

function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const outputs = [];

  for (const mode of ['dark', 'light']) {
    const hero = generateHeroSvg(mode);
    outputs.push({
      file: `hero-${mode}.svg`,
      content: hero.svg,
      note: `1200x400, ${hero.meta.frames} frames, ~${hero.meta.avgPolysPerFrame} polys/frame`,
    });

    outputs.push({
      file: `ironflight-${mode}.svg`,
      content: generateIronFlightSvg(mode),
      note: '1200x304 flagship engine + radar HUD',
    });

    for (const proj of BENTO_PROJECTS) {
      outputs.push({
        file: `card-${proj.key}-${mode}.svg`,
        content: generateBentoCardSvg(proj, mode),
        note: `590x216 bento card ${proj.num}`,
      });
    }

    outputs.push({
      file: `pipeline-${mode}.svg`,
      content: generatePipelineSvg(mode),
      note: '1200x276 Blender shader-node graph',
    });

    outputs.push({
      file: `footer-${mode}.svg`,
      content: generateFooterSvg(mode),
      note: '1200x108 colophon & contour waves',
    });

    for (const pill of STUDIO_KEYCAPS) {
      outputs.push({
        file: `pill-${pill.key}-${mode}.svg`,
        content: generateKeycapSvg(pill, mode),
        note: '156x42 titanium studio keycap',
      });
    }
  }

  console.log(`\nGenerating ${outputs.length} Obsidian & Molten Tungsten static SVGs into ${ASSETS_DIR}...\n`);
  for (const item of outputs) {
    validateSvgXml(item.file, item.content);
    const outPath = path.join(ASSETS_DIR, item.file);
    fs.writeFileSync(outPath, item.content, 'utf8');
    const bytes = Buffer.byteLength(item.content, 'utf8');
    const kb = (bytes / 1024).toFixed(1).padStart(6, ' ');
    console.log(`  [XML OK] ${item.file.padEnd(32, ' ')} ${kb} KB  (${item.note})`);

    if (item.file.startsWith('hero-') && bytes > 235520) {
      throw new Error(`${item.file} exceeded 230 KB studio budget (${bytes} bytes)`);
    }
  }

  console.log(`\nAll ${outputs.length} static SVGs generated and strictly XML-validated!\n`);
}

main();
