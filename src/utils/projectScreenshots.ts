export const loadedProjectScreenshotSources = new Set<string>();

const prefetchedProjectScreenshots = new Map<string, HTMLImageElement>();
const projectScreenshotPrefetches = new Map<string, Promise<boolean>>();

export function isProjectScreenshotLoaded(src: string) {
  return loadedProjectScreenshotSources.has(src);
}

export function decodeProjectScreenshot(src: string, image: HTMLImageElement) {
  if (isProjectScreenshotLoaded(src)) return Promise.resolve(true);
  if (!image.complete || image.naturalWidth <= 0) return Promise.resolve(false);

  return image.decode().then(
    () => {
      loadedProjectScreenshotSources.add(src);
      return true;
    },
    (error: unknown) => {
      if (image.complete && image.naturalWidth > 0) {
        loadedProjectScreenshotSources.add(src);
        return true;
      }
      throw error;
    },
  );
}

export function prefetchProjectScreenshot(src: string, priority: boolean): Promise<boolean> {
  if (!src || isProjectScreenshotLoaded(src)) return Promise.resolve(true);

  const existingImage = prefetchedProjectScreenshots.get(src);
  if (existingImage) {
    if (priority) existingImage.fetchPriority = "high";
    return projectScreenshotPrefetches.get(src) ?? decodeProjectScreenshot(src, existingImage);
  }

  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = priority ? "high" : "low";
  let resolvePrefetch: (loaded: boolean) => void = () => undefined;
  const prefetch = new Promise<boolean>((resolve) => {
    resolvePrefetch = resolve;
  });
  image.onload = () => {
    void decodeProjectScreenshot(src, image).then((decoded) => {
      if (!decoded) console.error(`Project screenshot did not finish loading: ${src}`);
      resolvePrefetch(decoded);
    }).catch((error: unknown) => {
      console.error(`Project screenshot could not be decoded: ${src}`, error);
      resolvePrefetch(false);
    });
  };
  image.onerror = () => {
    console.error(`Project screenshot could not be prefetched: ${src}`);
    resolvePrefetch(false);
  };
  prefetchedProjectScreenshots.set(src, image);
  projectScreenshotPrefetches.set(src, prefetch);
  image.src = src;
  return prefetch;
}
