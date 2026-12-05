#!/usr/bin/env node
/**
 * Real-path verification for the bead-pattern tool on a deployed copy of the site.
 *
 * It drives a real browser the way a visitor does: load the credited Red Apple sample
 * (and, when SHIPSITE_VERIFY_IMAGE is set, a full-size photo of your own), press the
 * start control straight away — the same instant the platform's real-use run presses
 * it — and then check the result that comes back: the 图案预览 grid, the per-colour
 * counts, the PNG export and both PDFs (print scale + board seams).
 *
 *   node checks/verify-live.mjs https://bead.example.com/
 *   SHIPSITE_URL=https://bead.example.com/ SHIPSITE_VERIFY_IMAGE=./water-lilies.jpg node checks/verify-live.mjs
 *
 * Environment:
 *   SHIPSITE_URL / SITE_URL / VERIFY_LIVE_URL   page to verify (or argv[2])
 *   SHIPSITE_BROWSER                            chromium | firefox | webkit (default chromium)
 *   SHIPSITE_VERIFY_IMAGE                       optional real photo to upload
 *
 * Exits 0 when every check passed, 1 when one failed, 2 when it could not run.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, '.cache', 'verify-live');
const failures = [];
let passes = 0;

function check(name, ok, detail = '') {
  if (ok) {
    passes += 1;
    console.log(`PASS ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
  return ok;
}

function targetUrl() {
  const value =
    process.argv[2] ||
    process.env.SHIPSITE_URL ||
    process.env.SITE_URL ||
    process.env.VERIFY_LIVE_URL ||
    '';
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

async function loadPlaywright() {
  const candidates = [
    'playwright',
    'playwright-core',
    process.env.PLAYWRIGHT_MODULE,
    join(root, 'node_modules', 'playwright'),
    '/home/runner/.shipsite/qa/qa-runtime/node_modules/playwright',
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      const spec = candidate.startsWith('/') ? pathToFileURL(candidate).href : candidate;
      const mod = await import(spec);
      if (mod?.chromium) return mod;
    } catch {
      /* try the next location */
    }
  }
  throw new Error('playwright is not installed: run `npm i -D playwright` or point PLAYWRIGHT_MODULE at it');
}

async function loadPdfjs() {
  for (const spec of ['pdfjs-dist/legacy/build/pdf.mjs', 'pdfjs-dist/build/pdf.mjs']) {
    try {
      const mod = await import(spec);
      if (mod?.getDocument) return mod;
    } catch {
      /* try the next build */
    }
  }
  return null;
}

function pngSize(bytes) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(sig)) return null;
  if (bytes.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function pdfPages(pdfjs, bytes) {
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: false,
    isEvalSupported: false,
    disableFontFace: true,
    useWorkerFetch: false,
  }).promise;
  const pages = [];
  for (let index = 1; index <= doc.numPages; index += 1) {
    const page = await doc.getPage(index);
    const viewport = page.getViewport({ scale: 1 });
    const text = await page.getTextContent();
    pages.push({
      width: viewport.width,
      height: viewport.height,
      text: text.items.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim(),
    });
  }
  const meta = { numPages: doc.numPages };
  if (typeof doc.loadingTask?.destroy === 'function') await doc.loadingTask.destroy();
  else if (typeof doc.destroy === 'function') await doc.destroy();
  return { pages, meta };
}

const mmToPt = (mm) => (mm * 72) / 25.4;
const numbers = (text) => (text.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);

async function saveDownload(download, name) {
  await download.saveAs(join(outDir, name));
  const bytes = readFileSync(join(outDir, name));
  return bytes;
}

async function downloadVia(page, selector, name) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 60000 }),
    page.locator(selector).click(),
  ]);
  return saveDownload(download, name);
}

