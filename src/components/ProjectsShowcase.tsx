import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type SyntheticEvent, type TouchEvent as ReactTouchEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ExternalLink, GitBranch, Maximize2, X } from "lucide-react";
import { PROJECT_MODAL_OPEN_EVENT, projects, type ProjectScreenshot } from "./Projects";
import CaseFileDesktop from "./CaseFileDesktop";
import { PreviewSkeleton } from "./ProjectDevices";
import { getScreenshotAspect, warnAspectMismatch } from "../utils/screenshotAspect";
import {
  decodeProjectScreenshot,
  isProjectScreenshotLoaded,
  prefetchProjectScreenshot,
} from "../utils/projectScreenshots";
import { useIntro } from "./IntroProvider";
import styles from "./ProjectsShowcase.module.css";

type ModalTab = "interactive" | "screens";
const MODAL_TABS: ModalTab[] = ["interactive", "screens"];

type EasingTuple = [number, number, number, number];
type MotionTokens = {
  mainSeconds: number;
  fastSeconds: number;
  slowSeconds: number;
  staggerSeconds: number;
  motionScale: number;
  ease: EasingTuple;
};

type InteractiveFit = {
  scale: number;
  width: number;
  height: number;
  contentWidth: number;
};

function InteractivePreview({ Preview, fitToFrame = false }: { Preview: ComponentType; fitToFrame?: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<InteractiveFit>({ scale: 1, width: 0, height: 0, contentWidth: 0 });

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const preview = previewRef.current;
    if (!frame || !preview) return undefined;

    const measure = () => {
      const availableWidth = frame.clientWidth;
      const availableHeight = frame.clientHeight;
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      const tablet = window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches;
      if (availableWidth <= 0) return;

      const fixedCard = fitToFrame && tablet;
      if (desktop && availableHeight <= 0) return;

      const contentWidth = fixedCard ? 986 : availableWidth;
      const widthValue = `${contentWidth}px`;
      if (preview.style.width !== widthValue) preview.style.width = widthValue;
      const heightValue = fixedCard ? "711px" : desktop ? `${availableHeight}px` : "auto";
      if (preview.style.height !== heightValue) preview.style.height = heightValue;
      const contentHeight = fixedCard ? 711 : desktop ? Math.max(preview.scrollHeight, availableHeight) : Math.max(preview.scrollHeight, 0);
      if (contentWidth <= 0 || contentHeight <= 0) return;
      const scale = fixedCard
        ? Math.min(1, availableWidth / 986, desktop ? availableHeight / 711 : 1)
        : desktop
          ? Math.min(1, availableWidth / Math.max(preview.scrollWidth, availableWidth), availableHeight / contentHeight)
          : 1;
      const nextFit = fixedCard
        ? { scale, width: contentWidth * scale, height: contentHeight * scale, contentWidth }
        : desktop
          ? { scale, width: contentWidth * scale, height: contentHeight * scale, contentWidth }
          : { scale, width: availableWidth, height: contentHeight, contentWidth: availableWidth };
      setFit((current) =>
        Math.abs(current.scale - nextFit.scale) < 0.001 &&
        Math.abs(current.width - nextFit.width) < 0.5 &&
        Math.abs(current.height - nextFit.height) < 0.5 &&
        Math.abs(current.contentWidth - nextFit.contentWidth) < 0.5
          ? current
          : nextFit,
      );
    };

    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(preview);
    measure();
    return () => {
      observer.disconnect();
    };
  }, [Preview]);

  return (
    <div
      className={styles.interactiveFrame}
      data-fixed-card={fitToFrame && window.matchMedia("(min-width: 768px)").matches}
      ref={frameRef}
    >
      <div
        className={styles.interactiveFit}
        data-ready={fit.width > 0}
        style={fit.width > 0 ? { width: fit.width, height: fit.height } : undefined}
      >
        <div
          className={styles.interactivePanel}
          ref={previewRef}
          style={{
            width: fit.contentWidth > 0 ? fit.contentWidth : undefined,
            transform: window.matchMedia("(min-width: 1024px)").matches
              ? `scale(${fit.scale})`
              : fitToFrame && window.matchMedia("(min-width: 768px)").matches
                ? `translateX(-50%) scale(${fit.scale})`
                : "none",
          }}
        >
          <Preview />
        </div>
      </div>
    </div>
  );
}

function readMotionTokens(): MotionTokens {
  const computed = getComputedStyle(document.documentElement);
  const readMilliseconds = (name: string) => {
    const value = computed.getPropertyValue(`--${name}`).trim();
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed)) throw new Error(`Missing or invalid theme token: --${name}`);
    if (value.endsWith("ms")) return parsed;
    if (value.endsWith("s")) return parsed * 1000;
    throw new Error(`Theme token --${name} must use a time unit.`);
  };
  const scale = Number.parseFloat(computed.getPropertyValue("--motion-scale"));
  if (!Number.isFinite(scale)) throw new Error("Missing or invalid theme token: --motion-scale");
  const easing = computed.getPropertyValue("--ease-main").match(/cubic-bezier\(([^)]+)\)/);
  const points = easing?.[1].split(",").map((point) => Number.parseFloat(point.trim()));
  if (!points || points.length !== 4 || points.some((point) => !Number.isFinite(point))) {
    throw new Error("Theme token --ease-main must be a cubic-bezier value.");
  }
  return {
    mainSeconds: readMilliseconds("dur-main") * scale / 1000,
    fastSeconds: readMilliseconds("dur-fast") * scale / 1000,
    slowSeconds: readMilliseconds("dur-slow") * scale / 1000,
    staggerSeconds: readMilliseconds("dur-stagger") * scale / 1000,
    motionScale: scale,
    ease: points as EasingTuple,
  };
}

