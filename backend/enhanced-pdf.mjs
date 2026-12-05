import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import contract from '../lib/beads/print-contract.json' with { type: 'json' };
import { paletteFor, printLayout, renderVersion } from './snapshot.mjs';

const pt = (mm) => mm * 72 / 25.4;
const ink = rgb(0.06, 0.2, 0.18);
const white = rgb(1, 1, 1);
const rule = rgb(0.44, 0.49, 0.48);
const margin = pt(10);

export async function enhancedPdf(snapshot, version) {
  if (version !== renderVersion) throw new Error('unsupported_render_version');
  const palette = paletteFor(snapshot);
  if (!palette) throw new Error('unsupported_palette_version');
  const { boards, sheets } = printLayout(snapshot);
  const { print, cells, grid_width: width, grid_height: height } = snapshot;
  const [pageWidth, pageHeight] = contract.papers[print.paper].map(pt);
  const top = pageHeight - pt(24);
  const pdf = await PDFDocument.create({ updateMetadata: false });
  pdf.setTitle('Enhanced bead pattern');
  pdf.setCreationDate(new Date(0));
  pdf.setModificationDate(new Date(0));
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = (title) => {
    const p = pdf.addPage([pageWidth, pageHeight]);
    text(p, title, margin, pageHeight - pt(10), 13);
    return p;
  };
  const text = (p, value, x, y, size, color = ink) => p.drawText(String(value), { x, y, size, font, color });
  const centered = (p, value, x, y, space, size, color) => {
    const w = font.widthOfTextAtSize(String(value), size);
    const fit = Math.min(size, size * space / w);
    text(p, value, x + (space - font.widthOfTextAtSize(String(value), fit)) / 2, y, fit, color);
  };
  const line = (p, x, y, endX, endY, color = rule, thickness = 0.25) =>
    p.drawLine({ start: { x, y }, end: { x: endX, y: endY }, thickness, color });
  const codeAt = (x, y) => cells[y * width + x];
  const range = (tile) => `Columns ${tile.x + 1}-${tile.x + tile.cols} | Rows ${tile.y + 1}-${tile.y + tile.rows}`;

  const map = page(`Global board map | ${boards.length} logical boards`);
  text(map, 'Read left to right, top to bottom. Map is not a print template.', margin, top + 10, 9);
  const scale = Math.min((pageWidth - 2 * margin) / width, (top - pt(84)) / height);
  for (const b of boards) {
    const x = margin + b.x * scale, y = top - (b.y + b.rows) * scale;
    const w = b.cols * scale, h = b.rows * scale;
    map.drawRectangle({ x, y, width: w, height: h, borderColor: ink, borderWidth: 0.7 });
    if (w >= 17 && h >= 9) centered(map, b.id, x, y + (h - 7) / 2, w, 8);
  }
  boards.forEach((b, i) => text(map, `Board ${b.id} | ${range(b)}`, margin, pt(78) - i * 13, 9));

  const dx = pt(print.pitch_x_mm), dy = pt(print.pitch_y_mm);
  for (const t of sheets) {
    const p = page(`Board ${t.board} | Sheet ${t.id} | Print at 100%`);
    text(p, range(t), margin, top + 16, 9);
    const left = margin;
    const rowLabelLeft = pt(3);
    for (let y = 0; y < t.rows; y++) {
      const bottom = top - (y + 1) * dy;
      centered(p, y + t.y + 1, rowLabelLeft, bottom + dy * 0.3, left - rowLabelLeft - 2, Math.min(7, dy * 0.65));
      for (let x = 0; x < t.cols; x++) {
        const code = codeAt(t.x + x, t.y + y);
        if (code === null) continue;
        const [r, g, b] = palette.get(code);
        const cellX = left + x * dx;
        p.drawRectangle({ x: cellX, y: bottom, width: dx, height: dy, color: rgb(r / 255, g / 255, b / 255) });
        centered(p, code, cellX + dx * 0.04, bottom + dy * 0.32, dx * 0.92, Math.min(10, dy * 0.52), r * 0.299 + g * 0.587 + b * 0.114 >= 145 ? ink : white);
      }
    }
    for (let x = 0; x <= t.cols; x++) {
      line(p, left + x * dx, top, left + x * dx, top - t.rows * dy);
      if (x < t.cols) centered(p, t.x + x + 1, left + x * dx, top + 3, dx, 7);
    }
    for (let y = 0; y <= t.rows; y++) line(p, left, top - y * dy, left + t.cols * dx, top - y * dy);
  }

  const entriesPerPage = Math.floor((top - margin) / 14);
  for (const b of boards) {
    const counts = new Map();
    for (let y = b.y; y < b.y + b.rows; y++) for (let x = b.x; x < b.x + b.cols; x++) {
      const code = codeAt(x, y);
      if (code !== null) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    const entries = [...counts].sort(([a], [z]) => a < z ? -1 : a > z ? 1 : 0);
    for (let offset = 0; offset < Math.max(1, entries.length); offset += entriesPerPage) {
      const p = page(`Materials | Board ${b.id}${offset ? ' (continued)' : ''}`);
      text(p, `${range(b)} | ${[...counts.values()].reduce((a, n) => a + n, 0)} beads`, margin, top + 10, 9);
      entries.slice(offset, offset + entriesPerPage).forEach(([code, count], i) => {
        text(p, code, margin, top - i * 14, 10);
        text(p, `${count} ${count === 1 ? 'bead' : 'beads'}`, margin + pt(30), top - i * 14, 10);
      });
    }
  }
  return pdf.save();
}
