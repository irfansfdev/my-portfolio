type ScreenshotDevice = "desktop" | "mobile";

const ASPECT_RANGES: Record<ScreenshotDevice, { min: number; max: number; fallback: number }> = {
  desktop: { min: 1, max: 2.6, fallback: 1.6 },
  mobile: { min: 0.35, max: 0.8, fallback: 0.46 },
};

const warnedScreenshots = new Set<string>();

export function getScreenshotAspect(width: number, height: number, device: ScreenshotDevice) {
  const range = ASPECT_RANGES[device];
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return range.fallback;
  return Math.min(range.max, Math.max(range.min, width / height));
}

export function warnAspectMismatch(src: string, width: number, height: number, frameAspect: number) {
  if (!import.meta.env.DEV || width <= 0 || height <= 0 || warnedScreenshots.has(src)) return;
  const imageAspect = width / height;
  if (Math.abs(frameAspect - imageAspect) / imageAspect <= 0.01) return;

  warnedScreenshots.add(src);
  console.warn("Screenshot aspect differs from its source dimensions.", {
    path: src,
    realSize: `${width}x${height}`,
    usedAspect: frameAspect,
  });
}
