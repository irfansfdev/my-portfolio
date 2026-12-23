import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type SyntheticEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { getScreenshotAspect, warnAspectMismatch } from "../utils/screenshotAspect";
import { decodeProjectScreenshot, isProjectScreenshotLoaded } from "../utils/projectScreenshots";
import type { ProjectEntry, ProjectScreenshot } from "./Projects";
import styles from "./ProjectDevices.module.css";

type ImageStatus = "checking" | "loading" | "loaded" | "missing";
type DeviceLayout = {
  desktopWidth: number;
  desktopHeight: number;
  screenHeight: number;
  phoneWidth: number;
  phoneHeight: number;
  phoneLeft: number;
  phoneTop: number;
  groupWidth: number;
  groupHeight: number;
};
type PhonePairLayout = {
  groupWidth: number;
  groupHeight: number;
  phones: { width: number; height: number; left: number; top: number }[];
};
type StageSize = { width: number; height: number };
type DeviceKind = "desktop" | "mobile";

const CHROME_HEIGHT = 40;
const FRAME_BORDER = 1;
const PHONE_SIDE_BEZEL = 4;
const PHONE_TOP_BEZEL_RATIO = 0.04;
const PHONE_BOTTOM_BEZEL = 4;
const DESKTOP_PHONE_OVERLAP_RATIO = 0.18;
const DESKTOP_PHONE_HEIGHT_RATIO = 0.78;
const DESKTOP_PHONE_BOTTOM_OFFSET = 16;
const CARD_PHONE_WIDTH_RATIO = 0.26;
const CARD_PHONE_BOTTOM_OFFSET = 24;
const PHONE_PAIR_SECOND_SCALE = 0.92;
const PHONE_PAIR_SECOND_OFFSET = 0.08;

function phoneScreenHeight(phoneHeight: number) {
  const contentHeight = phoneHeight - FRAME_BORDER * 2;
  return contentHeight - phoneHeight * PHONE_TOP_BEZEL_RATIO - PHONE_BOTTOM_BEZEL;
}

function phoneFrameWidth(phoneHeight: number, screenAspect: number) {
  return phoneScreenHeight(phoneHeight) * screenAspect + 2 * (FRAME_BORDER + PHONE_SIDE_BEZEL);
}

function phoneFrameHeight(phoneWidth: number, screenAspect: number) {
  const screenWidth = phoneWidth - 2 * (FRAME_BORDER + PHONE_SIDE_BEZEL);
  const screenHeight = screenWidth / screenAspect;
  return (screenHeight + PHONE_BOTTOM_BEZEL + 2 * FRAME_BORDER) / (1 - PHONE_TOP_BEZEL_RATIO);
}

function createPhonePairLayout(
  stage: StageSize,
  aspects: [number, number],
  gap: number,
  maxHeight: number,
): PhonePairLayout | null {
  if (stage.width <= 0 || maxHeight <= 0) return null;
  const fitAtHeight = (height: number): PhonePairLayout => {
    const secondHeight = height * PHONE_PAIR_SECOND_SCALE;
    const firstWidth = phoneFrameWidth(height, aspects[0]);
    const secondWidth = phoneFrameWidth(secondHeight, aspects[1]);
    return {
      groupWidth: firstWidth + gap + secondWidth,
      groupHeight: height,
      phones: [
        { width: firstWidth, height, left: 0, top: 0 },
        {
          width: secondWidth,
          height: secondHeight,
          left: firstWidth + gap,
          top: height * PHONE_PAIR_SECOND_OFFSET,
        },
      ],
    };
  };

  let low = 0;
  let high = maxHeight;
  for (let iteration = 0; iteration < 40; iteration += 1) {
    const middle = (low + high) / 2;
    if (fitAtHeight(middle).groupWidth <= stage.width) low = middle;
    else high = middle;
  }
  return low > 0 ? fitAtHeight(low) : null;
}