type ScreenFrameLayout = { width: number; height: number };
type StageSize = { width: number; height: number };
type ScreenFilter = "all" | "desktop" | "mobile";
type ScreenEntry = { screenshot: ProjectScreenshot; index: number | null };
type ScreenshotLoadStatus = "loading" | "loaded" | "missing";
type ScreenshotLoadState = { src: string; status: ScreenshotLoadStatus };

const SCREEN_BORDER = 1;
const SCREEN_CHROME = 40;
const SCREEN_PHONE_SIDE = 4;
const SCREEN_PHONE_TOP_RATIO = 0.04;
const SCREEN_PHONE_BOTTOM = 4;
const SCREEN_ROW_GAP = 32;
const SCREEN_CAPTION_SPACE = 30;
const SCREEN_PLACEHOLDERS: ProjectScreenshot[] = [
  { src: "", width: 1600, height: 1000, device: "desktop" },
  { src: "", width: 900, height: 1950, device: "mobile" },
];

function getProjectScreenshotSources(project: (typeof projects)[number]) {
  const sources = new Set((project.screens ?? []).map((screenshot) => screenshot.src).filter(Boolean));
  for (const screenshot of Object.values(project.images ?? {})) {
    if (typeof screenshot === "string") sources.add(screenshot);
    else if (screenshot?.src) sources.add(screenshot.src);
  }
  return Array.from(sources);
}

const PROJECT_SCREENSHOT_SOURCES = projects.map(getProjectScreenshotSources);

function frameWidthAtHeight(screenshot: ProjectScreenshot, height: number) {
  const aspect = getScreenshotAspect(screenshot.width, screenshot.height, screenshot.device);
  if (screenshot.device === "desktop") {
    const screenHeight = Math.max(0, height - SCREEN_CHROME - SCREEN_BORDER * 2);
    return screenHeight * aspect + SCREEN_BORDER * 2;
  }
  const contentHeight = height - SCREEN_BORDER * 2;
  const screenHeight = contentHeight - height * SCREEN_PHONE_TOP_RATIO - SCREEN_PHONE_BOTTOM;
  return screenHeight * aspect + 2 * (SCREEN_BORDER + SCREEN_PHONE_SIDE);
}

function frameHeightAtWidth(screenshot: ProjectScreenshot, width: number) {
  const aspect = getScreenshotAspect(screenshot.width, screenshot.height, screenshot.device);
  if (screenshot.device === "desktop") {
    return (width - SCREEN_BORDER * 2) / aspect + SCREEN_CHROME + SCREEN_BORDER * 2;
  }
  const screenWidth = width - 2 * (SCREEN_BORDER + SCREEN_PHONE_SIDE);
  const screenHeight = screenWidth / aspect;
  return (screenHeight + SCREEN_PHONE_BOTTOM + SCREEN_BORDER * 2) / (1 - SCREEN_PHONE_TOP_RATIO);
}

function calculateScreensLayout(
  size: StageSize,
  screenshots: ProjectScreenshot[],
  mobile: boolean,
  viewportHeight: number,
): ScreenFrameLayout[] {
  if (size.width <= 0) return [];
  if (mobile) {
    return screenshots.map((screenshot) => {
      const width = screenshot.device === "desktop" ? size.width : size.width * 0.62;
      const height = frameHeightAtWidth(screenshot, width);
      const isTallDesktop = screenshot.device === "desktop"
        && screenshot.width > 0
        && screenshot.height > 0
        && screenshot.width / screenshot.height < 1.2;
      return { width, height: isTallDesktop ? Math.min(height, viewportHeight * 0.6) : height };
    });
  }

  if (size.height <= 0) return [];
  const maxHeight = Math.min(420, viewportHeight * 0.6, size.height - SCREEN_CAPTION_SPACE);
  if (maxHeight <= 0) return [];
  const gap = Math.max(0, screenshots.length - 1) * SCREEN_ROW_GAP;
  let low = 0;
  let high = maxHeight;
  for (let iteration = 0; iteration < 40; iteration += 1) {
    const middle = (low + high) / 2;
    const rowWidth = screenshots.reduce((total, screenshot) => total + frameWidthAtHeight(screenshot, middle), gap);
    if (rowWidth <= size.width) low = middle;
    else high = middle;
  }
  return screenshots.map((screenshot) => ({ width: frameWidthAtHeight(screenshot, low), height: low }));
}

function calculatePhoneCarouselLayout(
  size: StageSize,
  screenshots: ProjectScreenshot[],
  viewportHeight: number,
): ScreenFrameLayout[] {
  if (size.width <= 0 || size.height <= 0) return [];
  const maxHeight = Math.min(420, viewportHeight * 0.55, size.height - SCREEN_CAPTION_SPACE);
  if (maxHeight <= 0) return [];
  return screenshots.map((screenshot) => ({
    width: frameWidthAtHeight(screenshot, maxHeight),
    height: maxHeight,
  }));
}

function screenshotCaption(screenshot: ProjectScreenshot, screenshots: ProjectScreenshot[]) {
  if (screenshot.caption) return screenshot.caption;
  const sameDevice = screenshots.filter((item) => item.device === screenshot.device && item.src);
  if (sameDevice.length > 1) {
    const index = sameDevice.findIndex((item) => item.src === screenshot.src);
    return `${screenshot.device === "desktop" ? "Desktop" : "Mobile"} / Screen ${index + 1}`;
  }
  return screenshot.device === "desktop" ? "Desktop / Home" : "Mobile / Home";
}

