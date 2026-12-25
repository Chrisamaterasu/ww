// Pictures are shrunk and redrawn on the phone. Redrawing leaves behind location and every other hidden detail.
import settings from '../settings.json' with { type: 'json' };

const asDataUrl = (b: Blob) => new Promise<string>((done, fail) => {
  const r = new FileReader(); r.onload = () => done(r.result as string); r.onerror = fail; r.readAsDataURL(b);
});
const loaded = (src: string) => new Promise<HTMLImageElement>((done, fail) => {
  const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src;
});
function redraw(img: HTMLImageElement, limit: number, type: string): string {
  const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale)); c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(type, 0.82);
}

export async function prepare(file: File): Promise<{ data: string } | { problem: string }> {
  const head = new TextDecoder('latin1').decode(await file.slice(0, 6).arrayBuffer());
  if (/^GIF8[79]a/.test(head)) {
    if (file.size > settings.fun.gifMaxMB * 1024 * 1024)
      return { problem: `That GIF is a bit big. ${settings.fun.gifMaxMB} MB is the most that fits.` };
    return { data: await asDataUrl(file.slice(0, file.size, 'image/gif')) };
  }
  const url = URL.createObjectURL(file);
  try { return { data: redraw(await loaded(url), settings.fun.photoMaxPixels, 'image/jpeg') }; }
  catch { return { problem: "That file doesn't look like a picture this phone can open." }; }
  finally { URL.revokeObjectURL(url); }
}

/** For phones set to reduced motion: the first frame, standing still. */
export const still = async (gif: string) => redraw(await loaded(gif), 1280, 'image/png');