function createDesktopLayout(stage: StageSize, desktopAspect: number, phoneAspect: number): DeviceLayout | null {
  const availableWidth = Math.max(0, stage.width);
  const availableHeight = Math.max(0, stage.height);
  const maxScreenWidth = Math.min(
    availableWidth - FRAME_BORDER * 2,
    (availableHeight - DESKTOP_PHONE_BOTTOM_OFFSET - CHROME_HEIGHT - FRAME_BORDER * 2) * desktopAspect,
  );
  if (maxScreenWidth <= 0) return null;

  const fits = (screenWidth: number) => {
    const desktopWidth = screenWidth + FRAME_BORDER * 2;
    const screenHeight = screenWidth / desktopAspect;
    const desktopHeight = screenHeight + CHROME_HEIGHT + FRAME_BORDER * 2;
    const phoneHeight = desktopHeight * DESKTOP_PHONE_HEIGHT_RATIO;
    const phoneWidth = phoneFrameWidth(phoneHeight, phoneAspect);
    const overlap = phoneWidth * DESKTOP_PHONE_OVERLAP_RATIO;
    return {
      desktopWidth,
      desktopHeight,
      screenHeight,
      phoneWidth,
      phoneHeight,
      phoneLeft: desktopWidth - overlap,
      phoneTop: desktopHeight + DESKTOP_PHONE_BOTTOM_OFFSET - phoneHeight,
      groupWidth: desktopWidth + phoneWidth - overlap,
      groupHeight: desktopHeight + DESKTOP_PHONE_BOTTOM_OFFSET,
    };
  };

  let low = 0;
  let high = maxScreenWidth;
  for (let iteration = 0; iteration < 40; iteration += 1) {
    const middle = (low + high) / 2;
    const candidate = fits(middle);
    if (candidate.groupWidth <= availableWidth && candidate.groupHeight <= availableHeight) low = middle;
    else high = middle;
  }
  return low > 0 ? fits(low) : null;
}

function createCardLayout(stageWidth: number, desktopAspect: number, phoneAspect: number): DeviceLayout | null {
  const desktopWidth = Math.max(0, stageWidth);
  const screenWidth = desktopWidth - FRAME_BORDER * 2;
  if (screenWidth <= 0) return null;

  const screenHeight = screenWidth / desktopAspect;
  const desktopHeight = screenHeight + CHROME_HEIGHT + FRAME_BORDER * 2;
  const phoneWidth = desktopWidth * CARD_PHONE_WIDTH_RATIO;
  const phoneHeight = phoneFrameHeight(phoneWidth, phoneAspect);
  return {
    desktopWidth,
    desktopHeight,
    screenHeight,
    phoneWidth,
    phoneHeight,
    phoneLeft: desktopWidth - phoneWidth,
    phoneTop: desktopHeight + CARD_PHONE_BOTTOM_OFFSET - phoneHeight,
    groupWidth: desktopWidth,
    groupHeight: desktopHeight + CARD_PHONE_BOTTOM_OFFSET,
  };
}

function useProjectImage(src: string) {
  const imageRef = useRef<HTMLImageElement>(null);
  const initialStatus: ImageStatus = !src ? "missing" : isProjectScreenshotLoaded(src) ? "loaded" : "loading";
  const [image, setImage] = useState<{ src: string; status: ImageStatus }>({ src, status: initialStatus });
  const status = image.src === src
    ? image.status
    : !src
      ? "missing"
      : isProjectScreenshotLoaded(src)
        ? "loaded"
        : "loading";

  const markLoaded = (element: HTMLImageElement) => {
    void decodeProjectScreenshot(src, element).then((decoded) => {
      if (!decoded) return;
      setImage((current) => current.src === src ? { src, status: "loaded" } : current);
    }).catch((error: unknown) => {
      console.error(`Project screenshot could not be decoded: ${src}`, error);
      setImage((current) => current.src === src ? { src, status: "missing" } : current);
    });
  };

  useEffect(() => {
    setImage({ src, status: !src ? "missing" : isProjectScreenshotLoaded(src) ? "loaded" : "loading" });
    const element = imageRef.current;
    if (element?.complete && element.naturalWidth > 0) markLoaded(element);
  }, [src]);

  return {
    status,
    ref: imageRef,
    onLoad: (element: HTMLImageElement) => markLoaded(element),
    onError: () => {
      console.error(`Project screenshot could not be loaded: ${src}`);
      setImage((current) => current.src === src ? { src, status: "missing" } : current);
    },
  };
}

function readMotionValue(name: string) {
  const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  if (!Number.isFinite(value)) throw new Error(`Missing or invalid theme token: ${name}`);
  return value;
}