function ScreenFrame({
  project,
  entry,
  screenshots,
  layout,
  priority,
  onOpen,
  onMissingChange,
  onDimensionsChange,
}: {
  project: (typeof projects)[number];
  entry: ScreenEntry;
  screenshots: ProjectScreenshot[];
  layout: ScreenFrameLayout;
  priority: boolean;
  onOpen: (index: number, event: ReactMouseEvent<HTMLButtonElement>) => void;
  onMissingChange: (src: string, missing: boolean) => void;
  onDimensionsChange: (src: string, width: number, height: number) => void;
}) {
  const { screenshot } = entry;
  const imageRef = useRef<HTMLImageElement>(null);
  const initialStatus: ScreenshotLoadStatus = !screenshot.src
    ? "missing"
    : isProjectScreenshotLoaded(screenshot.src)
      ? "loaded"
      : "loading";
  const [imageState, setImageState] = useState<ScreenshotLoadState>({
    src: screenshot.src,
    status: initialStatus,
  });
  const status = imageState.src === screenshot.src
    ? imageState.status
    : !screenshot.src
      ? "missing"
      : isProjectScreenshotLoaded(screenshot.src)
        ? "loaded"
        : "loading";
  const aspect = getScreenshotAspect(screenshot.width, screenshot.height, screenshot.device);
  const style = { "--screen-aspect": String(aspect) } as CSSProperties;
  const variant = screenshot.device === "desktop" ? "desktop" : "phone";
  const fallbackSize = screenshot.device === "desktop" ? { width: 1600, height: 1000 } : { width: 900, height: 1950 };
  const width = screenshot.width > 0 ? screenshot.width : fallbackSize.width;
  const height = screenshot.height > 0 ? screenshot.height : fallbackSize.height;
  const longScreenshot = screenshot.device === "desktop" && width / height < 1.2;
  warnAspectMismatch(screenshot.src, width, height, aspect);

  const markLoaded = (image: HTMLImageElement) => {
    void decodeProjectScreenshot(screenshot.src, image).then((decoded) => {
      if (!decoded) return;
      const naturalWidth = image.naturalWidth || width;
      const naturalHeight = image.naturalHeight || height;
      warnAspectMismatch(screenshot.src, naturalWidth, naturalHeight, aspect);
      onDimensionsChange(screenshot.src, naturalWidth, naturalHeight);
      setImageState((current) => current.src === screenshot.src
        ? { src: screenshot.src, status: "loaded" }
        : current);
      onMissingChange(screenshot.src, false);
    }).catch((error: unknown) => {
      console.error(`Project screenshot could not be decoded: ${screenshot.src}`, error);
      setImageState((current) => current.src === screenshot.src
        ? { src: screenshot.src, status: "missing" }
        : current);
      onMissingChange(screenshot.src, true);
    });
  };
  const handleLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    markLoaded(event.currentTarget);
  };
  const handleError = () => {
    console.error(`Project screenshot could not be loaded: ${screenshot.src}`);
    setImageState((current) => current.src === screenshot.src
      ? { src: screenshot.src, status: "missing" }
      : current);
    onMissingChange(screenshot.src, true);
  };

  useEffect(() => {
    const nextStatus: ScreenshotLoadStatus = !screenshot.src
      ? "missing"
      : isProjectScreenshotLoaded(screenshot.src)
        ? "loaded"
        : "loading";
    setImageState({ src: screenshot.src, status: nextStatus });
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) markLoaded(image);
  }, [screenshot.src]);

  return (
    <figure className={styles.screenFrameCard} data-device={screenshot.device} style={{ width: layout.width }}>
      <div
        className={styles.screenFrameShell}
        data-long-screenshot={longScreenshot}
        style={{ width: layout.width, height: layout.height }}
      >
        <button
          className={styles.screenFrame}
          data-device={screenshot.device}
          data-long-screenshot={longScreenshot}
          data-cursor-action={screenshot.src && entry.index !== null ? "open" : undefined}
          type="button"
          disabled={!screenshot.src || entry.index === null}
          aria-label={`Open ${project.title} ${screenshotCaption(screenshot, screenshots)} screenshot`}
          onClick={(event) => entry.index !== null && onOpen(entry.index, event)}
          style={style}
        >
          {screenshot.device === "desktop" && (
            <span className={styles.screenBrowserBar} aria-hidden="true">
              <span><i /><i /><i /></span>
              <span>{project.title}</span>
            </span>
          )}
          <span
            className={styles.screenFrameScreen}
            data-device={screenshot.device}
            data-long-screenshot={longScreenshot}
          >
            <PreviewSkeleton title={project.title} variant={variant} loaded={status === "loaded"} />
            {screenshot.src && (
              <img
                className={styles.screenFrameImage}
                data-long-screenshot={longScreenshot}
                data-device={screenshot.device}
                src={screenshot.src}
                alt={`${project.title} ${screenshot.device} screenshot`}
                width={width}
                height={height}
                sizes={screenshot.device === "desktop"
                  ? "(max-width: 639px) 100vw, (max-width: 1023px) 80vw, 600px"
                  : "(max-width: 639px) 62vw, 200px"}
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : "low"}
                decoding="async"
                ref={imageRef}
                data-loaded={status === "loaded"}
                onLoad={handleLoad}
                onError={handleError}
              />
            )}
          </span>
          {screenshot.device === "mobile" && (
            <>
              <span className={styles.screenPhoneIsland} aria-hidden="true" />
              <span className={styles.screenPhoneBottom} aria-hidden="true" />
            </>
          )}
        </button>
        <button
          className={styles.screenExpandButton}
          type="button"
          data-cursor-action={screenshot.src && entry.index !== null ? "open" : undefined}
          disabled={!screenshot.src || entry.index === null}
          aria-label={`Expand ${project.title} ${screenshotCaption(screenshot, screenshots)} screenshot`}
          onClick={(event) => entry.index !== null && onOpen(entry.index, event)}
        >
          <Maximize2 size={16} aria-hidden="true" />
        </button>
      </div>
      <figcaption className={styles.screenCaption}>{screenshotCaption(screenshot, screenshots)}</figcaption>
    </figure>
  );
}

