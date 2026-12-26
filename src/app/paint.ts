// Turns a photo into something that sits well with the drawings: flat brush strokes and the theme's warm light.
// Runs on the phone, before anything is sent.

type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** Each point takes the average of whichever neighbouring patch is most even, which keeps edges and drops fine detail. */
export function brush({ data, width: w, height: h }: Pixels, r: number): void {
  const W = w + 1, sum = [0, 1, 2, 3].map(() => new Float64Array(W * (h + 1)));
  const [R, G, B, Q] = sum as [Float64Array, Float64Array, Float64Array, Float64Array];
  for (let y = 0; y < h; y++) {
    let a = 0, b = 0, c = 0, q = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, j = (y + 1) * W + x + 1, l = data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11;
      a += data[i]!; b += data[i + 1]!; c += data[i + 2]!; q += l * l;
      R[j] = R[j - W]! + a; G[j] = G[j - W]! + b; B[j] = B[j - W]! + c; Q[j] = Q[j - W]! + q;
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = Infinity, cr = 0, cg = 0, cb = 0;
    for (let k = 0; k < 5; k++) {
      const half = r >> 1, left = k === 4 ? x - half : k & 1 ? x : x - r, top = k === 4 ? y - half : k & 2 ? y : y - r, size = k === 4 ? half * 2 : r;
      const x0 = Math.max(0, left), y0 = Math.max(0, top), x1 = Math.min(w, left + size + 1), y1 = Math.min(h, top + size + 1), n = (x1 - x0) * (y1 - y0);
      const at = (s: Float64Array) => (s[y1 * W + x1]! - s[y0 * W + x1]! - s[y1 * W + x0]! + s[y0 * W + x0]!) / n;
      const ar = at(R), ag = at(G), ab = at(B), l = ar * 0.3 + ag * 0.59 + ab * 0.11, spread = at(Q) - l * l;
      if (spread < best) { best = spread; cr = ar; cg = ag; cb = ab; }
    }
    const i = (y * w + x) * 4; data[i] = cr; data[i + 1] = cg; data[i + 2] = cb;
  }
}

/** Richer colour, creamy highlights and plum shadows, so that every picture looks printed on the same paper. */
export function grade({ data }: Pixels, light = [255, 244, 222], shade = [52, 42, 74]): void {
  for (let i = 0; i < data.length; i += 4) {
    const l = (data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11) / 255, up = l * l * 0.3, down = (1 - l) * (1 - l) * 0.26;
    for (let c = 0; c < 3; c++) {
      let v = data[i + c]!; v = l * 255 + (v - l * 255) * 1.14;
      data[i + c] = v * (1 - up - down) + light[c]! * up + shade[c]! * down;
    }
  }
}
