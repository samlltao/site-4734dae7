import { makeGrid, type Crop } from './grid';
import { palettes, type PaletteId } from './palettes';

export type GridRequest = {
  pixels: ImageData;
  crop: Crop;
  width: number;
  palette: PaletteId;
  limit?: number;
};

self.addEventListener('message', ({ data }: MessageEvent<GridRequest>) => {
  try {
    const grid = makeGrid(data.pixels, data.crop, data.width, palettes[data.palette], data.limit, (stage, percent) => {
      self.postMessage({ stage, percent });
    });
    self.postMessage({ grid });
  } catch {
    self.postMessage({ failed: true });
  }
});