function ScreenThumbnail({
  project,
  screenshot,
  screenshots,
  index,
  selected,
  onSelect,
}: {
  project: (typeof projects)[number];
  screenshot: ProjectScreenshot;
  screenshots: ProjectScreenshot[];
  index: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const fallbackWidth = screenshot.device === "desktop" ? 1600 : 900;
  const fallbackHeight = screenshot.device === "desktop" ? 1000 : 1950;
  const dimensions = screenshot.width > 0 && screenshot.height > 0
    ? screenshot
    : naturalSize ?? { width: fallbackWidth, height: fallbackHeight };
  const aspect = getScreenshotAspect(dimensions.width, dimensions.height, screenshot.device);
  const style = { "--thumbnail-aspect": String(aspect) } as CSSProperties;
  warnAspectMismatch(screenshot.src, dimensions.width, dimensions.height, aspect);

  return (
    <button
      className={styles.screenThumbnail}
      type="button"
      aria-pressed={selected}
      aria-label={`Select ${project.title} ${screenshotCaption(screenshot, screenshots)} screenshot ${index + 1}`}
      onClick={onSelect}
    >
      <span className={styles.screenThumbnailImage} data-device={screenshot.device} style={style}>
        {screenshot.src && (
          <img
            src={screenshot.src}
            alt=""
            width={dimensions.width}
            height={dimensions.height}
            loading="lazy"
            decoding="async"
            onLoad={(event) => {
              if (!(screenshot.width > 0 && screenshot.height > 0)) {
                setNaturalSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight });
              }
            }}
          />
        )}
      </span>
      <span>{screenshotCaption(screenshot, screenshots)}</span>
    </button>
  );
}