async function waitForResult(page, timeout = 90000) {
  await page.waitForFunction(
    () => !!document.querySelector('[data-tool-result]') && !document.querySelector('[data-tool-error]'),
    undefined,
    { timeout },
  );
  return page.evaluate(() => ({
    cells: document.querySelectorAll('[data-cell]').length,
    label: document.querySelector('[data-jtbd-action]')?.textContent?.trim() || '',
    resultText: document.querySelector('[data-tool-result]')?.textContent || '',
    error: document.querySelector('[data-tool-error]')?.textContent || '',
    grid: (() => {
      const first = document.querySelector('[data-cell]');
      return first ? first.getAttribute('aria-label') || first.textContent.trim() : '';
    })(),
  }));
}

async function readCounts(page) {
  return page.evaluate(() => {
    const swatches = [...document.querySelectorAll('[data-color]')];
    const rows = swatches.map((node) => ({
      code: node.getAttribute('data-color') || '',
      text: (node.textContent || '').replace(/\s+/g, ' ').trim(),
    }));
    return rows;
  });
}

async function verifyExports(page, pdfjs, suffix) {
  // --- pattern preview + per-colour counts -------------------------------------------
  const counts = await readCounts(page);
  // A photo with one dominant colour legitimately yields one bead colour; the counters
  // must still exist and add up to the grid (checked next).
  check(`${suffix}: palette counts rendered`, counts.length >= 1, `${counts.length} colours`);
  const totalBeads = counts.reduce((sum, row) => {
    const match = /(\d+)\s*颗/.exec(row.text);
    return sum + (match ? Number(match[1]) : 0);
  }, 0);
  const cellCount = await page.locator('[data-cell]').count();
  check(
    `${suffix}: per-colour counts add up to the grid`,
    totalBeads === cellCount,
    `${totalBeads} beads over ${cellCount} cells`,
  );

  // --- opening the export menu and the calibration panel ---------------------------
  const openExports = async () => {
    if (await page.locator('[data-download-png]').isVisible().catch(() => false)) return;
    await page.locator('[data-open-export]').click();
    await page.locator('[data-download-png]').waitFor({ state: 'visible', timeout: 15000 });
  };
  const openCalibration = async () => {
    if (await page.locator('[data-apply-calibration]').isVisible().catch(() => false)) return;
    await openExports();
    await page.locator('[data-open-calibration]').click();
    await page.locator('[data-apply-calibration]').waitFor({ state: 'visible', timeout: 15000 });
  };

  // --- PNG export ------------------------------------------------------------------
  await openExports();
  const png = await downloadVia(page, '[data-download-png]', `pattern-${suffix}.png`);
  const size = pngSize(png);
  check(`${suffix}: PNG export is a real PNG`, !!size, `${png.length} bytes`);
  if (size) {
    const grid = await page.evaluate(() => {
      const cells = [...document.querySelectorAll('[data-cell]')];
      const labels = cells.map((cell) => cell.getAttribute('aria-label') || '');
      const parsed = labels
        .map((label) => /(\d+)\s*[^\d]+\s*(\d+)/.exec(label))
        .filter(Boolean)
        .map((match) => [Number(match[1]), Number(match[2])]);
      const cols = new Set(parsed.map((pair) => pair[1])).size || Math.round(Math.sqrt(cells.length));
      const rows = new Set(parsed.map((pair) => pair[0])).size || Math.round(Math.sqrt(cells.length));
      return { cols, rows, count: cells.length };
    });
    check(
      `${suffix}: PNG covers the whole grid`,
      size.width % grid.cols === 0 && size.height % grid.rows === 0 && size.width / grid.cols >= 10,
      `${size.width}x${size.height} for ${grid.cols}x${grid.rows}`,
    );
    writeFileSync(join(outDir, `grid-${suffix}.json`), JSON.stringify({ grid, size }, null, 2));
  }

  // --- calibration PDF -------------------------------------------------------------
  // The visitor measures the printed rulers and types the two spans in; the tool then
  // compensates the pitch. Fill them the way a visitor who measured would.
  await openCalibration();
  for (const [id, value] of [['x_measured', '49.6'], ['y_measured', '49.2']]) {
    const field = page.locator(`#${id}`);
    await field.fill(value);
  }
  await page.locator('[data-apply-calibration]').click();
  await page.locator('[data-pitch-x]').waitFor({ state: 'visible', timeout: 15000 });
  await openExports();
  const calibration = await downloadVia(page, '[data-download-calibration]', `calibration-${suffix}.pdf`);
  check(`${suffix}: calibration PDF downloaded`, calibration.subarray(0, 5).toString('ascii') === '%PDF-', `${calibration.length} bytes`);
  const pitch = await page.evaluate(() => {
    const read = (selector) => {
      const node = document.querySelector(selector);
      const found = numbersFrom(node?.textContent || '');
      return found.length ? found[0] : NaN;
      function numbersFrom(text) {
        const matches = text.match(/-?\d+(?:\.\d+)?/g);
        return matches ? matches.map(Number) : [];
      }
    };
    return { x: read('[data-pitch-x]'), y: read('[data-pitch-y]') };
  });
  const nominal = 5;
  check(
    `${suffix}: tool shows a compensated pitch that the measurement changes`,
    pitch.x > 0 && pitch.y > 0 && Math.abs(pitch.x - nominal) > 0.005 && Math.abs(pitch.y - nominal) > 0.005,
    `x=${pitch.x}mm y=${pitch.y}mm (nominal ${nominal}mm)`,
  );

  if (pdfjs) {
    const { pages } = await pdfPages(pdfjs, calibration);
    const first = pages[0]?.text || '';
    check(`${suffix}: calibration prints at actual size`, /actual size/i.test(first) && /100\s*%/.test(first), first.slice(0, 120));
    const xMatch = /X\s*:\s*(\d+)\s*intervals?\s*\/\s*([\d.]+)\s*mm/i.exec(first);
    const yMatch = /Y\s*:\s*(\d+)\s*intervals?\s*\/\s*([\d.]+)\s*mm/i.exec(first);
    check(`${suffix}: calibration X ruler measured`, !!xMatch, xMatch?.[0] || 'X: … intervals / … mm not found');
    check(`${suffix}: calibration Y ruler measured`, !!yMatch, yMatch?.[0] || 'Y: … intervals / … mm not found');
    if (xMatch && Number.isFinite(pitch.x)) {
      const expected = Number(xMatch[1]) * pitch.x;
      check(
        `${suffix}: calibration X span follows the tool's pitch`,
        Math.abs(Number(xMatch[2]) - expected) <= 0.3,
        `${xMatch[2]}mm printed vs ${expected.toFixed(2)}mm for ${xMatch[1]} intervals at ${pitch.x}mm`,
      );
    }
    if (yMatch && Number.isFinite(pitch.y)) {
      const expected = Number(yMatch[1]) * pitch.y;
      check(
        `${suffix}: calibration Y span follows the tool's pitch`,
        Math.abs(Number(yMatch[2]) - expected) <= 0.3,
        `${yMatch[2]}mm printed vs ${expected.toFixed(2)}mm for ${yMatch[1]} intervals at ${pitch.y}mm`,
      );
    }
  }

  // --- board (seamed) PDF ----------------------------------------------------------
  await openExports();
  const boards = await downloadVia(page, '[data-download-boards]', `boards-${suffix}.pdf`);
  check(`${suffix}: board PDF downloaded`, boards.subarray(0, 5).toString('ascii') === '%PDF-', `${boards.length} bytes`);
  const preview = await page.evaluate(() =>
    [...document.querySelectorAll('[data-print-sheet]')].map((node) => node.getAttribute('data-board-id') || ''),
  );
  if (pdfjs) {
    const { pages } = await pdfPages(pdfjs, boards);
    check(`${suffix}: board PDF has an index and one sheet per board`, pages.length >= 2 && pages.length === preview.length + 1, `${pages.length} pages, ${preview.length} sheets previewed`);
    const sizes = new Set(pages.map((page) => `${page.width.toFixed(0)}x${page.height.toFixed(0)}`));
    check(
      `${suffix}: every sheet prints on one paper size at 100%`,
      sizes.size === 1 && pages[0].width > 200 && pages[0].height > 200,
      `${[...sizes].join(', ')} pt (${(pages[0].width / 72 * 25.4).toFixed(0)} mm wide)`,
    );
    const ids = preview.filter(Boolean);
    check(
      `${suffix}: every previewed board has its own seamed sheet`,
      ids.every((id) => pages.slice(1).some((page) => page.text.includes(id))),
      `${ids.length} board ids: ${ids.slice(0, 6).join(', ')}`,
    );
    check(`${suffix}: board sheets say print at 100%`, pages.slice(1).every((page) => /100\s*%/.test(page.text)), 'per-page print instruction');
  } else {
    console.log('WARN pdfjs-dist is unavailable: PDFs downloaded but their text was not read');
  }
}