function asScreenshot(
  value: ProjectScreenshot | string | undefined,
  fallbackSrc: string,
  device: DeviceKind,
): ProjectScreenshot {
  if (typeof value === "string") return { src: value, width: 0, height: 0, device };
  return value ?? { src: fallbackSrc, width: 0, height: 0, device };
}

export function PreviewSkeleton({
  title,
  variant,
  loaded = false,
}: {
  title: string;
  variant: "desktop" | "phone";
  loaded?: boolean;
}) {
  const cardCount = variant === "desktop" ? 3 : 2;

  return (
    <div
      className={`${styles.skeleton} ${variant === "phone" ? styles.skeletonPhone : ""}`}
      data-variant={variant}
      data-loaded={loaded}
      aria-hidden={loaded}
      role={loaded ? undefined : "img"}
      aria-label={loaded ? undefined : `${title} ${variant} preview unavailable`}
    >
      <div className={styles.skeletonNav} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className={styles.skeletonHero} aria-hidden="true">
        <i />
        <i />
      </div>
      <div className={styles.skeletonCards} aria-hidden="true">
        {Array.from({ length: cardCount }, (_, index) => <i key={index} />)}
      </div>
      <span className={styles.skeletonLabel}>Preview</span>
    </div>
  );
}

export default function ProjectDevices({
  project,
  priority = false,
  enabled = true,
  desktopLayoutId,
  scrollOnHover = false,
  onOpen,
}: {
  project: Pick<ProjectEntry, "id" | "title" | "type" | "images" | "screens" | "previewImage">;
  priority?: boolean;
  enabled?: boolean;
  desktopLayoutId?: string;
  scrollOnHover?: boolean;
  onOpen?: () => void;
}) {
  const reducedMotion = useReducedMotion() ?? false;
  const motionDisabled = reducedMotion || readMotionValue("--motion-scale") === 0;
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<StageSize>({ width: 0, height: 0 });
  const [cardLayout, setCardLayout] = useState(false);
  const [naturalSizes, setNaturalSizes] = useState<Record<string, { width: number; height: number }>>({});
  const phoneOnly = project.type === "Mobile app" || project.type === "Mobile app (FYP)";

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
    const query = window.matchMedia("(max-width: 1023px)");
    const update = () => setCardLayout(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const desktopScreenshot = asScreenshot(
    project.images?.desktop,
    project.previewImage ?? `/projects/${project.id}/desktop.webp`,
    "desktop",
  );
  const phoneScreenshot = asScreenshot(
    project.images?.mobile,
    `/projects/${project.id}/mobile.webp`,
    "mobile",
  );
  const listedMobileScreens = (project.screens ?? []).filter((screenshot) => screenshot.device === "mobile");
  const configuredMobileScreen = project.images?.mobile
    ? asScreenshot(project.images.mobile, "", "mobile")
    : undefined;
  const phoneOnlyScreens = configuredMobileScreen
    ? [
        configuredMobileScreen,
        ...listedMobileScreens.filter((screenshot) => screenshot.src !== configuredMobileScreen.src),
      ].slice(0, 2)
    : listedMobileScreens.slice(0, 2);
  const phoneOnlyFirst = phoneOnlyScreens[0] ?? { src: "", width: 900, height: 1950, device: "mobile" as const };
  const phoneOnlySecond = phoneOnlyScreens[1] ?? { src: "", width: 900, height: 1950, device: "mobile" as const };
  const activePhoneScreenshot = phoneOnly ? phoneOnlyFirst : phoneScreenshot;
  const desktopImage = useProjectImage(desktopScreenshot.src);
  const phoneImage = useProjectImage(activePhoneScreenshot.src);
  const secondPhoneImage = useProjectImage(phoneOnlySecond.src);

  const desktopDimensions = desktopScreenshot.width > 0 && desktopScreenshot.height > 0
    ? desktopScreenshot
    : naturalSizes[desktopScreenshot.src] ?? { width: 1600, height: 1000 };
  const phoneDimensions = phoneScreenshot.width > 0 && phoneScreenshot.height > 0
    ? phoneScreenshot
    : naturalSizes[phoneScreenshot.src] ?? { width: 900, height: 1950 };
  const firstPhoneDimensions = activePhoneScreenshot.width > 0 && activePhoneScreenshot.height > 0
    ? activePhoneScreenshot
    : naturalSizes[activePhoneScreenshot.src] ?? { width: 900, height: 1950 };
  const secondPhoneDimensions = phoneOnlySecond.width > 0 && phoneOnlySecond.height > 0
    ? phoneOnlySecond
    : naturalSizes[phoneOnlySecond.src] ?? { width: 900, height: 1950 };
  const desktopRawAspect = desktopDimensions.width / desktopDimensions.height;
  const desktopAspect = getScreenshotAspect(desktopDimensions.width, desktopDimensions.height, "desktop");
  const phoneAspect = getScreenshotAspect(phoneDimensions.width, phoneDimensions.height, "mobile");
  const firstPhoneAspect = getScreenshotAspect(firstPhoneDimensions.width, firstPhoneDimensions.height, "mobile");
  const secondPhoneAspect = getScreenshotAspect(secondPhoneDimensions.width, secondPhoneDimensions.height, "mobile");
  if (!phoneOnly) warnAspectMismatch(desktopScreenshot.src, desktopDimensions.width, desktopDimensions.height, desktopAspect);
  warnAspectMismatch(activePhoneScreenshot.src, firstPhoneDimensions.width, firstPhoneDimensions.height, firstPhoneAspect);
  if (phoneOnly) {
    warnAspectMismatch(phoneOnlySecond.src, secondPhoneDimensions.width, secondPhoneDimensions.height, secondPhoneAspect);
  }
  const useCardLayout = Boolean(onOpen && cardLayout);
  const desktopLayout = useCardLayout
    ? createCardLayout(stageSize.width, desktopAspect, phoneAspect)
    : createDesktopLayout(stageSize, desktopAspect, phoneAspect);
  const phonePairHeight = useCardLayout && stageSize.width > 0
    ? phoneFrameHeight(stageSize.width * 0.38, firstPhoneAspect)
    : stageSize.height;
  const phonePairLayout = phoneOnly
    ? createPhonePairLayout(
        stageSize,
        [firstPhoneAspect, secondPhoneAspect],
        readMotionValue("--s2"),
        phonePairHeight,
      )
    : null;
  const layout = phoneOnly ? null : desktopLayout;
  const groupLayout = phoneOnly ? phonePairLayout : layout;

  const recordNaturalSize = (
    screenshot: ProjectScreenshot,
    event: SyntheticEvent<HTMLImageElement>,
  ) => {
    if (screenshot.width > 0 && screenshot.height > 0) return;
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth <= 0 || naturalHeight <= 0) return;
    setNaturalSizes((current) => {
      const previous = current[screenshot.src];
      return previous?.width === naturalWidth && previous.height === naturalHeight
        ? current
        : { ...current, [screenshot.src]: { width: naturalWidth, height: naturalHeight } };
    });
  };

  const handleDeviceKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onOpen || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    onOpen();
  };

  const groupStyle: CSSProperties = groupLayout
    ? { width: groupLayout.groupWidth, height: groupLayout.groupHeight }
    : {};
  const desktopStyle: CSSProperties = layout
    ? { width: layout.desktopWidth, height: layout.desktopHeight }
    : {};
  const phoneStyle: CSSProperties = layout
    ? {
        width: layout.phoneWidth,
        height: layout.phoneHeight,
        left: layout.phoneLeft,
        top: layout.phoneTop,
      }
    : {};
  const phonePairFrames = phonePairLayout?.phones.map((phone) => ({
    height: phone.height,
    style: {
      width: phone.width,
      height: phone.height,
      left: phone.left,
      top: phone.top,
    } satisfies CSSProperties,
  })) ?? [];

  const renderPhone = (
    screenshot: ProjectScreenshot,
    image: ReturnType<typeof useProjectImage>,
    dimensions: { width: number; height: number },
    aspect: number,
    frameHeight: number,
    label: string,
  ) => (
    <div
      className={styles.phoneDevice}
      style={{ gridTemplateRows: `${frameHeight * PHONE_TOP_BEZEL_RATIO}px minmax(0, 1fr) ${PHONE_BOTTOM_BEZEL}px` }}
    >
      <span className={styles.phoneIsland} aria-hidden="true" />
      <div className={styles.phoneScreen} style={{ aspectRatio: aspect }}>
        <PreviewSkeleton title={project.title} variant="phone" loaded={image.status === "loaded"} />
        {screenshot.src && (
          <img
            key={screenshot.src}
            ref={image.ref}
            className={`${styles.screenshot} ${image.status === "loaded" ? styles.loaded : ""}`}
            src={screenshot.src}
            alt={`${project.title} ${label} screenshot`}
            width={dimensions.width}
            height={dimensions.height}
            sizes="(max-width: 639px) 38vw, 200px"
            loading={priority || enabled ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "low"}
            decoding="async"
            onLoad={(event) => {
              recordNaturalSize(screenshot, event);
              image.onLoad(event.currentTarget);
            }}
            onError={image.onError}
          />
        )}
      </div>
      <span className={styles.phoneBottomBezel} aria-hidden="true" />
    </div>
  );

  return (
    <div
      ref={stageRef}
      className={styles.devices}
      data-motion-disabled={motionDisabled}
      data-scroll-on-hover={scrollOnHover}
      data-card-layout={useCardLayout}
      data-presentation={onOpen ? "card" : "modal"}
    >
      {groupLayout && (
        <div className={styles.deviceGroup} style={groupStyle} data-phone-only={phoneOnly}>
          {phoneOnly ? (
            phonePairFrames.map(({ style, height }, index) => (
              <div
                className={styles.phoneOverlay}
                style={style}
                key={`phone-${index}`}
                data-cursor-action={onOpen ? "open" : undefined}
                role={onOpen ? "button" : undefined}
                tabIndex={onOpen ? 0 : undefined}
                aria-label={onOpen ? `Open ${project.title} case study` : undefined}
                onClick={onOpen}
                onKeyDown={handleDeviceKeyDown}
              >
                {renderPhone(
                  index === 0 ? phoneOnlyFirst : phoneOnlySecond,
                  index === 0 ? phoneImage : secondPhoneImage,
                  index === 0 ? firstPhoneDimensions : secondPhoneDimensions,
                  index === 0 ? firstPhoneAspect : secondPhoneAspect,
                  height,
                  "mobile",
                )}
              </div>
            ))
          ) : layout ? (
          <div
            className={styles.desktopDevice}
            style={desktopStyle}
            data-layout-id={desktopLayoutId}
            data-openable={Boolean(onOpen)}
            data-cursor-action={onOpen ? "open" : undefined}
            role={onOpen ? "button" : undefined}
            tabIndex={onOpen ? 0 : undefined}
            aria-label={onOpen ? `Open ${project.title} case study` : undefined}
            onClick={(event) => {
              if (!onOpen) return;
              if (window.matchMedia("(pointer: coarse)").matches) event.currentTarget.focus();
              onOpen();
            }}
            onKeyDown={handleDeviceKeyDown}
          >
            <div className={styles.browserBar}>
              <span className={styles.browserDots} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className={styles.address}>{project.title}</span>
            </div>
            <div
              className={styles.desktopScreen}
              data-long-screenshot={desktopRawAspect < 1.2}
              style={{ aspectRatio: desktopAspect }}
            >
              <PreviewSkeleton title={project.title} variant="desktop" loaded={desktopImage.status === "loaded"} />
              {desktopScreenshot.src && (
                <img
                  key={desktopScreenshot.src}
                  ref={desktopImage.ref}
                  className={`${styles.screenshot} ${desktopImage.status === "loaded" ? styles.loaded : ""}`}
                  src={desktopScreenshot.src}
                  alt={`${project.title} desktop screenshot`}
                  width={desktopDimensions.width}
                  height={desktopDimensions.height}
                  sizes="(max-width: 639px) 100vw, (max-width: 1023px) 80vw, 600px"
                  loading={priority || enabled ? "eager" : "lazy"}
                  fetchPriority={priority ? "high" : "low"}
                  decoding="async"
                  onLoad={(event) => {
                    recordNaturalSize(desktopScreenshot, event);
                    desktopImage.onLoad(event.currentTarget);
                  }}
                  onError={desktopImage.onError}
                />
              )}
            </div>
            <div className={styles.phoneOverlay} style={phoneStyle}>
              {renderPhone(phoneScreenshot, phoneImage, phoneDimensions, phoneAspect, layout.phoneHeight, "mobile")}
            </div>
          </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
