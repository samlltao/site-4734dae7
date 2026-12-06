export type Board = { id: string; x: number; y: number; width: number; height: number };
export type Profile = { cols: number; rows: number; xIntervals: number; xDistance: number; yIntervals: number; yDistance: number };
export const defaultProfile: Profile = { cols: 48, rows: 48, xIntervals: 10, xDistance: 50, yIntervals: 10, yDistance: 50 };
export const papers = { a4: [210, 297], a3: [297, 420], letter: [215.9, 279.4] } as const;
export type Paper = keyof typeof papers;
export type Pitch = { x: number; y: number };
export type Calibration = {
  paper: Paper;
  xIntervals: number;
  yIntervals: number;
  pitch: Pitch;
};
export type PrintSize = { pitchX: number; pitchY: number; width: number; height: number; paper: Paper };
export type BoardPlan = { size: PrintSize; boards: Board[]; tiles: Tile[]; boardCount: number; boardCols: number; boardRows: number };
export type BoardInputs = Record<'cols' | 'rows' | 'xi' | 'xd' | 'yi' | 'yd' | 'xm' | 'ym' | 'pw' | 'ph', string>;

export const initialBoardInputs: BoardInputs = {
  cols: String(defaultProfile.cols), rows: String(defaultProfile.rows),
  xi: String(defaultProfile.xIntervals), xd: String(defaultProfile.xDistance),
  yi: String(defaultProfile.yIntervals), yd: String(defaultProfile.yDistance),
  xm: '', ym: '', pw: '180', ph: '250',
};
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
  return { tiles, boards, boardCount: boards.length };
}

const positive = (value: number) => Number.isFinite(value) && value > 0;
const positiveInteger = (value: number) => Number.isSafeInteger(value) && value > 0;
type Validation<T> = { value: T; error?: never } | { value?: never; error: string };

export function nominalCalibration(inputs: BoardInputs, paper: Paper): Validation<Calibration> {
  const xIntervals = Number(inputs.xi);
  const yIntervals = Number(inputs.yi);
  const xDistance = Number(inputs.xd);
  const yDistance = Number(inputs.yd);
  if (![xIntervals, yIntervals].every(positiveInteger) || ![xDistance, yDistance].every(positive)) {
    return { error: '请填写横纵间隔数（正整数）和对应的标称距离（大于 0 毫米）。' };
  }
  const pitch = { x: xDistance / xIntervals, y: yDistance / yIntervals };
  if (![pitch.x, pitch.y].every(positive)) return { error: '请核对横纵间隔数和标称距离。' };
  return { value: { paper, xIntervals, yIntervals, pitch } };
}

export function compensate(inputs: BoardInputs, nominal: Calibration): Validation<Calibration> {
  const measuredX = Number(inputs.xm);
  const measuredY = Number(inputs.ym);
  if (![measuredX, measuredY].every(positive)) {
    return { error: '请量取纸上的横向和纵向跨距，并将两个实测值填为大于 0 的毫米数。' };
  }
  const pitch = {
    x: nominal.pitch.x * (Number(inputs.xd) / measuredX),
    y: nominal.pitch.y * (Number(inputs.yd) / measuredY),
  };
  if (![pitch.x, pitch.y].every(positive)) return { error: '请核对两轴的标称距离和实测距离。' };
  return { value: { ...nominal, pitch } };
}

export function planBoards(grid: { width: number; height: number }, inputs: BoardInputs, calibration: Calibration): Validation<BoardPlan> {
  const boardCols = Number(inputs.cols);
  const boardRows = Number(inputs.rows);
  if (![boardCols, boardRows].every(positiveInteger)) return { error: '请填写每板列数和行数，均需为正整数。' };
  const width = Number(inputs.pw);
  const height = Number(inputs.ph);
  if (![width, height].every(positive)) return { error: '请填写可打印宽度和高度，均需大于 0 毫米。' };
  const area = availableArea(calibration.paper);
  const size = {
    width: Math.min(width, area.width), height: Math.min(height, area.height),
    pitchX: calibration.pitch.x, pitchY: calibration.pitch.y, paper: calibration.paper,
  };
  const split = getTiles(grid, boardCols, boardRows, size);
  if (!split) {
    if (size.width < size.pitchX || size.height < size.pitchY) {
      return { error: '可打印区域放不下一格。请增大可打印宽高、使用更大纸张，或核对横纵格距。' };
    }
    return { error: `分页超过 ${sheetLimit} 张。请增大每板格数或可打印区域后再下载。` };
  }
  return { value: { ...split, size, boardCols, boardRows } };
}
