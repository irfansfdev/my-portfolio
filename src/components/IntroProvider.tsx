import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { createPortal } from "react-dom";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { introProfile } from "../data/profile";
import NoiseOverlay from "./NoiseOverlay";
import { projects } from "./Projects";
import { prefetchProjectScreenshot } from "../utils/projectScreenshots";

type IntroPhase = "loading" | "hold" | "meta-exit" | "reveal" | "reduced-fade" | "done";
type IntroStages = { fonts: boolean; hydration: boolean };
type EasingTuple = [number, number, number, number];
type OdometerStackStyle = CSSProperties & { "--digit": number };

type IntroTokens = {
  baseMs: number;
  letterMs: number;
  labelMs: number;
  rulerMs: number;
  digitMs: number;
  staggerMs: number;
  rowStaggerMs: number;
  holdMs: number;
  metaExitMs: number;
  flipMs: number;
  revealMs: number;
  clockTickMs: number;
  skipDelayMs: number;
  minimumMs: number;
  capMs: number;
  reducedFadeMs: number;
  motionScale: number;
  easeMain: EasingTuple;
  easeExpo: EasingTuple;
};

type IntroContextValue = {
  introDone: boolean;
  heroCanAnimate: boolean;
  heroNameVisible: boolean;
  allowBackgroundPrefetch: boolean;
};

const IntroContext = createContext<IntroContextValue>({
  introDone: true,
  heroCanAnimate: true,
  heroNameVisible: true,
  allowBackgroundPrefetch: true,
});

const projectImages = projects.map((project) => {
  const sources = new Set((project.screens ?? []).map((screenshot) => screenshot.src).filter(Boolean));
  for (const screenshot of Object.values(project.images ?? {})) {
    if (typeof screenshot === "string") sources.add(screenshot);
    else if (screenshot?.src) sources.add(screenshot.src);
  }
  return Array.from(sources);
});

function readMilliseconds(style: CSSStyleDeclaration, token: string) {
  const value = style.getPropertyValue(token).trim();
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount)) throw new Error(`Missing or invalid theme token: ${token}`);
  if (value.endsWith("ms")) return amount;
  if (value.endsWith("s")) return amount * 1000;
  throw new Error(`Theme token ${token} must use a time unit.`);
}

function readEasing(style: CSSStyleDeclaration, token: string): EasingTuple {
  const match = style.getPropertyValue(token).match(/cubic-bezier\(([^)]+)\)/);
  const points = match?.[1].split(",").map((point) => Number.parseFloat(point.trim()));
  if (!points || points.length !== 4 || points.some((point) => !Number.isFinite(point))) {
    throw new Error(`Theme token ${token} must be a cubic-bezier value.`);
  }
  return points as EasingTuple;
}

function readIntroTokens(): IntroTokens {
  const style = getComputedStyle(document.documentElement);
  const motionScale = Number.parseFloat(style.getPropertyValue("--motion-scale"));
  if (!Number.isFinite(motionScale)) throw new Error("Missing or invalid theme token: --motion-scale");
  return {
    baseMs: readMilliseconds(style, "--dur-base"),
    letterMs: readMilliseconds(style, "--dur-intro-letter"),
    labelMs: readMilliseconds(style, "--dur-intro-label"),
    rulerMs: readMilliseconds(style, "--dur-intro-ruler"),
    digitMs: readMilliseconds(style, "--dur-intro-digit"),
    staggerMs: readMilliseconds(style, "--dur-intro-stagger"),
    rowStaggerMs: readMilliseconds(style, "--dur-intro-row-stagger"),
    holdMs: readMilliseconds(style, "--dur-intro-hold"),
    metaExitMs: readMilliseconds(style, "--dur-intro-meta-exit"),
    flipMs: readMilliseconds(style, "--dur-intro-flip"),
    revealMs: readMilliseconds(style, "--dur-intro-reveal"),
    clockTickMs: readMilliseconds(style, "--dur-intro-clock-tick"),
    skipDelayMs: readMilliseconds(style, "--dur-intro-skip-delay"),
    minimumMs: readMilliseconds(style, "--dur-intro-minimum"),
    capMs: readMilliseconds(style, "--dur-intro-cap"),
    reducedFadeMs: readMilliseconds(style, "--dur-intro-reduced-fade"),
    motionScale,
    easeMain: readEasing(style, "--ease-main"),
    easeExpo: readEasing(style, "--ease-expo-in-out"),
  };
}