function ProjectScreens({ project }: { project: (typeof projects)[number] }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxImageState, setLightboxImageState] = useState<ScreenshotLoadState>({
    src: "",
    status: "loading",
  });
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [screenFilter, setScreenFilter] = useState<ScreenFilter>(() =>
    window.matchMedia("(max-width: 639px)").matches ? "desktop" : "all",
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mobileLayout, setMobileLayout] = useState(false);
  const [stageSize, setStageSize] = useState<StageSize>({ width: 0, height: 0 });
  const [naturalSizes, setNaturalSizes] = useState<Record<string, { width: number; height: number }>>({});
  const [failedSources, setFailedSources] = useState<Set<string>>(() => new Set());
  const touchStart = useRef<{ x: number; y: number; distance?: number } | null>(null);
  const lastLightboxTap = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const lightboxImageRef = useRef<HTMLImageElement>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement>(null);
  const lightboxTriggerRef = useRef<HTMLButtonElement | null>(null);
  const phoneOnly = project.type === "Mobile app" || project.type === "Mobile app (FYP)";
  const projectScreens = project.screens ?? [];
  const listedMobileScreens = projectScreens.filter((screenshot) => screenshot.device === "mobile");
  const configuredMobileScreen = project.images?.mobile
    ? typeof project.images.mobile === "string"
      ? { src: project.images.mobile, width: 0, height: 0, device: "mobile" as const }
      : project.images.mobile
    : undefined;
  const mobileScreens = configuredMobileScreen
    ? [
        configuredMobileScreen,
        ...listedMobileScreens.filter((screenshot) => screenshot.src !== configuredMobileScreen.src),
      ]
    : listedMobileScreens;
  const images = phoneOnly ? mobileScreens : projectScreens;
  const hasManyScreens = images.length > 2;
  const hasDesktopAndMobile = images.some((screenshot) => screenshot.device === "desktop")
    && images.some((screenshot) => screenshot.device === "mobile");
  const filteredImages = images
    .map((screenshot, index) => ({ screenshot, index }))
    .filter(({ screenshot }) => phoneOnly || screenFilter === "all" || screenshot.device === screenFilter);
  const selectedScreen = filteredImages.find(({ index }) => index === selectedIndex) ?? filteredImages[0];
  const placeholderForFilter = screenFilter === "mobile" ? SCREEN_PLACEHOLDERS[1] : SCREEN_PLACEHOLDERS[0];
  const lightboxScreenshot = lightboxIndex === null ? undefined : images[lightboxIndex];
  const lightboxStatus = lightboxScreenshot
    ? lightboxImageState.src === lightboxScreenshot.src
      ? lightboxImageState.status
      : isProjectScreenshotLoaded(lightboxScreenshot.src)
        ? "loaded"
        : "loading"
    : "loading";

  const markLightboxLoaded = (src: string, image: HTMLImageElement) => {
    void decodeProjectScreenshot(src, image).then((decoded) => {
      if (!decoded) return;
      setLightboxImageState((current) => current.src === src
        ? { src, status: "loaded" }
        : current);
    }).catch((error: unknown) => {
      console.error(`Project screenshot could not be decoded: ${src}`, error);
      setLightboxImageState((current) => current.src === src
        ? { src, status: "missing" }
        : current);
    });
  };

  let stageEntries: ScreenEntry[];
  if (phoneOnly) {
    stageEntries = images.length > 0
      ? images.map((screenshot, index) => ({ screenshot, index }))
      : [SCREEN_PLACEHOLDERS[1], SCREEN_PLACEHOLDERS[1]].map((screenshot) => ({ screenshot, index: null }));
  } else if (mobileLayout && screenFilter !== "all") {
    stageEntries = filteredImages.map(({ screenshot, index }) => ({ screenshot, index }));
  } else if (hasManyScreens) {
    stageEntries = [selectedScreen ?? { screenshot: placeholderForFilter, index: null }];
  } else if (images.length === 0) {
    stageEntries = SCREEN_PLACEHOLDERS.map((screenshot) => ({ screenshot, index: null }));
  } else if (images.length === 1) {
    const screenshot = images[0];
    stageEntries = SCREEN_PLACEHOLDERS.map((placeholder) => {
      const index = placeholder.device === screenshot.device ? 0 : null;
      return { screenshot: index === null ? placeholder : screenshot, index };
    });
  } else {
    stageEntries = images.map((screenshot, index) => ({ screenshot, index }))
      .sort((left, right) => left.screenshot.device === right.screenshot.device ? 0 : left.screenshot.device === "desktop" ? -1 : 1);
  }

  const measuredEntries = stageEntries.map(({ screenshot, index }) => ({
    screenshot: naturalSizes[screenshot.src] ? { ...screenshot, ...naturalSizes[screenshot.src] } : screenshot,
    index,
  }));

  const reportMissing = useCallback((src: string, missing: boolean) => {
    setFailedSources((current) => {
      const next = new Set(current);
      if (missing) next.add(src);
      else next.delete(src);
      return next.size === current.size && Array.from(next).every((item) => current.has(item)) ? current : next;
    });
  }, []);
  const reportDimensions = useCallback((src: string, width: number, height: number) => {
    if (!src || width <= 0 || height <= 0) return;
    setNaturalSizes((current) => {
      const previous = current[src];
      return previous?.width === width && previous.height === height
        ? current
        : { ...current, [src]: { width, height } };
    });
  }, []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setStageSize((current) =>
        Math.abs(current.width - width) < 0.5 && Math.abs(current.height - height) < 0.5
          ? current
          : { width, height },
      );
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => {
      setMobileLayout(query.matches);
      setScreenFilter(query.matches ? "desktop" : "all");
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const layouts = phoneOnly && !mobileLayout
    ? calculatePhoneCarouselLayout(stageSize, measuredEntries.map(({ screenshot }) => screenshot), window.innerHeight)
    : calculateScreensLayout(stageSize, measuredEntries.map(({ screenshot }) => screenshot), mobileLayout, window.innerHeight);
  const hasMissingImage = measuredEntries.some(({ screenshot }) => !screenshot.src || failedSources.has(screenshot.src));

  useEffect(() => {
    if (lightboxIndex === null || images.length === 0) return undefined;
    const screenshot = images[lightboxIndex];
    if (!screenshot) return undefined;
    setLightboxImageState({
      src: screenshot.src,
      status: isProjectScreenshotLoaded(screenshot.src) ? "loaded" : "loading",
    });
    setLightboxZoomed(false);
    lastLightboxTap.current = 0;
    const image = lightboxImageRef.current;
    if (image?.complete && image.naturalWidth > 0) markLightboxLoaded(screenshot.src, image);
    const focusFrame = window.requestAnimationFrame(() => lightboxCloseRef.current?.focus());
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxIndex(null);
        setLightboxZoomed(false);
        setLightboxImageState({ src: "", status: "loading" });
        window.requestAnimationFrame(() => lightboxTriggerRef.current?.focus());
      }
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        setLightboxIndex((current) => current === null ? null : (current + (event.key === "ArrowRight" ? 1 : -1) + images.length) % images.length);
        setLightboxZoomed(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [images.length, lightboxIndex]);

  const openLightbox = (index: number, event: ReactMouseEvent<HTMLButtonElement>) => {
    lightboxTriggerRef.current = event.currentTarget;
    setLightboxIndex(index);
  };
  const closeLightbox = () => {
    setLightboxIndex(null);
    setLightboxZoomed(false);
    setLightboxImageState({ src: "", status: "loading" });
    window.requestAnimationFrame(() => lightboxTriggerRef.current?.focus());
  };

  const onTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2) {
      const dx = event.touches[0].clientX - event.touches[1].clientX;
      const dy = event.touches[0].clientY - event.touches[1].clientY;
      touchStart.current = { x: 0, y: 0, distance: Math.hypot(dx, dy) };
      return;
    }
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };
  const onTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    if (!start || start.distance !== undefined || !event.changedTouches.length) return;
    const delta = event.changedTouches[0].clientX - start.x;
    if (Math.abs(delta) > 48) {
      setLightboxIndex((current) => current === null ? null : (current + (delta < 0 ? 1 : -1) + images.length) % images.length);
      setLightboxZoomed(false);
    } else if (lightboxIndex !== null && event.target instanceof Element && event.target.closest(`.${styles.lightboxImage}`)) {
      const now = Date.now();
      if (now - lastLightboxTap.current < 320) {
        setLightboxZoomed((current) => !current);
        lastLightboxTap.current = 0;
      } else {
        lastLightboxTap.current = now;
      }
    }
    touchStart.current = null;
  };
  const trapLightboxFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
    if (controls.length === 0) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    const activeIndex = controls.findIndex((control) => control === document.activeElement);
    if (activeIndex === -1) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && activeIndex === 0) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && activeIndex === controls.length - 1) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={styles.screensContent}>
      {!phoneOnly && (hasManyScreens || (mobileLayout && hasDesktopAndMobile)) && (
        <div className={styles.screensSegments} role="group" aria-label="Filter screenshots">
          {(mobileLayout ? ["desktop", "mobile"] as const : ["all", "desktop", "mobile"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={screenFilter === filter}
              onClick={() => setScreenFilter(filter)}
            >
              {filter === "all" ? "All" : filter === "desktop" ? "Desktop" : "Mobile"}
            </button>
          ))}
        </div>
      )}
      <div
        ref={stageRef}
        className={styles.screensStage}
        data-mobile-layout={mobileLayout}
        data-phone-carousel={phoneOnly}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {layouts.map((layout, index) => {
          const entry = measuredEntries[index];
          return (
            <ScreenFrame
              key={`${entry.screenshot.src || entry.screenshot.device}-${index}`}
              project={project}
              entry={entry}
              screenshots={images}
              layout={layout}
              priority={index === 0}
              onOpen={openLightbox}
              onMissingChange={reportMissing}
              onDimensionsChange={reportDimensions}
            />
          );
        })}
      </div>
      {hasMissingImage && <p className={styles.screensComingSoon}>Screenshots coming soon</p>}
      {hasManyScreens && !phoneOnly && (
        <div className={styles.screensThumbnails} aria-label="Screenshot thumbnails">
          {filteredImages.map(({ screenshot, index }) => (
            <ScreenThumbnail
              key={`${screenshot.src}-${index}`}
              project={project}
              screenshot={screenshot}
              screenshots={images}
              index={index}
              selected={selectedScreen?.index === index}
              onSelect={() => setSelectedIndex(index)}
            />
          ))}
        </div>
      )}
      {lightboxIndex !== null && images[lightboxIndex] && (
        <div
          className={styles.lightbox}
          data-modal-lightbox
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} screenshots`}
          tabIndex={-1}
          onKeyDown={trapLightboxFocus}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button
            ref={lightboxCloseRef}
            type="button"
            className={styles.lightboxClose}
            onClick={closeLightbox}
            aria-label="Close screenshot"
          >
            <X size={20} aria-hidden="true" />
          </button>
          {images.length > 1 && (
            <button
              type="button"
              className={styles.lightboxPrevious}
              onClick={() => {
                setLightboxIndex((lightboxIndex + images.length - 1) % images.length);
                setLightboxZoomed(false);
              }}
              aria-label="Previous screenshot"
            >
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
          )}
          <div className={styles.lightboxImage}>
            {lightboxStatus !== "loaded" && (
              <PreviewSkeleton
                title={project.title}
                variant={images[lightboxIndex].device === "desktop" ? "desktop" : "phone"}
              />
            )}
            <img
              ref={lightboxImageRef}
              src={images[lightboxIndex].src}
              alt={`${project.title} ${images[lightboxIndex].device} screenshot`}
              data-device={images[lightboxIndex].device}
              data-zoomed={lightboxZoomed}
              width={images[lightboxIndex].width || (images[lightboxIndex].device === "desktop" ? 1600 : 900)}
              height={images[lightboxIndex].height || (images[lightboxIndex].device === "desktop" ? 1000 : 1950)}
              sizes="90vw"
              loading="eager"
              fetchPriority="high"
              data-loaded={lightboxStatus === "loaded"}
              onLoad={(event) => markLightboxLoaded(images[lightboxIndex].src, event.currentTarget)}
              onError={() => {
                const src = images[lightboxIndex].src;
                console.error(`Project screenshot could not be loaded: ${src}`);
                setLightboxImageState({ src, status: "missing" });
              }}
              onDoubleClick={() => setLightboxZoomed((current) => !current)}
              style={{ touchAction: "pan-x pan-y pinch-zoom" }}
            />
            {lightboxStatus === "missing" && <span className={styles.screensComingSoon}>Screenshots coming soon</span>}
          </div>
          {images.length > 1 && (
            <button
              type="button"
              className={styles.lightboxNext}
              onClick={() => {
                setLightboxIndex((lightboxIndex + 1) % images.length);
                setLightboxZoomed(false);
              }}
              aria-label="Next screenshot"
            >
              <ArrowRight size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProjectsShowcase() {
  const reducedMotion = useReducedMotion() ?? false;
  const { allowBackgroundPrefetch } = useIntro();
  const [motionTokens, setMotionTokens] = useState(readMotionTokens);
  const [active, setActive] = useState(0);
  const [detailIndex, setDetailIndex] = useState<number | null>(null);
  const [modalTab, setModalTab] = useState<ModalTab>("interactive");
  const detailDialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const detailTriggerRef = useRef<HTMLElement | null>(null);
  const historyEntryRef = useRef(false);
  const headerTouchRef = useRef<{ x: number; y: number } | null>(null);
  const bodyTouchRef = useRef<{ y: number; scrollTop: number } | null>(null);
  const [isMobileSheet, setIsMobileSheet] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const motionDisabled = reducedMotion || motionTokens.motionScale === 0;
  const detailProject = detailIndex === null ? null : projects[detailIndex];
  const DetailPreview = detailProject?.Preview;

  useEffect(() => {
    if (!allowBackgroundPrefetch) return undefined;
    const prioritized = new Set(PROJECT_SCREENSHOT_SOURCES.slice(active, active + 3).flat());
    prioritized.forEach((src) => prefetchProjectScreenshot(src, true));
    return undefined;
  }, [active, allowBackgroundPrefetch]);

  useEffect(() => {
    if (!allowBackgroundPrefetch) return undefined;
    const initiallyPrioritized = new Set(PROJECT_SCREENSHOT_SOURCES.slice(0, 3).flat());
    const prefetchRemaining = async () => {
      const remaining = PROJECT_SCREENSHOT_SOURCES
        .map((sources) => sources.filter((src) => !initiallyPrioritized.has(src)))
        .filter((sources) => sources.length > 0);
      let nextProject = 0;
      const worker = async () => {
        while (nextProject < remaining.length) {
          const sources = remaining[nextProject];
          nextProject += 1;
          await Promise.all(sources.map((src) => prefetchProjectScreenshot(src, false)));
        }
      };
      await Promise.all(Array.from({ length: Math.min(3, remaining.length) }, () => worker()));
    };
    type IdleWindow = Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    const idleWindow = window as IdleWindow;
    if (idleWindow.requestIdleCallback) {
      const handle = idleWindow.requestIdleCallback(prefetchRemaining, { timeout: 2000 });
      return () => idleWindow.cancelIdleCallback?.(handle);
    }

    const handle = window.setTimeout(prefetchRemaining, 500);
    return () => window.clearTimeout(handle);
  }, [allowBackgroundPrefetch]);

  useEffect(() => {
    const observer = new MutationObserver(() => setMotionTokens(readMotionTokens()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileSheet(mediaQuery.matches);
    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  const openProject = useCallback((index: number) => {
    if (document.activeElement instanceof HTMLElement) detailTriggerRef.current = document.activeElement;
    if (isMobileSheet && !historyEntryRef.current) {
      const project = projects[index];
      window.history.pushState({ ...window.history.state, caseFileProjectModal: true }, "", `#${project.id}`);
      historyEntryRef.current = true;
    }
    setActive(index);
    setDetailIndex(index);
  }, [isMobileSheet]);

  useEffect(() => {
    const handleAboutProjectRequest = (event: Event) => {
      const request = event as CustomEvent<{ projectId?: string }>;
      const projectId = request.detail?.projectId;
      if (!projectId) throw new Error("About project requests must include a projectId.");
      const projectIndex = projects.findIndex((project) => project.id === projectId);
      if (projectIndex < 0) throw new Error(`Unknown About project: ${projectId}`);
      openProject(projectIndex);
    };

    window.addEventListener(PROJECT_MODAL_OPEN_EVENT, handleAboutProjectRequest);
    return () => window.removeEventListener(PROJECT_MODAL_OPEN_EVENT, handleAboutProjectRequest);
  }, [openProject]);

  const closeProject = () => {
    setDetailIndex(null);
    if (historyEntryRef.current) {
      historyEntryRef.current = false;
      window.history.back();
    }
    window.requestAnimationFrame(() => detailTriggerRef.current?.focus());
  };

  const navigateProject = (offset: number) => {
    if (detailIndex === null) return;
    const nextIndex = (detailIndex + offset + projects.length) % projects.length;
    if (historyEntryRef.current) {
      window.history.replaceState({ ...window.history.state, caseFileProjectModal: true }, "", `#${projects[nextIndex].id}`);
    }
    setDetailIndex(nextIndex);
  };

  useEffect(() => setModalTab("interactive"), [detailIndex]);

  useEffect(() => {
    if (detailIndex === null) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (detailDialogRef.current?.querySelector("[data-modal-lightbox]")) return;
        event.preventDefault();
        closeProject();
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (event.target instanceof HTMLElement && event.target.closest('[role="tablist"]')) return;
        event.preventDefault();
        navigateProject(event.key === "ArrowRight" ? 1 : -1);
        return;
      }
      if (event.key !== "Tab" || !detailDialogRef.current) return;
      const focusable = Array.from(
        detailDialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) {
        event.preventDefault();
        detailDialogRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === detailDialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onPopState = () => {
      if (!historyEntryRef.current) return;
      historyEntryRef.current = false;
      setDetailIndex(null);
      window.requestAnimationFrame(() => detailTriggerRef.current?.focus());
    };
    const frame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", onPopState);
    };
  }, [detailIndex]);

  useEffect(() => {
    if (detailIndex === null) return undefined;
    const scrollY = window.scrollY;
    const bodyStyle = document.body.style;
    const previous = {
      position: bodyStyle.position,
      top: bodyStyle.top,
      width: bodyStyle.width,
      overflow: bodyStyle.overflow,
    };
    bodyStyle.position = "fixed";
    bodyStyle.top = `-${scrollY}px`;
    bodyStyle.width = "100%";
    bodyStyle.overflow = "hidden";
    document.body.dataset.projectModalOpen = "true";
    return () => {
      bodyStyle.position = previous.position;
      bodyStyle.top = previous.top;
      bodyStyle.width = previous.width;
      bodyStyle.overflow = previous.overflow;
      delete document.body.dataset.projectModalOpen;
      window.scrollTo(0, scrollY);
    };
  }, [detailIndex === null]);

  const onHeaderTouchStart = (event: ReactTouchEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const touch = event.touches[0];
    headerTouchRef.current = { x: touch.clientX, y: touch.clientY };
  };
  const onHeaderTouchEnd = (event: ReactTouchEvent<HTMLElement>) => {
    const start = headerTouchRef.current;
    headerTouchRef.current = null;
    if (!start || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (deltaY > 80 && Math.abs(deltaY) > Math.abs(deltaX)) closeProject();
    else if (Math.abs(deltaX) > 56 && Math.abs(deltaX) > Math.abs(deltaY)) navigateProject(deltaX < 0 ? 1 : -1);
  };
  const onBodyTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button, a")) {
      bodyTouchRef.current = null;
      return;
    }
    bodyTouchRef.current = { y: event.touches[0].clientY, scrollTop: event.currentTarget.scrollTop };
  };
  const onBodyTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const start = bodyTouchRef.current;
    bodyTouchRef.current = null;
    if (!start || start.scrollTop > 0 || !event.changedTouches.length) return;
    if (event.changedTouches[0].clientY - start.y > 88) closeProject();
  };

  const onTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    event.stopPropagation();
    const currentIndex = MODAL_TABS.indexOf(modalTab);
    const nextIndex = (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + MODAL_TABS.length) % MODAL_TABS.length;
    const nextTab = MODAL_TABS[nextIndex];
    setModalTab(nextTab);
    window.requestAnimationFrame(() => document.getElementById(`project-tab-${nextTab}`)?.focus());
  };

  return (
    <>
      <CaseFileDesktop
        projects={projects}
        activeIndex={active}
        motionDisabled={motionDisabled}
        motionTokens={motionTokens}
        onActiveChange={setActive}
        onOpenProject={openProject}
      />

      {createPortal(
        <AnimatePresence initial={false}>
          {detailProject && DetailPreview && (
            <motion.div
              key={detailProject.id}
              className={styles.modalBackdrop}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: motionDisabled ? 0 : motionTokens.fastSeconds }}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) closeProject();
              }}
            >
              <motion.section
                ref={detailDialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="selected-project-detail-title"
                tabIndex={-1}
                initial={motionDisabled ? { opacity: 0 } : isMobileSheet ? { opacity: 1, y: "100%" } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={motionDisabled ? { opacity: 0 } : isMobileSheet ? { y: "100%" } : { opacity: 0, y: 10 }}
                transition={{ duration: motionDisabled ? 0 : isMobileSheet ? motionTokens.slowSeconds : motionTokens.mainSeconds, ease: motionTokens.ease }}
                className={styles.modalPanel}
              >
                <header
                  className={styles.modalHeader}
                  onTouchStart={onHeaderTouchStart}
                  onTouchEnd={onHeaderTouchEnd}
                >
                  <span className={styles.sheetHandle} aria-hidden="true" />
                  <div className={styles.modalHeading}>
                    <p>{detailProject.category}</p>
                    <h3 id="selected-project-detail-title">{detailProject.title}</h3>
                  </div>
                  <div className={styles.modalControls}>
                    <button type="button" onClick={() => navigateProject(-1)} aria-label="Previous project">
                      <ArrowLeft size={16} aria-hidden="true" />
                    </button>
                    <span>{String((detailIndex ?? 0) + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
                    <button type="button" onClick={() => navigateProject(1)} aria-label="Next project">
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                    <button ref={closeButtonRef} type="button" onClick={closeProject} aria-label="Close project details">
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>
                </header>
                <div className={styles.modalTabs} role="tablist" aria-label="Project details" onKeyDown={onTabKeyDown}>
                  {MODAL_TABS.map((tab) => (
                    <button
                      className={styles.modalTab}
                      id={`project-tab-${tab}`}
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={modalTab === tab}
                      aria-controls="project-tabpanel"
                      tabIndex={modalTab === tab ? 0 : -1}
                      onClick={() => setModalTab(tab)}
                    >
                      {tab === "interactive" ? "Interactive" : "Screens"}
                      {modalTab === tab && <motion.span layoutId="project-modal-tab-indicator" />}
                    </button>
                  ))}
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={detailProject.id}
                    className={styles.modalBody}
                    data-modal-tab={modalTab}
                    onTouchStart={onBodyTouchStart}
                    onTouchEnd={onBodyTouchEnd}
                    initial={motionDisabled ? false : { opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={motionDisabled ? { opacity: 0 } : { opacity: 0, x: -12 }}
                    transition={{ duration: motionDisabled ? 0 : motionTokens.mainSeconds, ease: motionTokens.ease }}
                  >
                    <div className={styles.tabContent} id="project-tabpanel" role="tabpanel" aria-labelledby={`project-tab-${modalTab}`} tabIndex={0}>
                      {modalTab === "interactive" && (
                        <InteractivePreview
                          Preview={DetailPreview}
                          fitToFrame={detailProject.id === "ai-construction-agent" && window.matchMedia("(min-width: 1024px)").matches}
                        />
                      )}
                      {modalTab === "screens" && <ProjectScreens project={detailProject} />}
                    </div>
                    <div
                      className={styles.modalFooter}
                      data-has-actions="true"
                    >
                      <div className={styles.modalActions}>
                        <a data-action="github" href={detailProject.githubUrl} target="_blank" rel="noopener noreferrer">
                          <GitBranch size={14} aria-hidden="true" /> GitHub
                        </a>
                        <a data-action="live" href={detailProject.liveUrl} target="_blank" rel="noopener noreferrer">
                          Live project <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
