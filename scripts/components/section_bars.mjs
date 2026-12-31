/**
 * Slim Architectural Section Bars (1200 x 38)
 * Outputs: assets/bar-works-dark.svg, assets/bar-works-light.svg
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSlimSectionBar, validateSvg } from '../lib/design_tokens.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../../assets');

/**
 * Render the `04 // SELECTED PUBLIC WORKS` 1200x38 architectural section bar SVG.
 *
 * @param {boolean} [dark=true]
 * @returns {string}
 */
export function renderWorksBarSvg(dark = true) {
  return renderSlimSectionBar(
    'works-bar',
    '04',
    'SELECTED PUBLIC WORKS',
    'CLICK ANY CARD TO EXPLORE REPOSITORY · 4 CORE BUILDS',
    dark
  );
}

/**
 * Generate, validate, and write `bar-works-dark.svg` and `bar-works-light.svg`.
 *
 * @param {string} [outDir=ASSETS_DIR]
 * @returns {Array<{ filename: string, path: string, bytes: number, kb: number }>}
 */
export function writeWorksBarSvgs(outDir = ASSETS_DIR) {
  fs.mkdirSync(outDir, { recursive: true });
  const results = [];

  for (const dark of [true, false]) {
    const filename = `bar-works-${dark ? 'dark' : 'light'}.svg`;
    const svg = renderWorksBarSvg(dark);
    const check = validateSvg(svg, filename, { strictUserSpaceOnUse: true });
    const outPath = path.join(outDir, filename);
    fs.writeFileSync(outPath, svg, 'utf8');
    results.push({ filename, path: outPath, bytes: check.bytes, kb: check.kb });
  }

  return results;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const written = writeWorksBarSvgs();
  for (const item of written) {
    console.log(`[OK] ${item.filename.padEnd(28, ' ')} ${item.kb.toFixed(2).padStart(6, ' ')} KB`);
  }
}
