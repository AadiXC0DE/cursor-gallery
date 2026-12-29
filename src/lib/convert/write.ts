import { ani, type Bitmap } from "@/lib/art/windows";

/**
 * An .ani whose steps can last different times. The shared encoder writes one
 * speed for all; this adds the `rate` chunk Windows reads the rest from.
 */
export function aniWithRates(steps: Bitmap[][], ms: number[]) {
  const jiffies = ms.map((time) => Math.max(1, Math.round((time * 60) / 1000)));
  const file = ani(steps, 60 / jiffies[0]);
  if (jiffies.every((time) => time === jiffies[0])) return file;
  // RIFF, size and ACON are 12 bytes, then anih is 8 + 36. `rate` goes next.
  const at = 12 + 44;
  const rate = new Uint8Array(8 + jiffies.length * 4);
  const view = new DataView(rate.buffer);
  rate.set([0x72, 0x61, 0x74, 0x65]); // "rate"
  view.setUint32(4, jiffies.length * 4, true);
  jiffies.forEach((time, i) => view.setUint32(8 + i * 4, time, true));
  const out = new Uint8Array(file.length + rate.length);
  out.set(file.subarray(0, at));
  out.set(rate, at);
  out.set(file.subarray(at), at + rate.length);
  new DataView(out.buffer).setUint32(4, out.length - 8, true);
  return out;
}