async function run() {
  const base = targetUrl();
  if (!base) {
    console.error('verify-live: set SHIPSITE_URL (or pass the site URL as the first argument)');
    process.exit(2);
  }
  mkdirSync(outDir, { recursive: true });
  const playwright = await loadPlaywright();
  const pdfjs = await loadPdfjs();
  const browserName = (process.env.SHIPSITE_BROWSER || 'chromium').toLowerCase();
  const browser = await playwright[browserName].launch();
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  try {
    await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('[data-tool="bead-pattern"]').waitFor({ timeout: 60000 });
    check('tool renders', true, 'bead-pattern');

    // --- the cited example, pressed at once (the decode race) -----------------------
    await page.locator('[data-shipsite-example]').click();
    await page.locator('[data-jtbd-action]').click();
    const example = await waitForResult(page);
    check('sample: start pressed during decode still produces a pattern', example.cells > 0, `${example.cells} cells`);
    check('sample: no error after the result', !example.error, example.error || 'none');
    const credit = (await page.locator('[data-shipsite-example-credit]').textContent()) || '';
    check('sample: credit names the work and its creator', /Red Apple/.test(credit) && /\bby\b/.test(credit), credit.replace(/\s+/g, ' ').trim().slice(0, 160));
    const resultText = example.resultText.replace(/\s+/g, ' ');
    check('sample: result shows the pattern preview and counts', /图案预览/.test(resultText) && /颗/.test(resultText), resultText.slice(0, 120));
    await verifyExports(page, pdfjs, 'sample');

    // --- a real photo of the visitor's, pressed at once -----------------------------
    const image = process.env.SHIPSITE_VERIFY_IMAGE;
    if (image && existsSync(image)) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-tool="bead-pattern"]').waitFor({ timeout: 60000 });
      await page.locator('[data-tool-input="source"]').setInputFiles(resolve(image));
      const started = Date.now();
      await page.locator('[data-jtbd-action]').click();
      const photo = await waitForResult(page);
      check('photo: start pressed during decode still produces a pattern', photo.cells > 0, `${photo.cells} cells after ${Date.now() - started}ms, label “${photo.label}”`);
      check('photo: no error after the result', !photo.error, photo.error || 'none');
      await verifyExports(page, pdfjs, 'photo');
    } else {
      console.log('SKIP photo run: set SHIPSITE_VERIFY_IMAGE to a real photo to upload');
    }

    const fatal = consoleErrors.filter((text) => !/fonts\.gstatic|favicon|preload/i.test(text));
    check('no console errors', fatal.length === 0, fatal.slice(0, 3).join(' | '));
  } finally {
    await context.close();
    await browser.close();
  }
}

run()
  .then(() => {
    console.log(`\nverify-live: ${passes} checks passed, ${failures.length} failed`);
    if (failures.length) {
      failures.forEach((failure) => console.error(`  ✗ ${failure}`));
      process.exit(1);
    }
    process.exit(0);
  })
  .catch((error) => {
    console.error(`verify-live: could not verify ${targetUrl() || '(no url)'}: ${error?.stack || error}`);
    process.exit(2);
  });
