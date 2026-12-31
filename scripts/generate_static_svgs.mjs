#!/usr/bin/env node
/**
 * Jayanth Lanka — Micro-Craft Studio System (v4)
 * Modular Static SVG Orchestrator
 *
 * Imports all 7 signed-off static component modules and renders, writes, and
 * strictly validates all 28 static SVGs (14 dark + 14 light) in `assets/`:
 *   - hero-{dark,light}.svg                             (1200 x 400, <= 245 KB)
 *   - pill-{portfolio,linkedin,x,instagram,email}-*.svg (228 x 54, flush 5-keycap dock)
 *   - ironflight-{dark,light}.svg                       (1200 x 308, aerospace blueprint)
 *   - bar-works-{dark,light}.svg                        (1200 x 38, slim works bar)
 *   - card-{portfolio,shophub,taskflow,bytestream}-*.svg(590 x 220, 2x2 clickable bento)
 *   - pipeline-{dark,light}.svg                         (1200 x 284, Blender node graph)
 *   - footer-{dark,light}.svg                           (1200 x 112, colophon waves)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { runXmlVerify } from './lib/design_tokens.mjs';
import { renderHeroSvg } from './components/hero.mjs';
import { renderKeycapSvgs } from './components/keycaps.mjs';
import { renderIronFlightSvg } from './components/ironflight.mjs';
import { renderWorksBarSvg } from './components/section_bars.mjs';
import { renderBentoCardSvgs } from './components/bento_cards.mjs';
import { renderPipelineSvg } from './components/pipeline.mjs';
import { renderFooterSvg } from './components/footer.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(REPO_ROOT, 'assets');

const EXPECTED_STATIC_COUNT = 28;
const HERO_MAX_BYTES = 245000;
const OVERALL_MAX_BYTES = 250000;

export function generateAllStaticSvgs(outDir = ASSETS_DIR) {
  fs.mkdirSync(outDir, { recursive: true });

  const entries = [];
  const push = (filename, svg) => {
    entries.push({ filename, svg, fullPath: path.join(outDir, filename) });
  };

  for (const dark of [true, false]) {
    const mode = dark ? 'dark' : 'light';

    push(`hero-${mode}.svg`, renderHeroSvg(dark));

    const keycapMap = renderKeycapSvgs(dark);
    for (const [filename, svg] of Object.entries(keycapMap)) {
      push(filename, svg);
    }

    push(`ironflight-${mode}.svg`, renderIronFlightSvg(dark));
    push(`bar-works-${mode}.svg`, renderWorksBarSvg(dark));

    for (const card of renderBentoCardSvgs(dark)) {
      push(card.filename, card.svg);
    }

    push(`pipeline-${mode}.svg`, renderPipelineSvg(dark));
    push(`footer-${mode}.svg`, renderFooterSvg(dark));
  }

  if (entries.length !== EXPECTED_STATIC_COUNT) {
    throw new Error(
      `Expected ${EXPECTED_STATIC_COUNT} static SVGs, but rendered ${entries.length}.`
    );
  }

  for (const entry of entries) {
    fs.writeFileSync(entry.fullPath, entry.svg, 'utf8');
  }

  const heroPaths = entries
    .filter((e) => e.filename.startsWith('hero-'))
    .map((e) => e.fullPath);
  const allPaths = entries.map((e) => e.fullPath);

  // Strict per-budget verification: Hero <= 245 KB, all 28 SVGs <= 250 KB & strict userSpaceOnUse
  runXmlVerify(heroPaths, {
    maxBytes: HERO_MAX_BYTES,
    strictUserSpaceOnUse: true,
  });
  const verification = runXmlVerify(allPaths, {
    maxBytes: OVERALL_MAX_BYTES,
    strictUserSpaceOnUse: true,
  });

  return verification;
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  const verification = generateAllStaticSvgs();
  for (const item of verification.results) {
    const rel = path.relative(REPO_ROOT, item.path).replace(/\\/g, '/');
    console.log(`[OK] ${rel.padEnd(40, ' ')} ${item.kb.toFixed(2).padStart(7, ' ')} KB`);
  }
  console.log(
    `\nVerified ${verification.count}/${EXPECTED_STATIC_COUNT} static SVGs cleanly ` +
      `(${(verification.totalBytes / 1024).toFixed(2)} KB total, strict userSpaceOnUse).`
  );
}
