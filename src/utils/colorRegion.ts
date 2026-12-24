export interface ColorSeed {
  x: number;
  y: number;
  color: [number, number, number];
}

const MAX_RGB_DISTANCE = 441.7;

/**
 * Loang từ điểm bấm ra các điểm ảnh liền kề cùng màu và đánh dấu vào `mask`.
 * Chỉ vùng nối liền với điểm bấm được chọn; vùng khác trùng màu ở nơi khác giữ nguyên.
 */
function fillRegion(source: ImageData, seed: ColorSeed, tolerance: number): Uint8Array {
  const { width, height, data } = source;
  const mask = new Uint8Array(width * height);
  const threshold = (tolerance / 100) * MAX_RGB_DISTANCE;
  const thresholdSq = threshold * threshold;
  const [sr, sg, sb] = seed.color;

  const matches = (index: number) => {
    const p = index * 4;
    if (data[p + 3] === 0) return false;
    const dr = data[p] - sr;
    const dg = data[p + 1] - sg;
    const db = data[p + 2] - sb;
    return dr * dr + dg * dg + db * db <= thresholdSq;
  };

  const start = seed.y * width + seed.x;
  if (!matches(start)) return mask;

  const stack = new Int32Array(width * height);
  let size = 0;
  stack[size++] = start;
  mask[start] = 1;

  const visit = (index: number) => {
    if (mask[index] || !matches(index)) return;
    mask[index] = 1;
    stack[size++] = index;
  };

  while (size > 0) {
    const index = stack[--size];
    const x = index % width;
    if (x > 0) visit(index - 1);
    if (x < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < width * (height - 1)) visit(index + width);
  }

  return mask;
}

/** Gộp vùng của mọi điểm đã chọn. */
export function buildSelectionMask(
  source: ImageData,
  seeds: ColorSeed[],
  tolerance: number
): { mask: Uint8Array; count: number } {
  const mask = new Uint8Array(source.width * source.height);
  let count = 0;
  for (const seed of seeds) {
    const region = fillRegion(source, seed, tolerance);
    for (let i = 0; i < region.length; i++) {
      if (region[i] && !mask[i]) {
        mask[i] = 1;
        count++;
      }
    }
  }
  return { mask, count };
}

/** Bỏ các điểm chọn mà vùng của chúng chứa toạ độ (x, y). */
export function removeSeedsAt(
  source: ImageData,
  seeds: ColorSeed[],
  tolerance: number,
  x: number,
  y: number
): ColorSeed[] {
  const index = y * source.width + x;
  return seeds.filter((seed) => !fillRegion(source, seed, tolerance)[index]);
}

/** Trả về ảnh mới với vùng chọn trong suốt, nới 1px để không sót viền răng cưa. */
export function punchMask(source: ImageData, mask: Uint8Array): ImageData {
  const { width, height } = source;
  const output = new ImageData(new Uint8ClampedArray(source.data), width, height);
  const clear = (index: number) => {
    output.data[index * 4 + 3] = 0;
  };
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const x = i % width;
    clear(i);
    if (x > 0) clear(i - 1);
    if (x < width - 1) clear(i + 1);
    if (i >= width) clear(i - width);
    if (i < width * (height - 1)) clear(i + width);
  }
  return output;
}