function formatClock(date: Date) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: introProfile.timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  return formatter.format(date);
}

function getNameLines() {
  const parts = introProfile.fullName.trim().split(/\s+/);
  return [parts[0] ?? "", parts.slice(1).join(" ")];
}

function Odometer({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  const digits = [Math.floor(value / 100), Math.floor(value / 10) % 10, value % 10];

  return (
    <span className={`intro-odometer${reducedMotion ? " intro-odometer--static" : ""}`} aria-hidden="true">
      {digits.map((digit, place) => (
        <span className="intro-odometer-column" key={place}>
          <span className="intro-odometer-stack" style={{ "--digit": digit } as OdometerStackStyle}>
            {Array.from({ length: 10 }, (_, number) => (
              <span className="intro-odometer-digit" key={number}>{number}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

const rulerLabels = ["0", "10", "20", "30", "40", "50", "60", "70", "80", "90", "100"];
const rulerValues = Array.from({ length: 101 }, (_, value) => String(value).padStart(3, "0"));
const milestoneLabels = projects.map((_, index) => String(index + 1).padStart(2, "0"));

type RulerColors = {
  borderStrong: string;
  fgMuted: string;
  fg: string;
  accent: string;
  accentFg: string;
  fgSubtle: string;
  fontMono: string;
  radius: number;
  passed: string[];
  labelWidths: Float64Array;
  milestoneWidth: number;
  bubbleWidth: number;
  font10: string;
  font11: string;
};

function strokeRoundRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.arcTo(x + width, y, x + width, y + height, corner);
  context.arcTo(x + width, y + height, x, y + height, corner);
  context.arcTo(x, y + height, x, y, corner);
  context.arcTo(x, y, x + width, y, corner);
  context.closePath();
}

function MagnifyRuler({
  progress,
  readyProjects,
  motionDisabled,
  hidden,
  tokens,
}: {
  progress: number;
  readyProjects: boolean[];
  motionDisabled: boolean;
  hidden: boolean;
  tokens: IntroTokens;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestDrawRef = useRef<() => void>(() => undefined);
  const stateRef = useRef({ progress, readyProjects, motionDisabled, hidden });
  stateRef.current = { progress, readyProjects, motionDisabled, hidden };

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) throw new Error("The intro ruler canvas is unavailable.");

    const root = document.documentElement;
    const labelStartedAt = new Float64Array(rulerLabels.length);
    const milestoneStartedAt = new Float64Array(projects.length);
    const passedColors = Array.from({ length: 13 }, () => "");
    const labelWidths = new Float64Array(rulerLabels.length);
    labelStartedAt.fill(-1);
    milestoneStartedAt.fill(-1);
    let colors: RulerColors;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let frameId = 0;
    let disposed = false;
    let previousFrameTime = 0;
    let previousProgress = 0;
    let markerPosition = 0;
    let sweepStartedAt = -1;
    let sweepFinished = false;

    const readToken = (style: CSSStyleDeclaration, token: string) => {
      const value = style.getPropertyValue(token).trim();
      if (!value) throw new Error(`Missing intro ruler theme token: ${token}`);
      return value;
    };

    const readColors = () => {
      const style = getComputedStyle(root);
      const accent = readToken(style, "--accent");
      const fg = readToken(style, "--fg");
      const fontMono = readToken(style, "--font-mono");
      const radius = Number.parseFloat(readToken(style, "--radius-sm"));
      if (!Number.isFinite(radius)) throw new Error("Missing or invalid intro ruler radius token.");
      const probe = document.createElement("span");
      probe.style.position = "fixed";
      probe.style.visibility = "hidden";
      document.body.append(probe);
      for (let index = 0; index <= 12; index += 1) {
        const accentPercent = 100 - index / 12 * 100;
        probe.style.color = `color-mix(in srgb, ${accent} ${accentPercent}%, ${fg} ${100 - accentPercent}%)`;
        passedColors[index] = index === 0 ? accent : index === 12 ? fg : getComputedStyle(probe).color;
      }
      probe.remove();

      context.font = `10px ${fontMono}`;
      const maxLabelWidth = context.measureText("100").width;
      for (let index = 0; index < rulerLabels.length; index += 1) {
        labelWidths[index] = context.measureText(rulerLabels[index]).width;
      }
      context.font = `11px ${fontMono}`;
      const bubbleWidth = context.measureText("000").width + 12;
      const milestoneWidth = context.measureText("00").width;
      colors = {
        borderStrong: readToken(style, "--border-strong"),
        fgMuted: readToken(style, "--fg-muted"),
        fg,
        accent,
        accentFg: readToken(style, "--accent-fg"),
        fgSubtle: readToken(style, "--fg-subtle"),
        fontMono,
        radius,
        passed: passedColors,
        labelWidths,
        milestoneWidth,
        bubbleWidth: Math.max(bubbleWidth, maxLabelWidth),
        font10: `10px ${fontMono}`,
        font11: `11px ${fontMono}`,
      };
    };

    const requestDraw = () => {
      if (disposed || frameId || stateRef.current.hidden || !width || !height) return;
      frameId = window.requestAnimationFrame(draw);
    };

    const draw = (now: number) => {
      frameId = 0;
      const state = stateRef.current;
      if (disposed || state.hidden || !width || !height) return;

      const delta = previousFrameTime ? now - previousFrameTime : 0;
      previousFrameTime = now;
      const displayedProgress = Math.max(0, Math.min(100, Math.floor(state.progress)));
      if (!state.motionDisabled && displayedProgress === 100 && previousProgress < 100 && sweepStartedAt < 0) {
        sweepStartedAt = now;
      }
      previousProgress = displayedProgress;

      if (state.motionDisabled) {
        markerPosition = displayedProgress;
      } else if (sweepStartedAt < 0) {
        const amount = 1 - Math.exp(-delta / tokens.rulerMs);
        markerPosition += (displayedProgress - markerPosition) * amount;
        if (Math.abs(displayedProgress - markerPosition) < 0.01) markerPosition = displayedProgress;
      }

      let sweepProgress = 0;
      let sweepActive = false;
      if (!state.motionDisabled && sweepStartedAt >= 0 && !sweepFinished) {
        const elapsed = now - sweepStartedAt;
        sweepProgress = Math.min(100, elapsed / tokens.rulerMs * 100);
        sweepActive = elapsed < tokens.rulerMs;
        if (!sweepActive) {
          sweepFinished = true;
          markerPosition = 100;
        }
      }
      const marker = sweepActive ? sweepProgress : markerPosition;
      const step = width < 480 ? 2 : 1;
      const tickCount = 100 / step + 1;
      const baseline = height - 24;
      const tickUnitsAtMarker = marker / step;
      const markerX = marker / 100 * width;
      const shimmer = state.motionDisabled ? 0 : Math.sin(now / (tokens.clockTickMs * 3) * Math.PI * 2) * 0.4;
      const sigma = sweepActive ? 5 : 4 + shimmer;
      const amplitude = sweepActive ? 26 : 22;

      context.clearRect(0, 0, width, height);
      context.lineCap = "butt";
      context.shadowBlur = 0;

      for (let index = 0; index < tickCount; index += 1) {
        const percent = index * step;
        const distance = Math.abs(index - tickUnitsAtMarker);
        let tickHeight = percent % 10 === 0 ? 22 : percent % 5 === 0 ? 14 : 8;
        if (!state.motionDisabled) tickHeight += amplitude * Math.exp(-((distance / sigma) ** 2));
        const x = Math.round((percent / 100 * width) * 2) / 2;
        const tickTop = Math.max(0, baseline - tickHeight);
        const flash = sweepActive && distance <= 5;

        if (flash) context.strokeStyle = colors.fg;
        else if (Math.round(tickUnitsAtMarker) === index) context.strokeStyle = colors.accent;
        else if (index > tickUnitsAtMarker) context.strokeStyle = colors.borderStrong;
        else if (distance <= 12) context.strokeStyle = colors.passed[Math.min(12, Math.floor(distance))];
        else context.strokeStyle = colors.fgMuted;

        context.lineWidth = percent % 10 === 0 ? 2 : 1;
        context.beginPath();
        context.moveTo(x, tickTop);
        context.lineTo(x, baseline);
        context.stroke();
      }

      context.shadowBlur = 0;
      context.globalAlpha = 1;
      context.font = colors.font10;
      context.textAlign = "center";
      context.textBaseline = "alphabetic";
      for (let index = 0; index < rulerLabels.length; index += 1) {
        const value = index * 10;
        if (width < 480 && value !== 0 && value !== 100) continue;
        if (displayedProgress < value) continue;
        if (labelStartedAt[index] < 0) labelStartedAt[index] = now;
        const opacity = state.motionDisabled ? 1 : Math.min(1, (now - labelStartedAt[index]) / tokens.labelMs);
        const labelX = Math.max(labelWidths[index] / 2, Math.min(width - labelWidths[index] / 2, value / 100 * width));
        context.globalAlpha = opacity;
        context.fillStyle = colors.fgSubtle;
        context.fillText(rulerLabels[index], labelX, height - 4);
      }
      context.globalAlpha = 1;

      if (width >= 480) {
        context.textBaseline = "alphabetic";
        for (let index = 0; index < projects.length; index += 1) {
          const threshold = 25 + ((index + 1) * 75) / projects.length;
          const ready = state.readyProjects[index] && displayedProgress >= threshold;
          if (ready && milestoneStartedAt[index] < 0) milestoneStartedAt[index] = now;
          const startedAt = milestoneStartedAt[index];
          let scale = 1;
          if (startedAt >= 0 && !state.motionDisabled) {
            const age = now - startedAt;
            const popDuration = tokens.digitMs / 2;
            if (age < popDuration / 2) scale += 0.35 * age / (popDuration / 2);
            else if (age < popDuration) scale += 0.35 * (1 - (age - popDuration / 2) / (popDuration / 2));
            else scale = 1;
          }
          const milestoneX = threshold / 100 * width;
          const tickTop = baseline - 22;
          let textX = milestoneX;
          const labelHalfWidth = colors.milestoneWidth / 2;
          if (Math.abs(markerX - milestoneX) < (colors.bubbleWidth + colors.milestoneWidth) / 2) {
            const offset = colors.bubbleWidth / 2 + labelHalfWidth + 2;
            textX = milestoneX + offset + labelHalfWidth <= width ? milestoneX + offset : milestoneX - offset;
            textX = Math.max(labelHalfWidth, Math.min(width - labelHalfWidth, textX));
          }
          context.strokeStyle = ready ? colors.accent : colors.fgSubtle;
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(Math.round(milestoneX * 2) / 2, tickTop - 5);
          context.lineTo(Math.round(milestoneX * 2) / 2, tickTop);
          context.stroke();
          context.fillStyle = ready ? colors.accent : colors.fgSubtle;
          context.font = colors.font10;
          context.save();
          context.translate(textX, tickTop - 7);
          context.scale(scale, scale);
          context.fillText(milestoneLabels[index], 0, 0);
          context.restore();
        }
      }

      const markerTop = Math.max(0, baseline - 44);
      context.shadowColor = colors.accent;
      context.shadowBlur = 12;
      context.strokeStyle = colors.accent;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(Math.round(markerX * 2) / 2, baseline);
      context.lineTo(Math.round(markerX * 2) / 2, markerTop);
      context.stroke();
      context.shadowBlur = 0;

      const bubbleHeight = 18;
      const triangleHeight = 5;
      const bubbleX = Math.max(0, Math.min(width - colors.bubbleWidth, markerX - colors.bubbleWidth / 2));
      const bubbleY = markerTop;
      const pointerX = Math.max(bubbleX + colors.radius, Math.min(bubbleX + colors.bubbleWidth - colors.radius, markerX));
      context.fillStyle = colors.accent;
      strokeRoundRect(context, bubbleX, bubbleY, colors.bubbleWidth, bubbleHeight, colors.radius);
      context.fill();
      context.beginPath();
      context.moveTo(pointerX - triangleHeight, bubbleY + bubbleHeight);
      context.lineTo(pointerX, bubbleY + bubbleHeight + triangleHeight);
      context.lineTo(pointerX + triangleHeight, bubbleY + bubbleHeight);
      context.closePath();
      context.fill();
      context.fillStyle = colors.accentFg;
      context.font = colors.font11;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(rulerValues[displayedProgress], bubbleX + colors.bubbleWidth / 2, bubbleY + bubbleHeight / 2);
      context.globalAlpha = 1;

      if (!state.motionDisabled && !state.hidden) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = entry.contentRect.width;
      const nextHeight = entry.contentRect.height;
      const nextRatio = window.devicePixelRatio || 1;
      if (nextWidth === width && nextHeight === height && nextRatio === pixelRatio) return;
      width = nextWidth;
      height = nextHeight;
      pixelRatio = nextRatio;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      requestDraw();
    });
    const themeObserver = new MutationObserver(() => {
      readColors();
      requestDraw();
    });

    readColors();
    resizeObserver.observe(canvas);
    themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    requestDrawRef.current = requestDraw;

    return () => {
      disposed = true;
      if (frameId) window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      requestDrawRef.current = () => undefined;
    };
  }, [tokens.clockTickMs, tokens.digitMs, tokens.labelMs, tokens.rulerMs]);

  useEffect(() => {
    requestDrawRef.current();
  }, [progress, readyProjects, motionDisabled, hidden]);

  return <canvas ref={canvasRef} className="intro-ruler-canvas" aria-hidden="true" />;
}

function IntroOverlay({
  phase,
  progress,
  readyProjects,
  clock,
  showSkip,
  motionDisabled,
  tokens,
  nameRef,
  nameControls,
  nameHidden,
  onSkip,
}: {
  phase: IntroPhase;
  progress: number;
  readyProjects: boolean[];
  clock: string;
  showSkip: boolean;
  motionDisabled: boolean;
  tokens: IntroTokens;
  nameRef: React.RefObject<HTMLDivElement | null>;
  nameControls: ReturnType<typeof useAnimationControls>;
  nameHidden: boolean;
  onSkip: () => void;
}) {
  const nameLines = getNameLines();
  const showExit = phase === "meta-exit" || phase === "reveal";
  const year = String(new Date().getFullYear()).slice(-2);
  const currentProjectIndex = projects.findIndex((_, index) => {
    const threshold = 25 + ((index + 1) * 75) / projects.length;
    return !readyProjects[index] || progress < threshold;
  });
  const currentProject = currentProjectIndex >= 0 ? projects[currentProjectIndex] : null;
  const introName = (
    <motion.div
      ref={nameRef}
      className="intro-name"
      initial={{ x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
      animate={nameControls}
      style={{ transformOrigin: "left top", opacity: nameHidden ? 0 : undefined }}
      aria-hidden="true"
    >
      {nameLines.map((line, lineIndex) => (
        <span className="intro-name-line" key={`${line}-${lineIndex}`}>
          {Array.from(line).map((letter, letterIndex) => (
            <span className="intro-letter-mask" key={`${letter}-${letterIndex}`}>
              <motion.span
                initial={motionDisabled ? false : { y: "110%", rotate: 3, filter: "blur(8px)" }}
                animate={{ y: 0, rotate: 0, filter: "blur(0px)" }}
                transition={{
                  delay: motionDisabled ? 0 : (lineIndex * line.length + letterIndex) * tokens.staggerMs / 1000,
                  duration: motionDisabled ? 0 : tokens.letterMs / 1000,
                  ease: tokens.easeExpo,
                }}
              >
                {letter}
              </motion.span>
            </span>
          ))}
        </span>
      ))}
    </motion.div>
  );

  return (
    <div className="intro-overlay">
      <motion.div
        className="intro-reveal-surface"
        initial={false}
        animate={{
          y: phase === "reveal" ? "-100%" : "0%",
          clipPath: phase === "reveal"
            ? "ellipse(300% 100% at 50% 0%)"
            : "ellipse(112% 112% at 50% -12%)",
        }}
        transition={{ duration: phase === "reveal" ? tokens.revealMs / 1000 : 0, ease: tokens.easeExpo }}
        aria-hidden="true"
      >
        <motion.div
          className="intro-glow"
          style={{
            scale: motionDisabled ? 0.2 : 0.2 + progress / 100 * 0.8,
            opacity: motionDisabled ? 0.15 : 0.15 + progress / 100 * 0.35,
          }}
        />
      </motion.div>
      <NoiseOverlay staticNoise />

      <div className={`intro-frame${showExit ? " intro-frame--exiting" : ""}`}>
        <motion.div
          className="intro-header"
          initial={{ opacity: 0 }}
          animate={{ opacity: showExit ? 0 : 1 }}
          transition={{ delay: phase === "loading" ? tokens.labelMs / 1000 : 0, duration: showExit ? tokens.metaExitMs / 1000 : tokens.labelMs / 1000, ease: tokens.easeMain }}
        >
          <p className="intro-kicker" aria-hidden="true">{introProfile.fullName} — {introProfile.role}</p>
          <div className="intro-header-right">
            <p className="intro-edition" aria-hidden="true">PORTFOLIO ’{year}</p>
            <AnimatePresence initial={false}>
              {showSkip && progress < 90 && phase === "loading" && (
                <motion.button
                  className="intro-skip"
                  type="button"
                  onClick={onSkip}
                  aria-label="Skip introduction"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: tokens.labelMs / 1000, ease: tokens.easeMain }}
                >
                  Skip
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <div className="intro-main">
          <div className="intro-name-column">
            {introName}
            <span className="intro-mobile-project" aria-hidden="true">
              {currentProject?.title ? `PREPARING — ${currentProject.title}` : ""}
            </span>
          </div>

          <div className="intro-index" aria-hidden="true">
            <p className="intro-index-heading">Index</p>
            <ol>
              {projects.map((project, index) => {
                const threshold = 25 + ((index + 1) * 75) / projects.length;
                const ready = (readyProjects[index] ?? false) && progress >= threshold;
                return (
                  <motion.li
                    className={`intro-index-row${ready ? " intro-index-row--ready" : ""}`}
                    key={project.id}
                    initial={motionDisabled ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: showExit ? 0 : 1, y: 0 }}
                    transition={{
                      delay: phase === "loading" && !showExit ? index * tokens.rowStaggerMs / 1000 : 0,
                      duration: showExit ? tokens.metaExitMs / 1000 : tokens.baseMs / 1000,
                      ease: tokens.easeMain,
                    }}
                  >
                    <span className="intro-index-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="intro-index-dot" />
                    <span className="intro-index-title">{project.title}</span>
                    <span className="intro-index-underline" />
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </div>

        <motion.div
          className="intro-footer"
          initial={{ opacity: 0 }}
          animate={{ opacity: showExit ? 0 : 1 }}
          transition={{ delay: phase === "loading" ? tokens.labelMs / 1000 : 0, duration: showExit ? tokens.metaExitMs / 1000 : tokens.labelMs / 1000, ease: tokens.easeMain }}
          aria-hidden="true"
        >
          <Odometer value={progress} reducedMotion={motionDisabled} />
          <span className="intro-clock">
            {introProfile.timezoneLabel} {clock}
          </span>
        </motion.div>

        <div className={`intro-ruler${showExit ? " intro-ruler--exiting" : ""}`}>
          <MagnifyRuler
            progress={progress}
            readyProjects={readyProjects}
            motionDisabled={motionDisabled}
            hidden={phase === "reveal" || phase === "reduced-fade" || phase === "done"}
            tokens={tokens}
          />
        </div>
      </div>
    </div>
  );
}

export function useIntro() {
  return useContext(IntroContext);
}

export default function IntroProvider({ children }: { children: ReactNode }) {
  const tokens = useMemo(readIntroTokens, []);
  const reducedMotion = useReducedMotion() ?? false;
  const motionDisabled = reducedMotion || tokens.motionScale === 0;
  const initiallyPlaying = useRef(document.documentElement.dataset.intro === "playing").current;
  const [showOverlay, setShowOverlay] = useState(initiallyPlaying);
  const [introDone, setIntroDone] = useState(!initiallyPlaying);
  const [heroCanAnimate, setHeroCanAnimate] = useState(!initiallyPlaying);
  const [heroNameVisible, setHeroNameVisible] = useState(!initiallyPlaying);
  const [allowBackgroundPrefetch, setAllowBackgroundPrefetch] = useState(!initiallyPlaying);
  const [phase, setPhase] = useState<IntroPhase>(initiallyPlaying ? "loading" : "done");
  const [progress, setProgress] = useState(0);
  const [stages, setStages] = useState<IntroStages>({ fonts: false, hydration: false });
  const [readyProjects, setReadyProjects] = useState(() => projects.map(() => false));
  const [clock, setClock] = useState(() => formatClock(new Date()));
  const [showSkip, setShowSkip] = useState(false);
  const [nameHidden, setNameHidden] = useState(false);
  const nameRef = useRef<HTMLDivElement>(null);
  const nameControls = useAnimationControls();
  const progressRef = useRef(0);
  const targetRef = useRef(0);
  const exitStartedRef = useRef(false);
  const finishedRef = useRef(false);
  const beginExitRef = useRef<(skipHold: boolean) => void>(() => undefined);
  const targetProgress = (stages.fonts ? 15 : 0)
    + (stages.hydration ? 10 : 0)
    + readyProjects.filter(Boolean).length * (75 / projects.length);
  targetRef.current = targetProgress;

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setHeroNameVisible(true);
    setPhase("done");
    setShowOverlay(false);
    setIntroDone(true);
    const root = document.documentElement;
    root.dataset.intro = "done";
    root.classList.add("intro-seen");
    root.classList.remove("intro-playing", "intro-reveal", "intro-fade");
    root.style.removeProperty("--intro-scrollbar-compensation");
  }, []);

  const beginExit = useCallback((skipHold: boolean) => {
    if (exitStartedRef.current || finishedRef.current) return;
    exitStartedRef.current = true;
    setAllowBackgroundPrefetch(true);
    try {
      window.sessionStorage.setItem("intro-seen", "true");
    } catch (error) {
      console.error("Could not save the intro session state.", error);
    }

    if (motionDisabled) {
      setHeroCanAnimate(true);
      setPhase("reduced-fade");
      document.documentElement.classList.add("intro-fade");
      return;
    }
    setPhase(skipHold ? "meta-exit" : "hold");
  }, [motionDisabled]);
  beginExitRef.current = beginExit;

  const markStage = useCallback((stage: keyof IntroStages) => {
    setStages((current) => current[stage] ? current : { ...current, [stage]: true });
  }, []);

  useEffect(() => {
    if (!initiallyPlaying) return undefined;
    let active = true;
    const mark = (stage: keyof IntroStages) => {
      if (active) markStage(stage);
    };
    mark("hydration");
    if ("fonts" in document) {
      void document.fonts.ready.then(() => mark("fonts")).catch((error: unknown) => {
        console.error("Portfolio fonts could not be prepared.", error);
        mark("fonts");
      });
    } else {
      mark("fonts");
    }

    let nextProject = 0;
    const prepareProject = async () => {
      while (active && nextProject < projects.length) {
        const index = nextProject;
        nextProject += 1;
        const sources = projectImages[index] ?? [];
        await Promise.all(sources.map((src) => prefetchProjectScreenshot(src, index < 3)));
        if (active) {
          setReadyProjects((current) => current[index] ? current : current.map((ready, itemIndex) => itemIndex === index || ready));
        }
      }
    };
    void Promise.all(Array.from({ length: Math.min(3, projects.length) }, () => prepareProject()));
    return () => {
      active = false;
    };
  }, [initiallyPlaying, markStage]);

  useEffect(() => {
    if (!showOverlay) return undefined;
    const skipTimer = window.setTimeout(() => setShowSkip(true), tokens.skipDelayMs);
    return () => window.clearTimeout(skipTimer);
  }, [showOverlay, tokens.skipDelayMs]);

  useEffect(() => {
    if (!showOverlay) return undefined;
    const updateClock = () => setClock(formatClock(new Date()));
    updateClock();
    const timer = window.setInterval(updateClock, tokens.clockTickMs);
    return () => window.clearInterval(timer);
  }, [showOverlay, tokens.clockTickMs]);

  useEffect(() => {
    if (!showOverlay) return undefined;
    const startedAt = performance.now();
    let previousAt = startedAt;
    let frame = 0;
    const capTimer = window.setTimeout(() => {
      progressRef.current = 100;
      setProgress(100);
      beginExitRef.current(false);
    }, tokens.capMs);

    const tick = (now: number) => {
      if (exitStartedRef.current) return;
      const elapsed = now - startedAt;
      const delta = Math.min(now - previousAt, 50);
      previousAt = now;
      const next = Math.min(targetRef.current, progressRef.current + delta * 100 / tokens.minimumMs);
      if (next > progressRef.current) {
        progressRef.current = next;
        setProgress(next);
      }
      if (progressRef.current >= 100 && elapsed >= tokens.minimumMs) {
        beginExitRef.current(false);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(capTimer);
    };
  }, [showOverlay, tokens.capMs, tokens.minimumMs]);

  useEffect(() => {
    if (phase === "hold") {
      const timer = window.setTimeout(() => setPhase("meta-exit"), tokens.holdMs);
      return () => window.clearTimeout(timer);
    }
    if (phase === "meta-exit") {
      const timer = window.setTimeout(() => {
        setPhase("reveal");
        setHeroCanAnimate(true);
        document.documentElement.classList.add("intro-reveal");
      }, tokens.metaExitMs);
      return () => window.clearTimeout(timer);
    }
    if (phase === "reveal") {
      const source = nameRef.current?.getBoundingClientRect();
      const target = document.querySelector<HTMLElement>("#home [data-hero-heading]")?.getBoundingClientRect();
      const hasTarget = source && target && source.width > 0 && source.height > 0 && target.width > 0 && target.height > 0;
      if (hasTarget && !motionDisabled) {
        const x = Math.round(target.left - source.left);
        const y = Math.round(target.top - source.top);
        void nameControls.start({
          x,
          y,
          scaleX: target.width / source.width,
          scaleY: target.height / source.height,
          transition: { duration: tokens.flipMs / 1000 * tokens.motionScale, ease: tokens.easeExpo },
        }).then(() => {
          setHeroNameVisible(true);
          return nameControls.start({
            opacity: 0,
            transition: { duration: tokens.baseMs / 1000 * tokens.motionScale, ease: tokens.easeMain },
          });
        }).then(() => {
          setNameHidden(true);
        });
      } else {
        void nameControls.start({
          y: -24,
          opacity: 0,
          transition: { duration: tokens.baseMs / 1000 * tokens.motionScale, ease: tokens.easeExpo },
        }).then(() => {
          setHeroNameVisible(true);
          setNameHidden(true);
        });
      }
      const handoffDuration = Math.max(tokens.revealMs, tokens.flipMs + tokens.baseMs);
      const timer = window.setTimeout(finishIntro, handoffDuration * tokens.motionScale);
      return () => window.clearTimeout(timer);
    }
    if (phase === "reduced-fade") {
      const timer = window.setTimeout(finishIntro, tokens.reducedFadeMs);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [finishIntro, motionDisabled, nameControls, phase, tokens]);

  useLayoutEffect(() => {
    const root = document.getElementById("intro-loader-root");
    if (showOverlay) {
      root?.setAttribute("data-mounted", "true");
      return;
    }
    root?.remove();
    if (finishedRef.current) {
      window.requestAnimationFrame(() => document.getElementById("main-content")?.focus({ preventScroll: true }));
    }
  }, [showOverlay]);

  const handleSkip = () => {
    progressRef.current = 100;
    setProgress(100);
    beginExitRef.current(true);
  };
  const value = useMemo(() => ({
    introDone,
    heroCanAnimate,
    heroNameVisible,
    allowBackgroundPrefetch,
  }), [allowBackgroundPrefetch, heroCanAnimate, heroNameVisible, introDone]);
  const portalTarget = showOverlay ? document.getElementById("intro-loader-root") : null;

  return (
    <IntroContext.Provider value={value}>
      {children}
      {portalTarget && createPortal(
        <IntroOverlay
          phase={phase}
          progress={Math.floor(progress)}
          readyProjects={readyProjects}
          clock={clock}
          showSkip={showSkip}
          motionDisabled={motionDisabled}
          tokens={tokens}
          nameRef={nameRef}
          nameControls={nameControls}
          nameHidden={nameHidden}
          onSkip={handleSkip}
        />,
        portalTarget,
      )}
    </IntroContext.Provider>
  );
}
