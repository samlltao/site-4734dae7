import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { Grid } from './grid';

const pt = (mm: number) => mm * 72 / 25.4;
const ink = rgb(0.06, 0.20, 0.18);
const seam = rgb(0.05, 0.42, 0.36);
const gray = rgb(0.38, 0.43, 0.42);
const white = rgb(1, 1, 1);
const cellRGB = (r: number, g: number, b: number) => rgb(r / 255, g / 255, b / 255);

export type PrintSize = { pitchX: number; pitchY: number; width: number; height: number };
export type Tile = { board: string; id: string; x: number; y: number; cols: number; rows: number };

export function getTiles(grid: Pick<Grid, 'width' | 'height'>, boardCols: number, boardRows: number, size: PrintSize) {
  const maxCols = Math.floor(size.width / size.pitchX + 1e-8);
  const maxRows = Math.floor(size.height / size.pitchY + 1e-8);
  if (maxCols < 1 || maxRows < 1) throw new RangeError('print-area');
  const tiles: Tile[] = [];
  let boardCount = 0;
  for (let y = 0; y < grid.height; y += boardRows) {
    for (let x = 0; x < grid.width; x += boardCols) {
      const board = `${1 + Math.floor(y / boardRows)}-${1 + Math.floor(x / boardCols)}`;
      const cols = Math.min(grid.width - x, boardCols);
      const rows = Math.min(grid.height - y, boardRows);
      let page = 0;
      boardCount++;
      for (let dy = 0; dy < rows; dy += maxRows) {
        for (let dx = 0; dx < cols; dx += maxCols) {
          tiles.push({ board, id: `${board}.${++page}`, x: x + dx, y: y + dy, cols: Math.min(maxCols, cols - dx), rows: Math.min(maxRows, rows - dy) });
        }
      }
    }
  }
  return { tiles, boardCount };
}

function line(page: PDFPage, x: number, y: number, toX: number, toY: number, strong = false) {
  page.drawLine({ start: { x, y }, end: { x: toX, y: toY }, color: strong ? seam : gray, thickness: strong ? 0.8 : 0.25 });
}

function label(page: PDFPage, font: PDFFont, text: string, x: number, y: number, size = 10) {
  page.drawText(text, { x, y, font, size, color: ink });
}

export async function calibrationPdf(size: PrintSize, xIntervals: number, yIntervals: number) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const dx = pt(size.pitchX);
  const dy = pt(size.pitchY);
  const w = dx * xIntervals;
  const h = dy * yIntervals;
  const page = pdf.addPage([Math.max(pt(210), w + pt(37)), Math.max(pt(297), h + pt(37))]);
  const left = pt(24);
  const top = page.getHeight() - pt(26);
  label(page, font, 'Print at actual size / 100%', pt(12), page.getHeight() - pt(12), 14);
  label(page, font, `X: ${xIntervals} intervals / ${(w * 25.4 / 72).toFixed(2)} mm`, left, top + 6);
  label(page, font, `Y: ${yIntervals} intervals / ${(h * 25.4 / 72).toFixed(2)} mm`, left + 7, top - 17);
  line(page, left, top, left + w, top, true);
  line(page, left, top, left, top - h, true);
  for (let i = 0; i <= xIntervals; i++) line(page, left + i * dx, top - 4, left + i * dx, top + 3);
  for (let i = 0; i <= yIntervals; i++) line(page, left - 4, top - i * dy, left + 3, top - i * dy);
  pdf.setTitle('Bead pegboard calibration');
  return pdf.save();
}

function sheet(page: PDFPage, font: PDFFont, grid: Grid, tile: Tile, dx: number, dy: number, left: number, top: number, codes = false) {
  const { x, y, cols, rows } = tile;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const bead = grid.cells[(row + y) * grid.width + col + x];
      if (!bead) continue;
      const [r, g, b] = bead.rgb;
      const px = left + dx * col;
      const py = top - dy * (row + 1);
      page.drawRectangle({ x: px, y: py, width: dx, height: dy, color: cellRGB(r, g, b) });
      if (codes) {
        const num = Math.min(dy * 0.42, dx / (bead.code.length * 0.68), 10);
        const color = (r * 0.30 + g * 0.59 + b * 0.11) >= 134 ? ink : white;
        page.drawText(bead.code, { x: px + (dx - font.widthOfTextAtSize(bead.code, num)) / 2, y: py + (dy - num) / 2, font, size: num, color });
      }
    }
  }
  for (let i = 0; i <= cols; i++) line(page, left + dx * i, top, left + dx * i, top - rows * dy, i === 0 || i === cols);
  for (let i = 0; i <= rows; i++) line(page, left, top - dy * i, left + cols * dx, top - dy * i, i === 0 || i === rows);
}

export async function patternPdf(grid: Grid, tiles: Tile[], size: PrintSize, boardCols: number, boardRows: number) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const margin = pt(10);
  const pageWidth = pt(size.width) + 2 * margin;
  const pageHeight = pt(size.height) + 2 * margin + pt(14);
  const index = pdf.addPage([pageWidth, pageHeight]);
  const scale = Math.min(pt(size.width) / grid.width, pt(size.height) / grid.height);
  const top = pageHeight - margin - pt(12);
  label(index, font, 'Board index', margin, pageHeight - margin - 1, 15);
  sheet(index, font, grid, { id: '', board: '', x: 0, y: 0, cols: grid.width, rows: grid.height }, scale, scale, margin, top);
  for (let x = boardCols; x < grid.width; x += boardCols) line(index, margin + x * scale, top, margin + x * scale, top - grid.height * scale, true);
  for (let y = boardRows; y < grid.height; y += boardRows) line(index, margin, top - y * scale, margin + grid.width * scale, top - y * scale, true);
  const named = new Set<string>();
  for (const tile of tiles) {
    if (named.has(tile.board)) continue;
    named.add(tile.board);
    const width = Math.min(grid.width - tile.x, boardCols) * scale;
    const height = Math.min(grid.height - tile.y, boardRows) * scale;
    if (width >= 14 && height >= 11) {
      index.drawRectangle({ x: margin + tile.x * scale, y: top - tile.y * scale - 10, width: Math.min(width, 22), height: 10, color: white });
      label(index, font, tile.board, margin + tile.x * scale + 1, top - tile.y * scale - 8, 7);
    }
  }
  for (const tile of tiles) {
    const page = pdf.addPage([pageWidth, pageHeight]);
    label(page, font, `Board ${tile.board}   /   Sheet ${tile.id}   /   Print at 100%`, margin, pageHeight - margin - 2, 11);
    label(page, font, `Columns ${tile.x + 1}-${tile.x + tile.cols}   /   Rows ${tile.y + 1}-${tile.y + tile.rows}`, margin, top + 7, 9);
    sheet(page, font, grid, tile, pt(size.pitchX), pt(size.pitchY), margin, top);
  }
  pdf.setTitle('Bead pegboard pattern');
  return pdf.save();
}

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function pngFile(grid: Grid) {
  const canvas = document.createElement('canvas');
  const scale = Math.max(1, Math.min(16, Math.floor(2304 / Math.max(grid.width, grid.height))));
  canvas.width = grid.width * scale;
  canvas.height = grid.height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  grid.cells.forEach((bead, i) => {
    if (!bead) return;
    ctx.fillStyle = `rgb(${bead.rgb.join(' ')})`;
    ctx.fillRect((i % grid.width) * scale, Math.floor(i / grid.width) * scale, scale, scale);
  });
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('png')), 'image/png'));
}
