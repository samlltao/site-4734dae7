export type Board = { id: string; x: number; y: number; width: number; height: number };
export type Profile = { cols: number; rows: number; xIntervals: number; xDistance: number; yIntervals: number; yDistance: number };
export const defaultProfile: Profile = { cols: 48, rows: 48, xIntervals: 10, xDistance: 50, yIntervals: 10, yDistance: 50 };
export const papers = { a4: [210, 297], a3: [297, 420], letter: [215.9, 279.4] } as const;
export type Paper = keyof typeof papers;
export type PrintSize = { pitchX: number; pitchY: number; width: number; height: number; paper: Paper };
export type Tile = { board: string; id: string; page: number; x: number; y: number; cols: number; rows: number };
export const sheetLimit = 512;

export function boardId(row: number, col: number) {
  return `${row + 1}-${col + 1}`;
}

export function partition(grid: { width: number; height: number }, cols: number, rows: number) {
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1) throw new RangeError('board-size');
  const boards: Board[] = [];
  for (let y = 0; y < grid.height; y += rows) {
    for (let x = 0; x < grid.width; x += cols) {
      boards.push({ id: boardId(y / rows, x / cols), x, y, width: Math.min(grid.width - x, cols), height: Math.min(grid.height - y, rows) });
    }
  }
  return boards;
}

export function pitch(profile: Profile) {
  return { x: profile.xDistance / profile.xIntervals, y: profile.yDistance / profile.yIntervals };
}

export function availableArea(paper: Paper) {
  const [width, height] = papers[paper];
  return { width: Math.floor(width - 20), height: Math.floor(height - 34) };
}

export function getTiles(grid: { width: number; height: number }, boardCols: number, boardRows: number, size: PrintSize) {
  const area = availableArea(size.paper);
  const maxCols = Math.floor(size.width / size.pitchX + 1e-8);
  const maxRows = Math.floor(size.height / size.pitchY + 1e-8);
  if (!(maxCols >= 1 && maxRows >= 1 && size.width <= area.width && size.height <= area.height)) {
    throw new RangeError('print-area');
  }
  const boards = partition(grid, boardCols, boardRows);
  const tiles: Tile[] = [];
  for (const { id: board, x, y, width, height } of boards) {
    let page = 0;
    for (let dy = 0; dy < height; dy += maxRows) {
      for (let dx = 0; dx < width; dx += maxCols) {
        if (tiles.length >= sheetLimit) throw new RangeError('print-pages');
        page++;
        tiles.push({ board, id: `${board}.${page}`, page, x: x + dx, y: y + dy, cols: Math.min(maxCols, width - dx), rows: Math.min(maxRows, height - dy) });
      }
    }
  }
  return { tiles, boardCount: boards.length };
}
