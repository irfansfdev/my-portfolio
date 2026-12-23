export const loadedProjectScreenshotSources = new Set<string>();

const prefetchedProjectScreenshots = new Map<string, HTMLImageElement>();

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

export function prefetchProjectScreenshot(src: string, priority: boolean) {
  if (!src || isProjectScreenshotLoaded(src)) return;

  const existingImage = prefetchedProjectScreenshots.get(src);
  if (existingImage) {
    if (priority) existingImage.fetchPriority = "high";
    return;
  }

  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = priority ? "high" : "low";
  image.onload = () => {
    void decodeProjectScreenshot(src, image).then((decoded) => {
      if (!decoded) console.error(`Project screenshot did not finish loading: ${src}`);
    }).catch((error: unknown) => {
      console.error(`Project screenshot could not be decoded: ${src}`, error);
    });
  };
  image.onerror = () => console.error(`Project screenshot could not be prefetched: ${src}`);
  prefetchedProjectScreenshots.set(src, image);
  image.src = src;
}
