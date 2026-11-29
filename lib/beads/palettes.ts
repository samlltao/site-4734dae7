import type { Bead } from './grid';
import mard from './palettes/mard-221-alfonse-doudou.json';
import coco from './palettes/coco-291.json';
import manman from './palettes/manman-278.json';
import panpan from './palettes/panpan-289.json';
import mixiaowo from './palettes/mixiaowo-290.json';

// Source and MIT terms: https://github.com/HansBug/pindou-color-data/tree/178dafbc9e77d3de556550dbd058270200129186
export const paletteLicense = '/licenses/pindou-color-data.txt';
const rows = (data: (string | number)[][]): Bead[] => data.map(([code, r, g, b]) => ({
  code: String(code), rgb: [Number(r), Number(g), Number(b)],
}));

export const palettes = {
  'mard-221-alfonse-doudou': rows(mard),
  'coco-291': rows(coco),
  'manman-278': rows(manman),
  'panpan-289': rows(panpan),
  'mixiaowo-290': rows(mixiaowo),
};
export type PaletteId = keyof typeof palettes;
