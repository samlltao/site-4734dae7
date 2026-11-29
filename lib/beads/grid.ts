export type Bead = { code: string; rgb: readonly [number, number, number] };
export type Crop = readonly [number, number, number, number];
export type Grid = { width: number; height: number; cells: (Bead | null)[] };

function lab(rgb: readonly number[]) {
  const [r, g, b] = rgb.map(channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const curve = (value: number) => value > 216 / 24389 ? Math.cbrt(value) : (24389 / 27 * value + 16) / 116;
  const x = curve((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = curve(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = curve((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function parseCrop(text: string, width: number, height: number): Crop | null {
  if (!text.trim()) return [0, 0, width, height];
  const tokens = text.split(/[,，]/).map(value => value.trim());
  if (tokens.length !== 4 || tokens.some(value => !/^\d+$/.test(value))) return null;
  const [x, y, w, h] = tokens.map(Number);
  return w > 0 && h > 0 && x + w <= width && y + h <= height ? [x, y, w, h] : null;
}

export function countBeads(cells: Grid['cells']) {
  const counts = new Map<string, { bead: Bead; count: number }>();
  for (const bead of cells) {
    if (!bead) continue;
    const entry = counts.get(bead.code);
    if (entry) entry.count++;
    else counts.set(bead.code, { bead, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.bead.code.localeCompare(b.bead.code, 'en', { numeric: true }));
}

export const maxGridCells = 65_536;

export function gridHeight(crop: Crop, width: number) {
  return Math.max(1, Math.round(width * crop[3] / crop[2]));
}

export function makeGrid(
  image: ImageData,
  crop: Crop,
  width: number,
  palette: readonly Bead[],
  maxColors?: number,
  report?: (stage: 'sampling' | 'matching', percent: number) => void,
): Grid {
  const [x, y, w, h] = crop;
  const height = gridHeight(crop, width);
  if (!Number.isInteger(width) || width < 1 || height * width > maxGridCells || !palette.length) throw new RangeError('grid');
  const candidates = palette.map(bead => ({ bead, lab: lab(bead.rgb) }));
  function nearest(color: number[], available = candidates) {
    let best = available[0];
    let score = Infinity;
    for (const candidate of available) {
      const next = (color[0] - candidate.lab[0]) ** 2 + (color[1] - candidate.lab[1]) ** 2 + (color[2] - candidate.lab[2]) ** 2;
      if (next < score) { best = candidate; score = next; }
    }
    return best.bead;
  }
  const samples: (number[] | null)[] = [];
  const cells: Grid['cells'] = [];
  for (let row = 0; row < height; row++) {
    const top = y + row * h / height;
    const bottom = y + (row + 1) * h / height;
    for (let column = 0; column < width; column++) {
      const left = x + column * w / width;
      const right = x + (column + 1) * w / width;
      let r = 0, g = 0, b = 0, coverage = 0;
      for (let py = Math.floor(top); py < Math.ceil(bottom); py++) {
        const overlapY = Math.min(py + 1, bottom) - Math.max(py, top);
        for (let px = Math.floor(left); px < Math.ceil(right); px++) {
          const index = (py * image.width + px) * 4;
          const weight = overlapY * (Math.min(px + 1, right) - Math.max(px, left)) * image.data[index + 3] / 255;
          coverage += weight;
          r += weight * image.data[index];
          g += weight * image.data[index + 1];
          b += weight * image.data[index + 2];
        }
      }
      const color = coverage + 1e-9 >= (right - left) * (bottom - top) / 2 ? lab([r / coverage, g / coverage, b / coverage]) : null;
      samples.push(color);
      cells.push(color ? nearest(color) : null);
    }
  }
  const counts = countBeads(cells);
  if (!maxColors || counts.length <= maxColors) return { width, height, cells };
  const keep = new Set(counts.slice(0, maxColors).map(entry => entry.bead));
  const reduced = candidates.filter(candidate => keep.has(candidate.bead));
  return { width, height, cells: samples.map(color => color ? nearest(color, reduced) : null) };
}

export function rgbColor(bead: Bead) {
  return `rgb(${bead.rgb.join(',')})`;
}
