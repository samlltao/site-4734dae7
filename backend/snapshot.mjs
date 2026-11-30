import { enhanced, disclosureVersion } from './plan.mjs';
import contract from '../lib/beads/print-contract.json' with { type: 'json' };
import mard from '../lib/beads/palettes/mard-221-alfonse-doudou.json' with { type: 'json' };
import coco from '../lib/beads/palettes/coco-291.json' with { type: 'json' };
import manman from '../lib/beads/palettes/manman-278.json' with { type: 'json' };
import panpan from '../lib/beads/palettes/panpan-289.json' with { type: 'json' };
import mixiaowo from '../lib/beads/palettes/mixiaowo-290.json' with { type: 'json' };

const mappings = new Map(Object.entries({
  'mard-221-alfonse-doudou': mard, 'coco-291': coco, 'manman-278': manman,
  'panpan-289': panpan, 'mixiaowo-290': mixiaowo,
}).map(([id, rows]) => [id, new Map(rows.map(([code, ...rgb]) => [code, rgb]))]));
export const paletteFor = (s) => s.palette_version === contract.paletteVersion && mappings.get(s.palette_id);
export const uuid = (value) => typeof value === 'string' && /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value);
const shape = (object, keys) => object !== null && typeof object === 'object' && !Array.isArray(object) && Object.keys(object).length === keys.length && keys.every((key) => Object.hasOwn(object, key));
const dimension = (n) => Number.isSafeInteger(n) && n >= 1 && n <= contract.maxCells;
const positive = (n) => Number.isFinite(n) && n > 0;
const invalid = { status: 400, error: 'invalid_snapshot_or_confirmation' };
export const renderVersion = 1;

export function validateCheckout(data) {
  if (!shape(data, ['idempotency_key', 'confirmed', 'disclosure_version', 'snapshot']) ||
    !uuid(data.idempotency_key) || data.confirmed !== true || data.disclosure_version !== disclosureVersion) return invalid;
  const s = data.snapshot;
  if (!shape(s, ['schema_version', 'grid_width', 'grid_height', 'cells', 'palette_id', 'palette_version', 'board', 'print']) ||
    s.schema_version !== 1 || !dimension(s.grid_width) || !dimension(s.grid_height) ||
    s.grid_width * s.grid_height > contract.maxCells || !Array.isArray(s.cells) ||
    s.cells.length !== s.grid_width * s.grid_height) return invalid;
  const palette = paletteFor(s);
  if (!palette || !s.cells.some((cell) => cell !== null) || !s.cells.every((cell) => cell === null || palette.has(cell))) return invalid;
  const b = s.board;
  const p = s.print;
  if (!shape(b, ['cols', 'rows']) || !dimension(b.cols) || !dimension(b.rows) ||
    !shape(p, ['paper', 'usable_width_mm', 'usable_height_mm', 'pitch_x_mm', 'pitch_y_mm']) ||
    typeof p.paper !== 'string' || !Object.hasOwn(contract.papers, p.paper)) return invalid;
  const [paperWidth, paperHeight] = contract.papers[p.paper];
  if (![p.usable_width_mm, p.usable_height_mm, p.pitch_x_mm, p.pitch_y_mm].every(positive) ||
    p.usable_width_mm > paperWidth - contract.horizontalAllowanceMm || p.usable_height_mm > paperHeight - contract.verticalAllowanceMm ||
    p.pitch_x_mm > p.usable_width_mm || p.pitch_y_mm > p.usable_height_mm) return invalid;
  const boardCount = Math.ceil(s.grid_width / b.cols) * Math.ceil(s.grid_height / b.rows);
  if (boardCount > enhanced.limits.max_boards) return { status: 422, error: 'logical_board_limit', board_count: boardCount, max_boards: enhanced.limits.max_boards };
  const snapshot = { schema_version: 1, grid_width: s.grid_width, grid_height: s.grid_height, cells: s.cells,
    palette_id: s.palette_id, palette_version: s.palette_version, board: { cols: b.cols, rows: b.rows },
    print: { paper: p.paper, usable_width_mm: p.usable_width_mm, usable_height_mm: p.usable_height_mm, pitch_x_mm: p.pitch_x_mm, pitch_y_mm: p.pitch_y_mm } };
  const layout = printLayout(snapshot);
  if (layout.sheets.length > contract.maxSheets) return invalid;
  return { snapshot, boardCount, layout };
}

export function printLayout({ grid_width: width, grid_height: height, board, print }) {
  const boards = [], sheets = [];
  const wide = Math.min(width, Math.floor(print.usable_width_mm / print.pitch_x_mm));
  const high = Math.min(height, Math.floor(print.usable_height_mm / print.pitch_y_mm));
  for (let y = 0; y < height; y += board.rows) for (let x = 0; x < width; x += board.cols) {
    const id = `${1 + y / board.rows}-${1 + x / board.cols}`;
    const cols = Math.min(board.cols, width - x), rows = Math.min(board.rows, height - y);
    boards.push({ id, x, y, cols, rows });
    let page = 0;
    for (let dy = 0; dy < rows; dy += high) for (let dx = 0; dx < cols; dx += wide) {
      sheets.push({ board: id, id: `${id}.${++page}`, x: x + dx, y: y + dy,
        cols: Math.min(wide, cols - dx), rows: Math.min(high, rows - dy) });
      if (sheets.length > contract.maxSheets) return { boards, sheets };
    }
  }
  return { boards, sheets };
}
