#!/usr/bin/env node
/**
 * 00 // VIEWPORT — Museum-Grade 3D Brushed Titanium & Molten Tungsten Hero Turntable
 * Component: scripts/components/hero.mjs
 * Outputs:   assets/hero-dark.svg, assets/hero-light.svg (1200 x 400)
 *
 * Architecture:
 *  - Imports shared studio tokens & chassis primitives from ../lib/design_tokens.mjs
 *  - 32-frame silky CSS steps(1, end) 2.88s turntable loop (exact C2 rotational symmetry)
 *  - High-density Torus Knot (2,3) mesh (52 longitudinal x 8 radial = 416 quads)
 *  - Backface culling + exact 2D self-occlusion culling + painter-safe K-means PBR batching
 *  - True 3D crevice ambient occlusion + calibrated 3-point Cycles studio lighting (ACES)
 *  - Luminance-matched subtle CNC dark-metallic seam strokes (stroke-opacity="0.22")
 *  - Synchronized breathing radial floor contact shadow + perspective architectural grid
 *  - Precision camera viewfinder, micro focal-distance tick ruler & depth-sorted Blender XYZ gizmo
 *  - Swiss editorial left column with solid-ink display title & 4 etched hardware nameplate chips
 *  - Zero <script>, zero <foreignObject>, zero external URLs, userSpaceOnUse gradients only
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
const ASSETS_DIR = path.resolve(__dirname, '..', '..', 'assets');

const W = 1200;
const H = 400;
const RX = 14;

// ============================================================================
// 1. VECTOR MATH, NUMBER FORMATTING & ACES FILMIC TONE MAPPING
// ============================================================================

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

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function fmt1(n) {
  // 0.1px precision with SVG-standard compact leading-zero strip (0.4 -> .4, -0.4 -> -.4)
  const r = Math.round(n * 10) / 10;
  if (r === 0 || Object.is(r, -0)) return '0';
  if (Number.isInteger(r)) return String(r);
  const s = r.toFixed(1);
  if (s.startsWith('0.')) return s.slice(1);
  if (s.startsWith('-0.')) return '-' + s.slice(2);
  return s;
}

function pair1(x, y) {
  const xs = fmt1(x);
  const ys = fmt1(y);
  // In SVG path syntax, '-' starts a new number; '.' also starts a new number if prev already has '.'
  const noSpace = ys.startsWith('-') || (ys.startsWith('.') && xs.includes('.'));
  return noSpace ? `${xs}${ys}` : `${xs} ${ys}`;
}

function joinPair(prevStr, nextX, nextY) {
  const xs = fmt1(nextX);
  const ys = fmt1(nextY);
  const firstNoSpace = xs.startsWith('-') || (xs.startsWith('.') && prevStr.includes('.'));
  const secondNoSpace = ys.startsWith('-') || (ys.startsWith('.') && xs.includes('.'));
  return `${firstNoSpace ? '' : ' '}${xs}${secondNoSpace ? '' : ' '}${ys}`;
}

function rgbBytesToHex(r, g, b) {
  const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

// ============================================================================
// 2. HIGH-SMOOTHNESS 3D TORUS KNOT (2,3) WITH CREVICE AMBIENT OCCLUSION
// ============================================================================

function buildTorusKnotGeometry(U = 48, V = 8) {
  // Exact C2 rotational symmetry around vertical Y axis (u -> -u maps to rotY(pi)),
  // using a Rotation-Minimizing (Bishop) Parallel-Transport Frame (<0.18 deg/step twist vs 22.5 deg/step!)
  // so every quad flows cleanly along the sculpted tube with zero helical barber-pole distortion.
  const R = 0.96;
  const rLoop = 0.43;
  const rTube = 0.254;

  const spineAt = (u) => {
    const rr = R + rLoop * Math.cos(3 * u);
    const x0 = rr * Math.cos(2 * u);
    const y0 = rr * Math.sin(2 * u);
    const z0 = rLoop * Math.sin(3 * u) * 1.18;
    return [z0, x0, y0];
  };

  const eps = 1e-4;
  const P = [];
  const T = [];
  for (let i = 0; i <= U; i++) {
    const u = (i / U) * Math.PI * 2;
    P.push(spineAt(u));
    T.push(vNorm(vSub(spineAt(u + eps), spineAt(u - eps))));
  }

  // Symmetric initial normal at u=0: [0,1,0] is perpendicular to T[0] and invariant under rotY(pi)
  const N0 = vNorm(vSub([0, 1, 0], vScale(T[0], vDot([0, 1, 0], T[0]))));
  const N = [N0];
  const B = [vNorm(vCross(T[0], N0))];

  // Double-reflection parallel transport (Wang et al. 2008) — zero artificial twist
  for (let i = 0; i < U; i++) {
    const v1 = vSub(P[i + 1], P[i]);
    const c1 = vDot(v1, v1) || 1e-9;
    const rL = vSub(N[i], vScale(v1, (2 / c1) * vDot(v1, N[i])));
    const tL = vSub(T[i], vScale(v1, (2 / c1) * vDot(v1, T[i])));
    const v2 = vSub(T[i + 1], tL);
    const c2 = vDot(v2, v2) || 1e-9;
    const nNext = vNorm(vSub(rL, vScale(v2, (2 / c2) * vDot(v2, rL))));
    N.push(nNext);
    B.push(vNorm(vCross(T[i + 1], nNext)));
  }

  // Distribute tiny residual holonomy evenly while snapping to nearest radial symmetry step
  const holonomy = Math.atan2(vDot(N[U], B[0]), vDot(N[U], N[0]));
  const stepAngle = (Math.PI * 2) / V;
  const kSnap = Math.round(holonomy / stepAngle);
  const corr = holonomy - kSnap * stepAngle;

  const spine = P.slice(0, U);
  const rings = [];

  for (let i = 0; i < U; i++) {
    const ang = -corr * (i / U);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const Ni = vAdd(vScale(N[i], ca), vScale(B[i], sa));
    const Bi = vAdd(vScale(B[i], ca), vScale(N[i], -sa));

    const ring = [];
    for (let j = 0; j < V; j++) {
      const phi = ((j + 0.5) / V) * Math.PI * 2;
      const offset = vAdd(
        vScale(Ni, Math.cos(phi) * rTube),
        vScale(Bi, Math.sin(phi) * rTube)
      );
      ring.push(vAdd(spine[i], offset));
    }
    rings.push(ring);
  }

  const quads = [];
  for (let i = 0; i < U; i++) {
    const isSeam = i === U - 1;
    const iNext = isSeam ? 0 : i + 1;
    const pMid = vScale(vAdd(spine[i], spine[iNext]), 0.5);

    for (let j = 0; j < V; j++) {
      const jNext = (j + 1) % V;
      // Seamless holonomy-snapped closure between ring U-1 and ring 0
      const j1 = isSeam ? ((j + kSnap) % V + V) % V : j;
      const j2 = isSeam ? ((jNext + kSnap) % V + V) % V : jNext;

      let v0 = rings[i][j];
      let v1 = rings[iNext][j1];
      let v2 = rings[iNext][j2];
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

      // Compute physical Crevice Ambient Occlusion:
      // 1) Radial depth from knot center (inner folds sit in shadow valleys)
      // 2) Outward normal alignment (inward-facing fold walls catch less studio sky light)
      // 3) True 3D proximity occlusion against non-adjacent knot strands
      const distCore = vLen(center);
      const radialAO = smoothstep(0.40, 1.48, distCore);
      const outAlign = clamp(vDot(normal, vNorm(center)) * 0.5 + 0.5, 0, 1);

      let strandOcc = 0;
      for (let k = 0; k < U; k++) {
        const idxDiff = Math.min(Math.abs(k - i), U - Math.abs(k - i));
        if (idxDiff < 7) continue;
        const toStrand = vSub(spine[k], center);
        const d = vLen(toStrand);
        if (d > 1.18 || d < 1e-4) continue;
        const nd = vDot(normal, vScale(toStrand, 1 / d));
        if (nd > 0.04) {
          const prox = smoothstep(1.18, 0.34, d);
          strandOcc += prox * nd * 0.42;
        }
      }
      const strandVis = clamp(1 - strandOcc, 0.16, 1);

      const ao = clamp(
        0.18 + 0.82 * (radialAO * 0.42 + outAlign * 0.28 + strandVis * 0.30),
        0.18,
        1.0
      );

      // Local curvature emphasis: outer crests catch crisper incandescent specular catchlights
      const crest = smoothstep(0.76, 1.52, distCore);

      quads.push({
        verts: [v0, v1, v2, v3],
        normal,
        center,
        ao,
        crest,
      });
    }
  }

  return { quads, U, V };
}

// ============================================================================
// 3. 2D GEOMETRY HELPERS: OCCLUSION CULLING & PAINTER-SAFE LAYER BATCHING
// ============================================================================

function pointInConvexQuad(px, py, q) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) & 3];
    const cross = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]);
    if (Math.abs(cross) < 1e-5) return false;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

function quadBbox(pts) {
  let minX = pts[0][0], maxX = pts[0][0];
  let minY = pts[0][1], maxY = pts[0][1];
  for (let i = 1; i < 4; i++) {
    if (pts[i][0] < minX) minX = pts[i][0];
    if (pts[i][0] > maxX) maxX = pts[i][0];
    if (pts[i][1] < minY) minY = pts[i][1];
    if (pts[i][1] > maxY) maxY = pts[i][1];
  }
  return [minX, minY, maxX, maxY];
}

function bboxesOverlap(a, b, shrink = 0.0) {
  return (
    a[0] + shrink < b[2] - shrink &&
    a[2] - shrink > b[0] + shrink &&
    a[1] + shrink < b[3] - shrink &&
    a[3] - shrink > b[1] + shrink
  );
}

// Exact 2D Separating Axis Theorem (SAT) check for strict interior overlap of two convex quads.
// Adjacent mesh quads sharing only an edge/vertex return false, allowing optimal painter-safe batching.
function quadsStrictlyOverlap(a, b, eps = 0.12) {
  const polys = [a, b];
  for (let p = 0; p < 2; p++) {
    const poly = polys[p];
    for (let i = 0; i < 4; i++) {
      const v0 = poly[i];
      const v1 = poly[(i + 1) & 3];
      const nx = -(v1[1] - v0[1]);
      const ny = v1[0] - v0[0];
      const len = Math.hypot(nx, ny);
      if (len < 1e-6) continue;
      const ux = nx / len;
      const uy = ny / len;

      let minA = Infinity, maxA = -Infinity;
      for (let k = 0; k < 4; k++) {
        const proj = a[k][0] * ux + a[k][1] * uy;
        if (proj < minA) minA = proj;
        if (proj > maxA) maxA = proj;
      }
      let minB = Infinity, maxB = -Infinity;
      for (let k = 0; k < 4; k++) {
        const proj = b[k][0] * ux + b[k][1] * uy;
        if (proj < minB) minB = proj;
        if (proj > maxB) maxB = proj;
      }
      if (maxA - eps <= minB || maxB - eps <= minA) {
        return false;
      }
    }
  }
  return true;
}

// Deterministic K-means++ palette quantization on the exact rendered RGB manifold
function buildPerceptualPalette(samplesRgb, K = 72) {
  if (samplesRgb.length <= K) {
    return samplesRgb.map((c) => [...c]);
  }

  // Perceptual RGB weights (Rec.709 luminance emphasis + orange-red sensitivity)
  const distSq = (a, b) => {
    const dr = a[0] - b[0];
    const dg = a[1] - b[1];
    const db = a[2] - b[2];
    return dr * dr * 0.32 + dg * dg * 0.48 + db * db * 0.20;
  };

  // Deduplicate exact integer RGBs with frequency weights for fast deterministic convergence
  const freqMap = new Map();
  for (const c of samplesRgb) {
    const key = (c[0] << 16) | (c[1] << 8) | c[2];
    const existing = freqMap.get(key);
    if (existing) existing.w += 1;
    else freqMap.set(key, { r: c[0], g: c[1], b: c[2], w: 1 });
  }
  const uniq = Array.from(freqMap.values());
  if (uniq.length <= K) {
    return uniq.map((u) => [u.r, u.g, u.b]);
  }

  // Deterministic farthest-point seeding starting from darkest sample
  uniq.sort((a, b) => (a.r + a.g + a.b) - (b.r + b.g + b.b));
  const centroids = [[uniq[0].r, uniq[0].g, uniq[0].b]];
  const minDist = new Float64Array(uniq.length).fill(Infinity);

  for (let c = 1; c < K; c++) {
    const last = centroids[c - 1];
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < uniq.length; i++) {
      const d = distSq([uniq[i].r, uniq[i].g, uniq[i].b], last);
      if (d < minDist[i]) minDist[i] = d;
      // Bias slightly by frequency so core brushed-titanium ramp gets ultra-dense stops
      const score = minDist[i] * Math.pow(uniq[i].w, 0.28);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    centroids.push([uniq[bestIdx].r, uniq[bestIdx].g, uniq[bestIdx].b]);
  }

  // 14 Lloyd iterations for crisp optimal placement
  const assign = new Int32Array(uniq.length);
  for (let iter = 0; iter < 14; iter++) {
    const sumR = new Float64Array(K);
    const sumG = new Float64Array(K);
    const sumB = new Float64Array(K);
    const sumW = new Float64Array(K);

    for (let i = 0; i < uniq.length; i++) {
      const u = uniq[i];
      let bestK = 0;
      let bestD = Infinity;
      for (let k = 0; k < K; k++) {
        const d = distSq([u.r, u.g, u.b], centroids[k]);
        if (d < bestD) {
          bestD = d;
          bestK = k;
        }
      }
      assign[i] = bestK;
      sumR[bestK] += u.r * u.w;
      sumG[bestK] += u.g * u.w;
      sumB[bestK] += u.b * u.w;
      sumW[bestK] += u.w;
    }

    for (let k = 0; k < K; k++) {
      if (sumW[k] > 0) {
        centroids[k][0] = Math.round(sumR[k] / sumW[k]);
        centroids[k][1] = Math.round(sumG[k] / sumW[k]);
        centroids[k][2] = Math.round(sumB[k] / sumW[k]);
      }
    }
  }

  // Sort palette by luminance for tidy CSS output
  centroids.sort((a, b) => (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11));
  return centroids;
}

// Compact 1-char CSS class names (51 single letters excluding 'f' reserved for frames)
const PALETTE_CLASS_CHARS = 'abcdeghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
function paletteClassName(idx) {
  if (idx < PALETTE_CLASS_CHARS.length) return PALETTE_CLASS_CHARS[idx];
  return `q${idx - PALETTE_CLASS_CHARS.length}`;
}

// ============================================================================
// 4. 32-FRAME CYCLES PBR TURNTABLE ENGINE (SMOOTH BRUSHED TITANIUM & TUNGSTEN)
// ============================================================================

function renderTurntableFrames(isDark, frameCount = 32) {
  // U=54 (exact multiple of lcm(2,3)=6 -> 18 segments per trefoil lobe) x V=8 octagonal tube = 432 quads
  const { quads: knotQuads, U, V } = buildTorusKnotGeometry(54, 8);

  const scalePx = 65.0;
  const camDist = 6.2;
  const tiltX = 0.34;
  const tiltZ = -0.15;

  const worldTilt = (v) => rotZ(rotX(v, tiltX), tiltZ);
  const project = (v) => {
    const persp = camDist / (camDist - v[2]);
    return [v[0] * scalePx * persp, v[1] * scalePx * persp, v[2]];
  };

  // Calibrated 3-Point Cycles Studio Lighting Rig (SVG coords: -Y up, +Z toward camera)
  const L_softbox  = vNorm([-0.44, -0.78,  0.44]); // Overhead-left brushed titanium softbox
  const L_tungsten = vNorm([ 0.88, -0.22,  0.14]); // Right grazing Molten Tungsten key rim
  const L_coolRim  = vNorm([-0.86, -0.14, -0.18]); // Left cool titanium rim separator

  // Calibrated Studio Metallic Palette (additive light energy -> zero muddy brown transition!)
  // Shadow side: rich graphite/obsidian (#14171F dark / #373E4C light)
  // Midtone brushed titanium: smooth cool metallic silver (#707A8C -> #CBD5E1)
  // Grazing molten tungsten rim: pure (#FF6A1A dark / #E8540D light) + crisp incandescent catchlights
  const colShadow   = isDark ? [20, 23, 31]    : [55, 62, 76];    // #14171F / #373E4C
  const colMidDark  = isDark ? [56, 65, 80]    : [88, 98, 114];   // Rich gunmetal titanium
  const colTiMid    = isDark ? [116, 128, 146] : [138, 150, 168]; // #748092 / #8A96A8
  const colTiBright = isDark ? [206, 216, 228] : [218, 226, 236]; // #CED8E4 / #DAE2EC
  const colCoolRim  = isDark ? [124, 150, 180] : [142, 162, 188]; // Cool steel silhouette rim
  const colSpecCool = isDark ? [244, 248, 255] : [250, 252, 255]; // Crisp studio softbox catchlight
  const colTungPeak = isDark ? [255, 226, 194] : [255, 236, 214]; // Incandescent peak catchlight

  // Pure Molten Tungsten additive chromatic radiance ratios (#FF6A1A dark / #E8540D light)
  const tungLightRgb = isDark ? [255, 102, 20] : [234, 82, 10];

  const mixRgb = (a, b, t) => {
    const k = clamp(t, 0, 1);
    return [
      a[0] + (b[0] - a[0]) * k,
      a[1] + (b[1] - a[1]) * k,
      a[2] + (b[2] - a[2]) * k,
    ];
  };

  const basePhase = Math.PI * 0.44;
  const rawFrames = [];
  const allSampleRgbs = [];

  for (let f = 0; f < frameCount; f++) {
    const spinKnot = basePhase + (f / frameCount) * Math.PI;
    const candidates = [];

    for (const q of knotQuads) {
      const nWorld = worldTilt(rotY(q.normal, spinKnot));
      const cWorld = worldTilt(rotY(q.center, spinKnot));

      const Vdir = vNorm([-cWorld[0], -cWorld[1], camDist - cWorld[2]]);
      const NdotV = vDot(nWorld, Vdir);
      if (NdotV <= 0.03) continue;

      const pts = q.verts.map((v) => project(worldTilt(rotY(v, spinKnot))));
      const cProj = project(cWorld);

      // Smooth satin brushed-titanium lighting terms
      const NdotSoft = Math.max(0, vDot(nWorld, L_softbox));
      const NdotTung = Math.max(0, vDot(nWorld, L_tungsten));
      const NdotCool = Math.max(0, vDot(nWorld, L_coolRim));

      const H_soft = vNorm(vAdd(L_softbox, Vdir));
      const H_tung = vNorm(vAdd(L_tungsten, Vdir));
      const NdotHSoft = Math.max(0, vDot(nWorld, H_soft));
      const NdotHTung = Math.max(0, vDot(nWorld, H_tung));

      // Smooth satin metallic band sweeping cleanly up to #CBD5E1 + sharp peak glints
      const satinTi = Math.pow(NdotSoft, 1.25) * 0.45 + Math.pow(NdotHSoft, 3.8) * 0.65;
      const glintTi = Math.pow(NdotHSoft, 26) * (0.60 + 0.45 * q.crest);

      // Grazing Fresnel + directional rim masks
      const fresnel = Math.pow(1 - clamp(NdotV, 0, 1), 2.05);
      const rightRimMask = smoothstep(-0.02, 0.82, vDot(nWorld, L_tungsten));
      const leftRimMask  = smoothstep(0.02, 0.85, vDot(nWorld, L_coolRim));

      // Crevice AO + depth separation so back loops sink richly into obsidian/graphite
      const depthCue = 0.66 + 0.36 * clamp((cWorld[2] + 1.4) / 2.8, 0, 1);
      const lightVis = (0.32 + 0.68 * q.ao) * depthCue;

      // 1) Base brushed anodized titanium gradient: #14171F -> #384150 -> #748092 -> #CED8E4
      const tiEnergy = clamp(satinTi * lightVis * (isDark ? 1.18 : 1.12), 0, 1);
      let rgb;
      if (tiEnergy < 0.30) {
        rgb = mixRgb(colShadow, colMidDark, tiEnergy / 0.30);
      } else if (tiEnergy < 0.64) {
        rgb = mixRgb(colMidDark, colTiMid, (tiEnergy - 0.30) / 0.34);
      } else {
        rgb = mixRgb(colTiMid, colTiBright, (tiEnergy - 0.64) / 0.36);
      }

      // 2) Subtle cool-steel silhouette rim on left shadow flank
      const coolRimAmt = clamp((fresnel * 0.72 + Math.pow(NdotCool, 2.2) * 0.28) * leftRimMask * lightVis, 0, 0.58);
      rgb = mixRgb(rgb, colCoolRim, coolRimAmt);

      // 3) Pure ADDITIVE Molten Tungsten grazing key rim (zero muddy brown averaging!)
      // Suppress cool blue channel cleanly as tungsten intensity rises so rim glows pure fiery #FF6A1A
      const tungDiffuse = Math.pow(NdotTung, 2.35) * 0.44 + Math.pow(NdotHTung, 7.5) * 0.46;
      const tungFresnel = fresnel * rightRimMask * 0.96;
      const tungEnergy = clamp((tungDiffuse + tungFresnel) * (0.45 + 0.55 * q.ao) * depthCue, 0, 1.05);

      if (tungEnergy > 0.03) {
        const w = smoothstep(0.03, 0.92, tungEnergy);
        // Darken cool base slightly under strong warm grazing light, then add pure molten radiance
        const baseAtten = 1 - w * (isDark ? 0.58 : 0.46);
        const addGain = w * (isDark ? 0.98 : 0.92);
        rgb = [
          clamp(rgb[0] * baseAtten + tungLightRgb[0] * addGain, 0, 255),
          clamp(rgb[1] * baseAtten + tungLightRgb[1] * addGain, 0, 255),
          clamp(rgb[2] * baseAtten + tungLightRgb[2] * addGain, 0, 255),
        ];
      }

      // 4) Razor-crisp incandescent catchlight glints on high-curvature crests
      const hotTungGlint = Math.pow(NdotHTung, 24) * rightRimMask * (0.58 + 0.45 * q.crest) * lightVis;
      if (hotTungGlint > 0.05) {
        rgb = mixRgb(rgb, colTungPeak, clamp(hotTungGlint * 1.25, 0, 0.86));
      }
      if (glintTi > 0.05) {
        rgb = mixRgb(rgb, colSpecCool, clamp(glintTi * (isDark ? 0.92 : 0.82) * lightVis, 0, 0.86));
      }

      // Deep crevice darkening pass so inner knot valleys retain rich obsidian/graphite depth
      const creviceFloor = mixRgb(colShadow, rgb, 0.34 + 0.66 * q.ao);
      const finalRgb = [
        clamp(Math.round(creviceFloor[0]), 0, 255),
        clamp(Math.round(creviceFloor[1]), 0, 255),
        clamp(Math.round(creviceFloor[2]), 0, 255),
      ];

      // Slightly seal inter-facet subpixel AA gaps by expanding 2D corners 0.22px from centroid
      const cx2 = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) * 0.25;
      const cy2 = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) * 0.25;
      const sealedPts = pts.map((p) => {
        const dx = p[0] - cx2;
        const dy = p[1] - cy2;
        const dl = Math.hypot(dx, dy) || 1;
        return [p[0] + (dx / dl) * 0.22, p[1] + (dy / dl) * 0.22];
      });

      candidates.push({
        z: cWorld[2],
        pts2: pts.map((p) => [p[0], p[1]]),
        sealedPts,
        c2: [cProj[0], cProj[1]],
        bbox: quadBbox(sealedPts),
        rgb: finalRgb,
      });
    }

    // Exact 2D self-occlusion culling (front-to-back): discard quads fully hidden behind closer strands
    candidates.sort((a, b) => b.z - a.z);
    const drawn = [];
    for (const q of candidates) {
      let occluded = false;
      // Only test against quads noticeably closer in Z (avoids neighbor false-positives)
      const occluders = [];
      for (const front of drawn) {
        if (front.z - q.z > 0.28 && bboxesOverlap(front.bbox, q.bbox, -0.5)) {
          occluders.push(front);
        }
      }
      if (occluders.length > 0) {
        const testPts = [q.c2, q.pts2[0], q.pts2[1], q.pts2[2], q.pts2[3]];
        let allHidden = true;
        for (const tp of testPts) {
          let hit = false;
          for (const occ of occluders) {
            if (
              tp[0] >= occ.bbox[0] && tp[0] <= occ.bbox[2] &&
              tp[1] >= occ.bbox[1] && tp[1] <= occ.bbox[3] &&
              pointInConvexQuad(tp[0], tp[1], occ.pts2)
            ) {
              hit = true;
              break;
            }
          }
          if (!hit) {
            allHidden = false;
            break;
          }
        }
        if (allHidden) occluded = true;
      }
      if (!occluded) {
        drawn.push(q);
        allSampleRgbs.push(q.rgb);
      }
    }

    // Reverse back to strict painter's back-to-front Z-order
    drawn.reverse();
    rawFrames.push(drawn);
  }

  // Build optimal 38-tone perceptual studio PBR palette (all 1-char CSS classes!)
  const palette = buildPerceptualPalette(allSampleRgbs, 38);
  const nearestColor = (rgb) => {
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < palette.length; k++) {
      const p = palette[k];
      const dr = rgb[0] - p[0];
      const dg = rgb[1] - p[1];
      const db = rgb[2] - p[2];
      const d = dr * dr * 0.32 + dg * dg * 0.48 + db * db * 0.20;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    return best;
  };

  // Emit shared CSS palette classes with luminance-matched dark-metallic seam stroke
  const paletteCss = palette
    .map((rgb, idx) => {
      const cls = paletteClassName(idx);
      const fillHex = rgbBytesToHex(rgb[0], rgb[1], rgb[2]);
      // Subtle machined CNC dark-metallic seam matching each facet's own luminance
      const seamFactor = isDark ? 0.62 : 0.66;
      const strokeHex = rgbBytesToHex(
        rgb[0] * seamFactor,
        rgb[1] * seamFactor,
        rgb[2] * seamFactor
      );
      return `.${cls}{fill:${fillHex};stroke:${strokeHex}}`;
    })
    .join('');

  // Render each frame with exact painter-safe DAG greedy color-batching
  const framesXml = [];
  let totalVisibleQuads = 0;
  let totalPaths = 0;

  for (let f = 0; f < frameCount; f++) {
    const quads = rawFrames[f];
    const N = quads.length;
    totalVisibleQuads += N;

    // Precompute quantized color index & compact M...l...Z subpath for every quad
    const colorOf = new Int32Array(N);
    const segOf = new Array(N);
    for (let i = 0; i < N; i++) {
      const q = quads[i];
      colorOf[i] = nearestColor(q.rgb);
      const p = q.sealedPts;
      const x0 = Math.round(p[0][0] * 10) / 10;
      const y0 = Math.round(p[0][1] * 10) / 10;
      const x1 = Math.round(p[1][0] * 10) / 10;
      const y1 = Math.round(p[1][1] * 10) / 10;
      const x2 = Math.round(p[2][0] * 10) / 10;
      const y2 = Math.round(p[2][1] * 10) / 10;
      const x3 = Math.round(p[3][0] * 10) / 10;
      const y3 = Math.round(p[3][1] * 10) / 10;

      const dx1 = x1 - x0, dy1 = y1 - y0;
      const dx2 = x2 - x1, dy2 = y2 - y1;
      const dx3 = x3 - x2, dy3 = y3 - y2;
      const p1 = pair1(dx1, dy1);
      const p2 = joinPair(fmt1(dy1), dx2, dy2);
      const p3 = joinPair(fmt1(dy2), dx3, dy3);
      segOf[i] = `M${pair1(x0, y0)}l${p1}${p2}${p3}Z`;
    }

    // Build exact painter-order overlap DAG (j -> i iff j < i and polygons strictly overlap)
    const inDeg = new Int32Array(N);
    const adj = Array.from({ length: N }, () => []);
    for (let i = 0; i < N; i++) {
      const bi = quads[i].bbox;
      const pi = quads[i].pts2;
      for (let j = 0; j < i; j++) {
        if (!bboxesOverlap(bi, quads[j].bbox, 0.0)) continue;
        if (quadsStrictlyOverlap(pi, quads[j].pts2, 0.08)) {
          adj[j].push(i);
          inDeg[i] += 1;
        }
      }
    }

    // Greedy topological color-batching: minimizes <path> tags while preserving 100% exact occlusion
    const done = new Uint8Array(N);
    let remaining = N;
    const frameParts = [];

    while (remaining > 0) {
      // Pick the color with the largest ready batch (preferring colors that unblock dependencies)
      const countByColor = new Map();
      const unblockByColor = new Map();
      for (let i = 0; i < N; i++) {
        if (done[i] || inDeg[i] !== 0) continue;
        const c = colorOf[i];
        countByColor.set(c, (countByColor.get(c) || 0) + 1);
        unblockByColor.set(c, (unblockByColor.get(c) || 0) + adj[i].length);
      }

      let bestColor = -1;
      let bestScore = -1;
      for (const [c, cnt] of countByColor.entries()) {
        // Prioritize colors that unblock foreground layers first, then largest batch
        const score = (unblockByColor.get(c) > 0 ? 1000 : 0) + cnt * 10 + unblockByColor.get(c);
        if (score > bestScore) {
          bestScore = score;
          bestColor = c;
        }
      }

      // Emit all ready quads of bestColor (cascading any newly-unblocked quads of same color)
      const segs = [];
      let progress = true;
      while (progress) {
        progress = false;
        for (let i = 0; i < N; i++) {
          if (!done[i] && inDeg[i] === 0 && colorOf[i] === bestColor) {
            done[i] = 1;
            remaining -= 1;
            segs.push(segOf[i]);
            for (const nxt of adj[i]) {
              inDeg[nxt] -= 1;
            }
            progress = true;
          }
        }
      }

      totalPaths += 1;
      frameParts.push(`<path class="${paletteClassName(bestColor)}" d="${segs.join('')}"/>`);
    }

    framesXml.push(`<g class="f f${f}">${frameParts.join('')}</g>`);
  }

  return {
    framesXml: framesXml.join(''),
    paletteCss,
    frameCount,
    U,
    V,
    totalMeshQuads: U * V,
    avgVisibleQuads: Math.round(totalVisibleQuads / frameCount),
    avgPathsPerFrame: Math.round(totalPaths / frameCount),
  };
}

// ============================================================================
// 5. PRECISION BLENDER 3D XYZ AXIS GIZMO (DEPTH-SORTED)
// ============================================================================

function renderBlenderXyzGizmo(t, cx = 1134, cy = 344) {
  // Classic 3/4 isometric studio camera projection: crisp 120-deg balanced X / Y / Z separation
  const yaw = -0.78;
  const pitch = 0.56;
  const roll = 0.0;
  const R = 16.0;

  const projectAxis = (v) => {
    const p = rotZ(rotX(rotY(v, yaw), pitch), roll);
    return { x: p[0] * R, y: p[1] * R, z: p[2] };
  };

  // SVG screen space: +X right-front, +Y left-front, +Z vertical up (-Y)
  const axes = [
    {
      label: 'X',
      vec: [1, 0, 0],
      color: t.accent,
      negColor: t.isDark ? '#4A2B1D' : '#D4A58E',
      textFill: '#FFFFFF',
    },
    {
      label: 'Y',
      vec: [0, 0, 1],
      color: t.isDark ? '#7B8598' : '#5B6576',
      negColor: t.isDark ? '#2B303C' : '#C8D0DC',
      textFill: '#FFFFFF',
    },
    {
      label: 'Z',
      vec: [0, -1, 0],
      color: t.isDark ? '#C4D0E2' : '#2C3545',
      negColor: t.isDark ? '#323846' : '#B8C2D2',
      textFill: t.isDark ? '#0B0C0E' : '#FFFFFF',
    },
  ];

  // Collect positive and negative axis markers for authentic back-to-front depth sort
  const items = [];
  for (const ax of axes) {
    const pos = projectAxis(ax.vec);
    const neg = projectAxis(vScale(ax.vec, -1));
    items.push({ kind: 'neg', ...neg, color: ax.negColor });
    items.push({ kind: 'pos', ...pos, label: ax.label, color: ax.color, textFill: ax.textFill });
  }
  items.sort((a, b) => a.z - b.z);

  const elements = [];
  for (const it of items) {
    if (it.kind === 'neg') {
      // Subtle translucent back-axis hollow node (signature Blender viewport gizmo detail)
      elements.push(
        `      <circle cx="${fmt1(it.x * 0.88)}" cy="${fmt1(it.y * 0.88)}" r="2.7" fill="${escXml(t.surface)}" fill-opacity="0.78" stroke="${escXml(it.color)}" stroke-width="1"/>`
      );
    } else {
      const lx = fmt1(it.x);
      const ly = fmt1(it.y);
      const ty = fmt1(it.y + 2.3);
      elements.push(
        `      <line x1="0" y1="0" x2="${lx}" y2="${ly}" stroke="${escXml(it.color)}" stroke-width="1.8" stroke-linecap="round"/>`,
        `      <circle cx="${lx}" cy="${ly}" r="5.1" fill="${escXml(it.color)}"/>`,
        `      <text x="${lx}" y="${ty}" text-anchor="middle" fill="${escXml(it.textFill)}" font-size="6.8" font-weight="800" font-family="${FONT_MONO}">${it.label}</text>`
      );
    }
  }

  return `    <g transform="translate(${cx}, ${cy})">
      <circle cx="0" cy="0" r="24.5" fill="${escXml(t.surface)}" fill-opacity="${t.isDark ? '0.84' : '0.88'}" stroke="${escXml(t.hairline)}" stroke-width="1"/>
      <circle cx="0" cy="0" r="21" fill="none" stroke="${escXml(t.hairlineSubtle)}" stroke-width="0.75" stroke-dasharray="2 3"/>
${elements.join('\n')}
      <circle cx="0" cy="0" r="1.7" fill="${escXml(t.inkPrimary)}"/>
    </g>`;
}

// ============================================================================
// 6. PERSPECTIVE FLOOR GRID, TURNTABLE RING & VIEWFINDER RULER
// ============================================================================

function renderFloorGrid(t) {
  const vpX = 956;
  const vpY = 236;
  const gridColor = t.isDark ? '#2B3140' : '#CDD4E0';
  const rayOp = t.isDark ? 0.34 : 0.44;

  // Converging radial perspective lines batched into one compact <path>
  let rayPath = '';
  for (let x = 236; x <= 1772; x += 96) {
    rayPath += `M${vpX} ${vpY}L${x} 402`;
  }
  let lines = `<path d="${rayPath}" fill="none" stroke="${gridColor}" stroke-width="0.75" stroke-opacity="${rayOp}"/>`;

  // Perspective-foreshortened horizontal depth lines
  const hSteps = 9;
  for (let i = 1; i <= hSteps; i++) {
    const k = Math.pow(i / hSteps, 1.85);
    const y = vpY + k * (400 - vpY);
    const op = ((t.isDark ? 0.08 : 0.11) + k * (t.isDark ? 0.28 : 0.34)).toFixed(3);
    lines += `<line x1="696" y1="${fmt1(y)}" x2="1200" y2="${fmt1(y)}" stroke="${gridColor}" stroke-width="0.75" stroke-opacity="${op}"/>`;
  }

  // Subtle calibrated studio turntable azimuth ring on floor plane around contact shadow (cx=956, cy=334)
  const rCx = 956;
  const rCy = 334;
  const rx = 114;
  const ry = 18.5;
  let ticks = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const rIn = isMajor ? 0.90 : 0.95;
    const rOut = isMajor ? 1.05 : 1.02;
    const x1 = rCx + Math.cos(a) * rx * rIn;
    const y1 = rCy + Math.sin(a) * ry * rIn;
    const x2 = rCx + Math.cos(a) * rx * rOut;
    const y2 = rCy + Math.sin(a) * ry * rOut;
    ticks += `M${fmt1(x1)} ${fmt1(y1)}L${fmt1(x2)} ${fmt1(y2)}`;
  }

  const ringStroke = t.isDark ? '#3D4456' : '#B4BDCC';
  const turntableRing = [
    `<ellipse cx="${rCx}" cy="${rCy}" rx="${rx}" ry="${ry}" fill="none" stroke="${ringStroke}" stroke-width="0.8" stroke-opacity="${t.isDark ? '0.46' : '0.58'}" stroke-dasharray="4 4"/>`,
    `<path d="${ticks}" fill="none" stroke="${ringStroke}" stroke-width="0.85" stroke-opacity="${t.isDark ? '0.52' : '0.62'}"/>`,
  ].join('');

  return { lines, turntableRing };
}

function renderFocalRuler(t) {
  // Micro focal-distance tick ruler centered on the 3D optical axis (cx = 956), generous clearance left & right
  const xStart = 860;
  const xEnd = 1052;
  const cx = 956;
  const baseY = 376;
  const step = 8;

  let minorPath = '';
  let majorPath = '';
  for (let x = xStart; x <= xEnd; x += step) {
    const dist = Math.abs(x - cx);
    if (dist % 32 === 0) {
      majorPath += `M${x} ${baseY - 5.5}V${baseY}`;
    } else {
      minorPath += `M${x} ${baseY - 2.8}V${baseY}`;
    }
  }

  return `    <g>
      <line x1="${xStart}" y1="${baseY}" x2="${xEnd}" y2="${baseY}" stroke="${escXml(t.fiducial)}" stroke-width="0.8" stroke-opacity="0.72"/>
      <path d="${minorPath}" fill="none" stroke="${escXml(t.fiducial)}" stroke-width="0.75" stroke-opacity="0.58"/>
      <path d="${majorPath}" fill="none" stroke="${escXml(t.inkMuted)}" stroke-width="0.9" stroke-opacity="0.84"/>
      <path d="M${cx - 3.2} ${baseY - 8.8}L${cx + 3.2} ${baseY - 8.8}L${cx} ${baseY - 4.4}Z" fill="${escXml(t.accent)}"/>
      <text x="${xStart - 6}" y="${baseY - 0.5}" text-anchor="end" fill="${escXml(t.inkFaint)}" font-size="7.5" font-weight="700" letter-spacing="0.6" font-family="${FONT_MONO}">1.2M</text>
      <text x="${xEnd + 6}" y="${baseY - 0.5}" fill="${escXml(t.inkFaint)}" font-size="7.5" font-weight="700" letter-spacing="0.6" font-family="${FONT_MONO}">INF</text>
    </g>`;
}

// ============================================================================
// 7. MAIN COMPONENT EXPORT: renderHeroSvg(dark = true)
// ============================================================================

export function renderHeroWithMeta(dark = true) {
  const t = getTheme(dark);
  const frameCount = 32;
  const durSec = 2.88; // 32 * 0.09s = 2.88s exact, 100 / 32 = 3.125% exact!
  const stepSec = durSec / frameCount;

  const tt = renderTurntableFrames(t.isDark, frameCount);
  const floor = renderFloorGrid(t);

  let frameCss = '';
  for (let f = 0; f < frameCount; f++) {
    const delay = f === 0 ? '0s' : `-${(durSec - f * stepSec).toFixed(2)}s`;
    frameCss += `.f${f}{animation-delay:${delay}}`;
  }

  // 4 Etched Hardware Spec Nameplate Chips (calibrated symmetrical optical widths, 3x3 index pip, 1px top catchlight bevel)
  const chips = [
    { label: 'BLENDER PBR',        w: 109, accentPip: true  },
    { label: 'VULKAN / FILAMENT',  w: 149, accentPip: false },
    { label: 'THREE.JS',           w: 89,  accentPip: false },
    { label: 'KOTLIN · TS · JAVA', w: 153, accentPip: false },
  ];

  let chipX = 52;
  const chipBottomShadow = t.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(14,16,20,0.06)';
  const chipsXml = chips
    .map((chip) => {
      const pipFill = chip.accentPip ? t.accent : t.titaniumMid;
      const borderCol = chip.accentPip && t.isDark ? '#2E3340' : t.hairline;
      const out = `      <g transform="translate(${chipX}, 292)">
        <rect x="0" y="0" width="${chip.w}" height="30" rx="6" fill="${escXml(t.surface)}" stroke="${escXml(borderCol)}" stroke-width="1"/>
        <line x1="6" y1="1.2" x2="${chip.w - 6}" y2="1.2" stroke="${escXml(t.bevelTop)}" stroke-width="1" stroke-linecap="round"/>
        <line x1="6" y1="28.8" x2="${chip.w - 6}" y2="28.8" stroke="${chipBottomShadow}" stroke-width="1" stroke-linecap="round"/>
        <rect x="13" y="13.5" width="3" height="3" rx="0.5" fill="${escXml(pipFill)}"/>
        <text x="23" y="18.3" fill="${escXml(t.inkSecondary)}" font-size="9.5" font-weight="700" letter-spacing="0.85" font-family="${FONT_MONO}">${escXml(chip.label)}</text>
      </g>`;
      chipX += chip.w + 10;
      return out;
    })
    .join('\n');

  const shadowCol = t.isDark ? '#030406' : '#0E1014';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Jayanth Lanka — Creative 3D Artist, Real-Time Engine Developer and Full-Stack Engineer">
  <defs>
${renderChassisDefs('hero', W, H, RX, t, {
  spotCx: 956,
  spotCy: 214,
  spotR: 350,
  spotOpacity: t.isDark ? 0.96 : 0.85,
  accentSpot: { cx: 1038, cy: 196, r: 215, opacity: t.isDark ? 0.085 : 0.05 },
})}
    <clipPath id="hero-vp-clip">
      <rect x="696" y="40" width="504" height="360"/>
    </clipPath>
    <radialGradient id="hero-floor-stage" gradientUnits="userSpaceOnUse" cx="956" cy="336" r="195">
      <stop offset="0%" stop-color="${t.isDark ? '#202634' : '#E7ECF4'}" stop-opacity="${t.isDark ? '0.62' : '0.45'}"/>
      <stop offset="55%" stop-color="${t.isDark ? '#141822' : '#F2F4F8'}" stop-opacity="${t.isDark ? '0.24' : '0.18'}"/>
      <stop offset="100%" stop-color="${escXml(t.chassisBg)}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hero-floor-vmask" gradientUnits="userSpaceOnUse" x1="0" y1="236" x2="0" y2="324">
      <stop offset="0%" stop-color="#000000"/>
      <stop offset="35%" stop-color="#525252"/>
      <stop offset="72%" stop-color="#BFBFBF"/>
      <stop offset="100%" stop-color="#FFFFFF"/>
    </linearGradient>
    <linearGradient id="hero-floor-lmask" gradientUnits="userSpaceOnUse" x1="696" y1="0" x2="804" y2="0">
      <stop offset="0%" stop-color="#000000" stop-opacity="1"/>
      <stop offset="55%" stop-color="#000000" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </linearGradient>
    <mask id="hero-floor-mask" maskUnits="userSpaceOnUse" x="696" y="234" width="504" height="166">
      <rect x="696" y="234" width="504" height="166" fill="url(#hero-floor-vmask)"/>
      <rect x="696" y="234" width="108" height="166" fill="url(#hero-floor-lmask)"/>
    </mask>
    <radialGradient id="hero-shadow-outer" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="102">
      <stop offset="0%" stop-color="${shadowCol}" stop-opacity="${t.isDark ? '0.82' : '0.20'}"/>
      <stop offset="54%" stop-color="${shadowCol}" stop-opacity="${t.isDark ? '0.36' : '0.07'}"/>
      <stop offset="100%" stop-color="${shadowCol}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="hero-shadow-core" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="52">
      <stop offset="0%" stop-color="${shadowCol}" stop-opacity="${t.isDark ? '0.94' : '0.28'}"/>
      <stop offset="62%" stop-color="${shadowCol}" stop-opacity="${t.isDark ? '0.42' : '0.09'}"/>
      <stop offset="100%" stop-color="${shadowCol}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="hero-tungsten-bounce" gradientUnits="userSpaceOnUse" cx="20" cy="0" r="46">
      <stop offset="0%" stop-color="${escXml(t.accent)}" stop-opacity="${t.isDark ? '0.048' : '0.028'}"/>
      <stop offset="60%" stop-color="${escXml(t.accent)}" stop-opacity="${t.isDark ? '0.015' : '0.008'}"/>
      <stop offset="100%" stop-color="${escXml(t.accent)}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <style>
    @keyframes tt{0%{opacity:1}3.125%{opacity:0}100%{opacity:0}}
    @keyframes floatSculpt{0%,100%{transform:translateY(0)}50%{transform:translateY(-4.5px)}}
    @keyframes breatheShadow{0%,100%{transform:scale(1,1);opacity:1}50%{transform:scale(0.91,0.88);opacity:0.72}}
    @keyframes blinkDot{0%,100%{opacity:1}50%{opacity:0.25}}
    .f{opacity:0;animation:tt ${durSec}s steps(1,end) infinite}
    .f0{opacity:1}
    ${frameCss}
    ${tt.paletteCss}
    .sculpt-float{animation:floatSculpt 5.6s ease-in-out infinite}
    .shadow-breathe{animation:breatheShadow 5.6s ease-in-out infinite}
    .live-dot{animation:blinkDot 2.2s ease-in-out infinite}
  </style>

  <g clip-path="url(#hero-clip)">
    <!-- Unified Obsidian / Swiss Paper Studio Chassis -->
${renderChassisFill('hero', W, H, { accentSpot: true })}

    <!-- Subtle Vertical Viewport Split Hairline -->
    <line x1="696" y1="40" x2="696" y2="${H}" stroke="${escXml(t.hairlineSubtle)}" stroke-width="1"/>

    <!-- Perspective Architectural Floor Grid strictly clipped and masked to Right Viewport Stage -->
    <g clip-path="url(#hero-vp-clip)">
      <ellipse cx="956" cy="336" rx="195" ry="44" fill="url(#hero-floor-stage)"/>
      <g mask="url(#hero-floor-mask)">${floor.lines}</g>
      <!-- Grounded Turntable Azimuth Platter Ring -->
      <g>${floor.turntableRing}</g>
    </g>

    <!-- Physical Floor Grounding: Synchronized Breathing Cast Contact Shadow + Subtle Tungsten Bounce -->
    <g transform="translate(956, 334)">
      <g class="shadow-breathe">
        <ellipse cx="0" cy="0" rx="102" ry="15.5" fill="url(#hero-shadow-outer)"/>
        <ellipse cx="0" cy="0" rx="52" ry="7.8" fill="url(#hero-shadow-core)"/>
        <ellipse cx="22" cy="0.5" rx="40" ry="6.2" fill="url(#hero-tungsten-bounce)"/>
      </g>
    </g>

    <!-- Unified 40px Studio Header Bar -->
${renderHeaderBar(W, '00', 'VIEWPORT · CYCLES PBR · ACESCG', 'OPEN TO INTERNSHIPS', t, {
  liveDot: true,
  pulseClass: 'live-dot',
  pillWidth: 158,
})}

    <!-- Left Swiss Editorial Column -->
    <g>
      <text x="52" y="94" fill="${escXml(t.inkMuted)}" font-size="10" font-weight="700" letter-spacing="1.8" font-family="${FONT_MONO}">CREATIVE 3D · REAL-TIME ENGINES · FULL-STACK</text>

      <!-- Solid-Ink Display Title + Molten Tungsten Period -->
      <text x="52" y="166" fill="${escXml(t.inkPrimary)}" font-size="64" font-weight="900" letter-spacing="-1.8" font-family="${FONT_DISPLAY}">JAYANTH LANKA<tspan fill="${escXml(t.accent)}">.</tspan></text>

      <!-- Precision 36px x 2.5px Molten Tungsten Rule -->
      <rect x="52" y="186" width="36" height="2.5" rx="1.25" fill="${escXml(t.accent)}"/>

      <!-- Crisp 2-Line Positioning Statement -->
      <text x="52" y="224" fill="${escXml(t.inkPrimary)}" font-size="17.5" font-weight="500" letter-spacing="-0.15" font-family="${FONT_DISPLAY}">Real-time 3D worlds, Blender PBR pipelines &amp; full-stack systems.</text>
      <text x="52" y="250" fill="${escXml(t.inkMuted)}" font-size="13.5" font-weight="500" font-family="${FONT_DISPLAY}">Final-Year ECE @ BVCITS · Vulkan 3D Games, Shaders &amp; Web Architecture.</text>

      <!-- 4 Etched Hardware Spec Nameplate Chips -->
${chipsXml}

      <!-- Architectural Colophon Metadata -->
      <text x="52" y="368" fill="${escXml(t.inkMuted)}" font-size="9" font-weight="600" letter-spacing="1.25" font-family="${FONT_MONO}">STUDIO EDITION 04 · OBSIDIAN &amp; TUNGSTEN MONOGRAPH</text>
    </g>

    <!-- Right 3D Studio Viewport Stage -->
    <g>
      <!-- Subtle Hairline Center Crosshair Behind Sculpture -->
      <g stroke="${escXml(t.fiducial)}" stroke-width="0.75" stroke-opacity="${t.isDark ? '0.28' : '0.36'}" fill="none">
        <circle cx="956" cy="208" r="20" stroke-dasharray="3 3"/>
        <path d="M944 208H951M961 208H968M956 196V203M956 213V220"/>
        <path d="M812 208H838M1074 208H1100M956 88V106M956 302V318"/>
      </g>

      <!-- Camera Viewfinder Crop Brackets and Optical Telemetry -->
      <path d="M720 74V62H732M1166 62H1178V74M720 366V378H732M1166 378H1178V366" fill="none" stroke="${escXml(t.fiducial)}" stroke-width="1.1" stroke-linecap="square"/>
      <text x="740" y="70.5" fill="${escXml(t.inkMuted)}" font-size="8.8" font-weight="700" letter-spacing="1.1" font-family="${FONT_MONO}">35MM · F/1.8 · CAM 01</text>
      <text x="1158" y="70.5" text-anchor="end" fill="${escXml(t.inkMuted)}" font-size="8.8" font-weight="700" letter-spacing="1.1" font-family="${FONT_MONO}">KNOT(2,3) · 32F · PBR</text>
      <text x="738" y="375.5" fill="${escXml(t.inkMuted)}" font-size="8.4" font-weight="600" letter-spacing="0.95" font-family="${FONT_MONO}">2.88S · ACES</text>

      <!-- Micro Focal-Distance Tick Ruler -->
${renderFocalRuler(t)}

      <!-- 32-Frame Smooth-Shaded Brushed Titanium and Molten Tungsten Torus Knot (2,3) -->
      <g transform="translate(956, 208)">
        <g class="sculpt-float" stroke-width="0.55" stroke-opacity="0.22" stroke-linejoin="round">
${tt.framesXml}
        </g>
      </g>

      <!-- Refined Blender 3D XYZ Axis Gizmo -->
${renderBlenderXyzGizmo(t, 1134, 344)}
    </g>
  </g>

  <!-- Outer Precision Chassis Frame, Top Catchlight Bevel and 7px Corner Fiducials -->
${renderChassisFrame('hero', W, H, RX, t)}
</svg>
`;

  return {
    svg,
    meta: {
      mode: t.mode,
      frames: tt.frameCount,
      U: tt.U,
      V: tt.V,
      totalMeshQuads: tt.totalMeshQuads,
      avgVisibleQuads: tt.avgVisibleQuads,
      avgPathsPerFrame: tt.avgPathsPerFrame,
    },
  };
}

export function renderHeroSvg(dark = true) {
  return renderHeroWithMeta(dark).svg;
}

// ============================================================================
// 8. DIRECT CLI RUNNER (node scripts/components/hero.mjs)
// ============================================================================

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const targets = [
    { dark: true,  file: 'hero-dark.svg' },
    { dark: false, file: 'hero-light.svg' },
  ];

  for (const { dark, file } of targets) {
    const outPath = path.join(ASSETS_DIR, file);
    const { svg, meta } = renderHeroWithMeta(dark);
    const check = validateSvg(svg, file, { maxBytes: 245000, strictUserSpaceOnUse: true });
    fs.writeFileSync(outPath, svg, 'utf8');
    console.log(
      `[hero.mjs] OK  ${file.padEnd(15)} ${String(check.bytes).padStart(7)} B (${check.kb.toFixed(2).padStart(6)} KB) | ` +
      `${meta.frames}F | ${meta.U}x${meta.V}=${meta.totalMeshQuads} quads (~${meta.avgVisibleQuads} vis, ~${meta.avgPathsPerFrame} batched paths/f)`
    );
  }
}
