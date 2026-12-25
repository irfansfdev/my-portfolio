import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import { introProfile, siteProfile } from "../data/profile";
import { skills } from "./Skills";
import { PROJECT_MODAL_OPEN_EVENT, projects, type ProjectEntry } from "./Projects";
import GithubIcon from "./icons/GithubIcon";
import LinkedinIcon from "./icons/LinkedinIcon";

type EasingTuple = [number, number, number, number];
type MotionSettings = {
  mainSeconds: number;
  slowSeconds: number;
  staggerSeconds: number;
  pulseSeconds: number;
  motionScale: number;
  ease: EasingTuple;
};

const about = siteProfile.about;
const normalizeProjectKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const projectByKey = new Map<string, ProjectEntry>();

projects.forEach((project) => {
  projectByKey.set(normalizeProjectKey(project.id), project);
  projectByKey.set(normalizeProjectKey(project.title), project);
});

const focusCards = about.focus.map((focus) => ({
  ...focus,
  projectEntries: focus.projects.flatMap((slug) => {
    const project = projectByKey.get(normalizeProjectKey(slug));
    return project ? [project] : [];
  }),
}));

const configuredBackendStacks = new Set(about.stats.backendStackNames);
const backendStackCount = new Set(
  projects.flatMap((project) => project.technologies).filter((technology) => configuredBackendStacks.has(technology)),
).size;
const paymentProvider = about.stats.paymentProvider.toLowerCase();
const stripeFlowCount = projects.filter((project) => {
  const projectText = [
    project.description,
    project.summary ?? "",
    ...project.technologies,
    ...(project.facts ?? []).flatMap((fact) => [fact.value, fact.label]),
    ...(project.highlights ?? []),
  ].join(" ").toLowerCase();
  return projectText.includes(paymentProvider);
}).length;

const statistics = [
  { label: about.stats.projects, value: projects.length },
  { label: about.stats.backendStacks, value: backendStackCount },
  { label: about.stats.stripeFlows, value: stripeFlowCount },
];

const socialLinks = [
  { href: siteProfile.links.github, label: about.socialLabels.github, renderIcon: () => <GithubIcon size={16} /> },
  { href: siteProfile.links.linkedin, label: about.socialLabels.linkedin, renderIcon: () => <LinkedinIcon size={16} /> },
  { href: siteProfile.links.email, label: about.socialLabels.email, renderIcon: () => <Mail size={16} /> },
].filter((link) => Boolean(link.href));

type TerminalTone = "prompt" | "command" | "key" | "value" | "syntax" | "status-dot";
type TerminalPart = { text: string; tone: TerminalTone; typewriter?: boolean };
type TerminalLine = { id: string; parts: TerminalPart[] };

const terminalStack = about.terminal.stackPriority
  .map((priority) => skills.find((skill) => skill.name === priority)?.name)
  .filter((name): name is string => Boolean(name))
  .slice(0, 4);

const terminalEntry = (key: string, value: string, comma = true): TerminalPart[] => [
  { text: "  ", tone: "syntax" },
  { text: key, tone: "key" },
  { text: ": ", tone: "syntax" },
  { text: `"`, tone: "value" },
  { text: value, tone: "value", typewriter: true },
  { text: `"`, tone: "value" },
  ...(comma ? [{ text: ",", tone: "syntax" as const }] : []),
];

const terminalStackParts: TerminalPart[] = [
  { text: "  ", tone: "syntax" },
  { text: about.terminal.keys.stack, tone: "key" },
  { text: ": [", tone: "syntax" },
  ...terminalStack.flatMap((name, index) => [
    { text: `"`, tone: "value" as const },
    { text: name, tone: "value" as const, typewriter: true },
    { text: `"`, tone: "value" as const },
    ...(index < terminalStack.length - 1 ? [{ text: ", ", tone: "syntax" as const }] : []),
  ]),
  { text: "],", tone: "syntax" },
];

const terminalLines: TerminalLine[] = [
  {
    id: "prompt",
    parts: [
      { text: about.terminal.prompt, tone: "prompt", typewriter: true },
      { text: " ", tone: "syntax" },
      { text: about.terminal.command, tone: "command", typewriter: true },
    ],
  },
  { id: "open", parts: [{ text: "{", tone: "syntax" }] },
  { id: "name", parts: terminalEntry(about.terminal.keys.name, introProfile.fullName) },
  { id: "role", parts: terminalEntry(about.terminal.keys.role, introProfile.role) },
  { id: "location", parts: terminalEntry(about.terminal.keys.location, introProfile.location) },
  { id: "stack", parts: terminalStackParts },
  { id: "focus", parts: terminalEntry(about.terminal.keys.focus, about.cardFocus) },
  { id: "exploring", parts: terminalEntry(about.terminal.keys.exploring, about.exploring) },
  {
    id: "status",
    parts: [
      { text: "  ", tone: "syntax" },
      { text: about.terminal.keys.status, tone: "key" },
      { text: ": ", tone: "syntax" },
      { text: `"`, tone: "value" },
      { text: "●", tone: "status-dot" },
      { text: " ", tone: "syntax" },
      { text: about.openToWork.toLowerCase(), tone: "value", typewriter: true },
      { text: `"`, tone: "value" },
    ],
  },
  { id: "close", parts: [{ text: "}", tone: "syntax" }] },
];

const terminalLineEnds = new Set<number>();
let terminalCharacterCount = 0;
terminalLines.forEach((line, index) => {
  terminalCharacterCount += line.parts.reduce(
    (count, part) => count + (part.typewriter ? part.text.length : 0),
    0,
  );
  if (index < terminalLines.length - 1) {
    terminalCharacterCount += 1;
    terminalLineEnds.add(terminalCharacterCount);
  }
});

const terminalPlainText = terminalLines
  .map((line) => line.parts.map((part) => part.text).join(""))
  .join("\n");

function readSeconds(style: CSSStyleDeclaration, token: string): number {
  const value = style.getPropertyValue(token).trim();
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount)) throw new Error(`Missing or invalid theme token: ${token}`);
  if (value.endsWith("ms")) return amount / 1000;
  if (value.endsWith("s")) return amount;
  throw new Error(`Theme token ${token} must use a time unit.`);
}

function readMotionSettings(): MotionSettings {
  const style = getComputedStyle(document.documentElement);
  const motionScale = Number.parseFloat(style.getPropertyValue("--motion-scale"));
  const easing = style.getPropertyValue("--ease-main").match(/cubic-bezier\(([^)]+)\)/);
  const points = easing?.[1].split(",").map((point) => Number.parseFloat(point.trim()));
  if (!Number.isFinite(motionScale)) throw new Error("Missing or invalid theme token: --motion-scale");
  if (!points || points.length !== 4 || points.some((point) => !Number.isFinite(point))) {
    throw new Error("Theme token --ease-main must be a cubic-bezier value.");
  }

  return {
    mainSeconds: readSeconds(style, "--dur-main"),
    slowSeconds: readSeconds(style, "--dur-slow"),
    staggerSeconds: readSeconds(style, "--dur-stagger"),
    pulseSeconds: readSeconds(style, "--dur-orbit-pulse"),
    motionScale,
    ease: points as EasingTuple,
  };
}

function useMotionSettings() {
  const [settings, setSettings] = useState(readMotionSettings);

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setSettings(readMotionSettings()));
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "style"] });
    return () => observer.disconnect();
  }, []);

  return settings;
}

function requestProjectOpen(projectId: string) {
  window.dispatchEvent(new CustomEvent(PROJECT_MODAL_OPEN_EVENT, { detail: { projectId } }));
}

function CountUp({
  value,
  motionDisabled,
  motionSettings,
}: {
  value: number;
  motionDisabled: boolean;
  motionSettings: MotionSettings;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const count = useMotionValue(motionDisabled ? value : 0);
  const display = useTransform(count, (current) => String(Math.round(current)));

  useEffect(() => {
    if (!inView) return undefined;
    if (motionDisabled) {
      count.set(value);
      return undefined;
    }

    const controls = animate(count, value, {
      duration: motionSettings.slowSeconds * motionSettings.motionScale,
      ease: motionSettings.ease,
    });
    return () => controls.stop();
  }, [count, inView, motionDisabled, motionSettings, value]);

  return <motion.span ref={ref}>{motionDisabled ? value : display}</motion.span>;
}

function TerminalProfile({
  motionDisabled,
  motionScale,
}: {
  motionDisabled: boolean;
  motionScale: number;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const isInView = useInView(cardRef, { once: true, amount: 0.25 });
  const [typedCharacters, setTypedCharacters] = useState(
    motionDisabled ? terminalCharacterCount : 0,
  );
  const [cursorVisible, setCursorVisible] = useState(true);
  const typingStarted = useRef(false);
  const baseDurationMs = readSeconds(getComputedStyle(document.documentElement), "--dur-fast") * 1000;
  const typingTiming = useRef({ characterMs: 0, linePauseMs: 0 });
  typingTiming.current = {
    characterMs: baseDurationMs / 18 * motionScale,
    linePauseMs: baseDurationMs / 32 * motionScale,
  };
  const typingComplete = typedCharacters >= terminalCharacterCount;

  useEffect(() => {
    if (motionDisabled) {
      typingStarted.current = true;
      setTypedCharacters(terminalCharacterCount);
      return undefined;
    }
    if (!isInView || typingStarted.current) return undefined;

    typingStarted.current = true;
    let currentCharacter = 0;
    let timeout = 0;
    const typeNextCharacter = () => {
      currentCharacter += 1;
      setTypedCharacters(currentCharacter);
      if (currentCharacter >= terminalCharacterCount) return;

      const linePause = terminalLineEnds.has(currentCharacter)
        ? typingTiming.current.linePauseMs
        : 0;
      timeout = window.setTimeout(
        typeNextCharacter,
        typingTiming.current.characterMs + linePause,
      );
    };

    timeout = window.setTimeout(typeNextCharacter, typingTiming.current.characterMs);
    return () => window.clearTimeout(timeout);
  }, [isInView, motionDisabled]);

  useEffect(() => {
    if (!typingComplete || motionDisabled) {
      setCursorVisible(true);
      return undefined;
    }

    const blinkInterval = readSeconds(
      getComputedStyle(document.documentElement),
      "--dur-main",
    ) * 1000 * motionScale;
    const timer = window.setInterval(() => setCursorVisible((visible) => !visible), blinkInterval);
    return () => window.clearInterval(timer);
  }, [motionDisabled, motionScale, typingComplete]);

  const renderLines = (characterLimit: number, includeCursor: boolean) => {
    let offset = 0;
    return terminalLines.map((line, lineIndex) => {
      const lineLength = line.parts.reduce(
        (count, part) => count + (part.typewriter ? part.text.length : 0),
        0,
      );
      const lineStarted = lineLength === 0
        ? offset > 0 && characterLimit >= offset
        : characterLimit > offset;
      let animatedOffset = offset;
      const parts = line.parts.map((part, partIndex) => {
        let text = "";
        if (part.typewriter) {
          const visibleCharacters = Math.max(
            0,
            Math.min(part.text.length, characterLimit - animatedOffset),
          );
          text = part.text.slice(0, visibleCharacters);
          animatedOffset += part.text.length;
        } else {
          const partVisible = animatedOffset === offset
            ? lineStarted
            : characterLimit >= animatedOffset;
          if (partVisible) text = part.text;
        }
        return text ? (
          <span className={`about-terminal-${part.tone}`} key={`${line.id}-${partIndex}`}>
            {text}
          </span>
        ) : null;
      });
      offset += lineLength;

      return (
        <div
          className="about-terminal-line"
          key={line.id}
          style={{ visibility: lineStarted ? "visible" : "hidden" }}
        >
          {parts}
          {includeCursor && typingComplete && lineIndex === terminalLines.length - 1 && (
            <span
              aria-hidden="true"
              className="about-terminal-cursor"
              style={{ opacity: cursorVisible ? 1 : 0 }}
            />
          )}
        </div>
      );
    });
  };

  return (
    <aside ref={cardRef} aria-label={about.profileCardLabel} className="about-terminal-card">
      <header aria-hidden="true" className="about-terminal-header">
        <span className="about-terminal-dots">
          <span />
          <span />
          <span />
        </span>
        <span className="about-terminal-filename">{about.terminal.fileName}</span>
        <span aria-hidden="true" />
      </header>

      {about.photo && (
        <div className="about-terminal-photo-row">
          <img
            src={about.photo}
            alt={`${introProfile.fullName} portrait`}
            className="about-terminal-photo"
            loading="lazy"
            decoding="async"
          />
        </div>
      )}

      <p className="sr-only">{terminalPlainText}</p>
      <div className="about-terminal-body">
        <div aria-hidden="true" className="about-terminal-measure">
          {renderLines(terminalCharacterCount, false)}
        </div>
        <div
          aria-hidden="true"
          className="about-terminal-output"
          data-typing-complete={typingComplete ? "true" : "false"}
        >
          {renderLines(typedCharacters, true)}
        </div>
      </div>

      <footer className="about-terminal-footer">
        <div className="about-terminal-location">
          <MapPin size={14} aria-hidden="true" />
          <span>{introProfile.location}</span>
        </div>
        <nav aria-label={about.accessibility.profileLinks} className="about-terminal-links">
          {socialLinks.map(({ href, label, renderIcon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="about-terminal-link"
            >
              <span aria-hidden="true">{renderIcon()}</span>
            </a>
          ))}
        </nav>
      </footer>
    </aside>
  );
}

function PathNode({
  progress,
  threshold,
  isCurrent,
  motionDisabled,
  motionSettings,
}: {
  progress: MotionValue<number>;
  threshold: number;
  isCurrent: boolean;
  motionDisabled: boolean;
  motionSettings: MotionSettings;
}) {
  const start = Math.max(0, threshold - 0.04);
  const end = Math.min(1, threshold + 0.04);
  const fillOpacity = useTransform(progress, [start, end], [0, 1]);
  const reachedRef = useRef(motionDisabled || progress.get() >= threshold);
  const [reached, setReached] = useState(reachedRef.current);

  useMotionValueEvent(progress, "change", (value) => {
    if (value >= threshold && !reachedRef.current) {
      reachedRef.current = true;
      setReached(true);
    }
  });

  const opacity = motionDisabled || (reached && !isCurrent)
    ? 1
    : reached
      ? undefined
      : fillOpacity;

  return (
    <span
      aria-hidden="true"
      className={`about-path-node${isCurrent ? " about-path-node-current" : ""}`}
      style={{ borderColor: motionDisabled || reached ? "var(--accent)" : "var(--border-strong)" }}
    >
      <motion.span
        className="about-path-node-fill"
        style={{ opacity, backgroundColor: "var(--accent)" }}
        animate={!motionDisabled && isCurrent && reached ? { opacity: [0.55, 1, 0.55] } : undefined}
        transition={!motionDisabled && isCurrent && reached ? {
          duration: motionSettings.pulseSeconds * motionSettings.motionScale,
          repeat: Infinity,
          ease: motionSettings.ease,
        } : undefined}
      />
    </span>
  );
}

function scrollToProjects(event: MouseEvent<HTMLAnchorElement>, motionDisabled: boolean) {
  const target = document.getElementById("projects");
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: motionDisabled ? "auto" : "smooth", block: "start" });
}

export default function About() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const motionSettings = useMotionSettings();
  const motionDisabled = prefersReducedMotion || motionSettings.motionScale === 0;
  const pathRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: pathRef,
    offset: ["start 82%", "end 48%"],
  });
  const headlineIndex = about.headline.indexOf(about.headlineAccent);
  const headlineBefore = headlineIndex < 0 ? about.headline : about.headline.slice(0, headlineIndex);
  const headlineAfter = headlineIndex < 0 ? "" : about.headline.slice(headlineIndex + about.headlineAccent.length);

  const reveal = (index: number) => ({
    initial: motionDisabled ? false : { opacity: 0, y: 16 },
    whileInView: motionDisabled ? undefined : { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: {
      duration: motionDisabled ? 0 : motionSettings.mainSeconds * motionSettings.motionScale,
      delay: motionDisabled ? 0 : index * motionSettings.staggerSeconds * motionSettings.motionScale,
      ease: motionSettings.ease,
    },
  });

  return (
    <section id="about" aria-labelledby="about-heading" className="about-profile-section">
      <style>{`
        #about {
          scroll-margin-top: calc(var(--sticky-header-offset) + var(--s2));
          padding-block: var(--section-py);
        }
        #about .about-layout {
          display: grid;
          grid-template-columns: 360px minmax(0, 1fr);
          column-gap: 56px;
          row-gap: var(--s2);
          min-width: 0;
        }
        #about .about-heading {
          grid-column: 2;
          min-width: 0;
        }
        #about .about-terminal-card {
          grid-column: 1;
          grid-row: 1 / span 2;
          position: sticky;
          top: calc(var(--sticky-header-offset) + var(--s3));
          align-self: start;
          display: flex;
          width: 360px;
          max-width: 100%;
          flex-direction: column;
          min-width: 0;
          overflow: clip;
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          background: var(--bg-elevated);
        }
        #about .about-terminal-header {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
          height: 40px;
          flex: none;
          align-items: center;
          padding-inline: var(--s2);
          border-bottom: 1px solid var(--border);
          background: var(--bg-subtle);
        }
        #about .about-terminal-dots {
          display: flex;
          align-items: center;
          gap: var(--s1);
        }
        #about .about-terminal-dots > span {
          width: 10px;
          height: 10px;
          border-radius: var(--radius-pill);
          background: var(--fg-subtle);
        }
        #about .about-terminal-filename {
          color: color-mix(in srgb, var(--fg-subtle) 40%, var(--fg-muted));
          font-family: var(--font-mono);
          font-size: 12px;
          text-align: center;
        }
        #about .about-terminal-photo-row {
          display: flex;
          padding: var(--s2) 20px;
          border-bottom: 1px solid var(--border);
          background: var(--bg-elevated);
        }
        #about .about-terminal-photo {
          display: block;
          width: 72px;
          height: 72px;
          aspect-ratio: 1;
          border-radius: var(--radius-pill);
          border: 1px solid var(--border);
          object-fit: cover;
        }
        #about .about-terminal-body {
          display: grid;
          box-sizing: border-box;
          min-height: 300px;
          padding: 20px;
          color: var(--fg);
          font-family: var(--font-mono);
          font-size: 13px;
          line-height: 1.7;
          font-variant-numeric: tabular-nums;
        }
        #about .about-terminal-measure,
        #about .about-terminal-output {
          grid-area: 1 / 1;
          min-width: 0;
        }
        #about .about-terminal-measure {
          visibility: hidden;
        }
        #about .about-terminal-line {
          min-width: 0;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        #about .about-terminal-prompt,
        #about .about-terminal-value,
        #about .about-terminal-status-dot {
          color: var(--accent);
        }
        #about .about-terminal-command {
          color: var(--fg);
        }
        #about .about-terminal-key {
          color: var(--fg-muted);
        }
        #about .about-terminal-syntax {
          color: color-mix(in srgb, var(--fg-subtle) 40%, var(--fg-muted));
        }
        #about .about-terminal-status-dot {
          font-size: 8px;
        }
        #about .about-terminal-cursor {
          display: inline-block;
          width: 8px;
          height: 16px;
          margin-left: var(--s1);
          vertical-align: text-bottom;
          background: var(--accent);
        }
        #about .about-terminal-footer {
          display: flex;
          min-width: 0;
          align-items: center;
          justify-content: space-between;
          gap: var(--s1);
          padding: 14px 20px;
          border-top: 1px solid var(--border);
          background: var(--bg-subtle);
        }
        #about .about-terminal-location,
        #about .about-terminal-links {
          display: flex;
          min-width: 0;
          align-items: center;
        }
        #about .about-terminal-location {
          gap: var(--s1);
          color: var(--fg-muted);
          font-family: var(--font-mono);
          font-size: 12px;
          overflow-wrap: anywhere;
        }
        #about .about-terminal-links {
          flex: none;
          flex-wrap: nowrap;
          gap: var(--s1);
        }
        #about .about-terminal-link {
          display: grid;
          width: 36px;
          height: 36px;
          flex: none;
          place-items: center;
          border: 1px solid var(--border);
          border-radius: var(--radius-pill);
          color: var(--fg-muted);
          transition:
            border-color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main),
            color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main);
        }
        #about .about-terminal-link:hover,
        #about .about-terminal-link:focus-visible {
          border-color: var(--accent);
          color: var(--accent);
        }
        #about .about-focus-title {
          font-weight: var(--font-display-weight);
        }
        #about .about-main {
          grid-column: 2;
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: var(--s4);
        }
        #about .about-eyebrow {
          display: flex;
          align-items: center;
          gap: var(--s2);
          color: var(--accent);
          font-family: var(--font-mono);
          font-size: 12px;
          line-height: 1.5;
          text-transform: uppercase;
          letter-spacing: 0.12em;
        }
        #about .about-eyebrow-line {
          width: var(--s3);
          height: 1px;
          flex: none;
          background: var(--accent);
        }
        #about .about-headline {
          margin-top: var(--s2);
          color: var(--fg);
          font-family: var(--font-display);
          font-size: clamp(34px, 4.4vw, 60px);
          font-weight: var(--font-display-weight);
          line-height: 1.05;
          text-wrap: balance;
        }
        #about .about-headline-accent {
          color: var(--accent);
        }
        #about .about-story {
          max-width: 62ch;
          color: var(--fg-muted);
          font-family: var(--font-body);
          font-size: 18px;
          line-height: 1.65;
        }
        #about .about-section-label {
          margin-bottom: var(--s2);
          color: color-mix(in srgb, var(--fg-subtle) 35%, var(--fg-muted));
          font-family: var(--font-mono);
          font-size: 12px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        #about .about-focus-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          grid-auto-rows: 1fr;
          gap: var(--s2);
        }
        #about .about-focus-card {
          display: flex;
          min-width: 0;
          flex-direction: column;
          padding: var(--s2);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          background: var(--bg-elevated);
          transition: border-color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main);
        }
        #about .about-focus-card:hover {
          border-color: color-mix(in srgb, var(--accent) 40%, var(--border));
        }
        #about .about-focus-number,
        #about .about-path-label,
        #about .about-path-period,
        #about .about-stat-label {
          color: color-mix(in srgb, var(--fg-subtle) 35%, var(--fg-muted));
          font-family: var(--font-mono);
        }
        #about .about-focus-number {
          font-size: 12px;
          font-variant-numeric: tabular-nums;
        }
        #about .about-focus-title {
          margin-top: var(--s2);
          color: var(--fg);
          font-family: var(--font-display);
          font-size: 18px;
          line-height: 1.25;
        }
        #about .about-focus-text {
          display: -webkit-box;
          overflow: hidden;
          margin-top: var(--s1);
          color: var(--fg-muted);
          font-family: var(--font-body);
          font-size: 14.5px;
          line-height: 1.55;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 4;
        }
        #about .about-project-chips {
          display: flex;
          flex-wrap: wrap;
          gap: var(--s1);
          margin-top: auto;
          padding-top: var(--s2);
        }
        #about .about-project-chip {
          display: inline-flex;
          min-height: 36px;
          max-width: 100%;
          align-items: center;
          gap: var(--s1);
          padding: var(--s1) var(--s2);
          border: 1px solid var(--border);
          border-radius: var(--radius-pill);
          color: var(--fg-muted);
          font-family: var(--font-mono);
          font-size: 12px;
          line-height: 1.25;
          text-align: left;
          transition:
            border-color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main),
            color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main);
        }
        #about .about-project-chip:hover,
        #about .about-project-chip:focus-visible {
          border-color: var(--accent);
          color: var(--accent);
        }
        @media (min-width: 1024px) {
          #about .about-project-chips {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          #about .about-project-chip {
            min-width: 0;
            justify-content: space-between;
            gap: 4px;
            padding-inline: var(--s1);
          }
          #about .about-project-chip span {
            min-width: 0;
            white-space: nowrap;
          }
          #about .about-project-chip svg {
            flex: 0 0 auto;
          }
        }
        #about .about-path-timeline {
          position: relative;
          min-width: 0;
          padding-top: 0;
        }
        #about .about-path-track {
          position: absolute;
          z-index: 0;
          overflow: hidden;
          background: var(--border-strong);
        }
        #about .about-path-track-horizontal {
          top: 5px;
          right: 5px;
          left: 5px;
          height: 1px;
        }
        #about .about-path-track-vertical {
          display: none;
        }
        #about .about-path-track-fill {
          display: block;
          width: 100%;
          height: 100%;
          background: var(--accent);
          transform-origin: left center;
        }
        #about .about-path-list {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: var(--s2);
          margin: 0;
          padding: 0;
          list-style: none;
        }
        #about .about-path-item {
          position: relative;
          min-width: 0;
          padding-top: var(--s2);
        }
        #about .about-path-node {
          position: absolute;
          top: 0;
          left: 0;
          display: grid;
          width: 10px;
          height: 10px;
          place-items: center;
          border: 1px solid var(--border-strong);
          border-radius: var(--radius-pill);
          background: var(--bg);
          transition: border-color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main);
        }
        #about .about-path-node-current {
          width: 10px;
          height: 10px;
        }
        #about .about-path-node-fill {
          width: 6px;
          height: 6px;
          border-radius: var(--radius-pill);
        }
        #about .about-path-label {
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        #about .about-path-title {
          margin-top: var(--s1);
          color: var(--fg);
          font-family: var(--font-body);
          font-size: 15px;
          font-weight: 600;
          line-height: 1.4;
        }
        #about .about-path-title-current {
          color: var(--accent);
        }
        #about .about-path-meta {
          margin-top: var(--s1);
          color: var(--fg-muted);
          font-family: var(--font-body);
          font-size: 14px;
          line-height: 1.5;
        }
        #about .about-path-period {
          margin-top: var(--s1);
          font-size: 12px;
          line-height: 1.5;
        }
        #about .about-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          border-block: 1px solid var(--border);
          padding-block: var(--s2);
        }
        #about .about-stat {
          min-width: 0;
          padding-inline: var(--s2);
        }
        #about .about-stat + .about-stat {
          border-left: 1px solid var(--border);
        }
        #about .about-stat-value {
          color: var(--fg);
          font-family: var(--font-display);
          font-size: 40px;
          font-variant-numeric: tabular-nums;
          font-weight: var(--font-display-weight);
          line-height: 1.1;
        }
        #about .about-stat-label {
          margin-top: var(--s1);
          font-size: 12px;
          line-height: 1.4;
        }
        #about .about-cta {
          display: flex;
          flex-wrap: wrap;
          gap: var(--s1);
        }
        #about .about-cta-link {
          display: inline-flex;
          min-height: 48px;
          align-items: center;
          justify-content: center;
          gap: var(--s1);
          padding-inline: var(--s2);
          border: 1px solid var(--border);
          border-radius: var(--radius-pill);
          color: var(--fg);
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 600;
          transition:
            border-color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main),
            background-color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main),
            color calc(var(--dur-fast) * var(--motion-scale)) var(--ease-main);
        }
        #about .about-cta-primary {
          border-color: var(--accent);
          background: var(--accent);
          color: var(--accent-fg);
        }
        #about .about-cta-primary:hover,
        #about .about-cta-primary:focus-visible {
          background: color-mix(in srgb, var(--accent) 82%, var(--bg));
        }
        #about .about-cta-secondary:hover,
        #about .about-cta-secondary:focus-visible {
          border-color: var(--accent);
          color: var(--accent);
        }
        #about :is(a, button):focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }
        @media (max-width: 1023px) {
          #about .about-layout {
            display: flex;
            flex-direction: column;
            gap: var(--s3);
          }
          #about .about-heading { order: 1; }
          #about .about-terminal-card {
            position: static;
            order: 2;
            width: 100%;
            max-width: none;
          }
          #about .about-terminal-body {
            min-height: auto;
          }
          #about .about-main {
            order: 3;
            gap: var(--s3);
          }
          #about .about-focus-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          #about .about-focus-card:last-child { grid-column: 1 / -1; }
        }
        @media (max-width: 639px) {
          #about .about-layout { gap: var(--s2); }
          #about .about-heading { order: 1; }
          #about .about-headline {
            font-size: clamp(30px, 8.5vw, 36px);
          }
          #about .about-terminal-body {
            font-size: 12.5px;
          }
          #about .about-project-chip { min-height: 44px; }
          #about .about-main {
            order: 3;
            gap: var(--s3);
          }
          #about .about-focus-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          #about .about-focus-card:last-child { grid-column: auto; }
          #about .about-path-timeline {
            padding-top: 0;
            padding-left: 28px;
          }
          #about .about-path-track-horizontal { display: none; }
          #about .about-path-track-vertical {
            top: 5px;
            bottom: 5px;
            left: 4.5px;
            display: block;
            width: 1px;
          }
          #about .about-path-track-fill {
            transform-origin: center top;
          }
          #about .about-path-list {
            grid-template-columns: minmax(0, 1fr);
            gap: var(--s3);
          }
          #about .about-path-item {
            min-height: 72px;
            padding-top: 0;
            padding-left: var(--s2);
          }
          #about .about-path-node {
            top: 5px;
            left: -28px;
            transform: translateY(-50%);
          }
          #about .about-path-node-current { top: 5px; }
          #about .about-stats { padding-block: var(--s2); }
          #about .about-stat { padding-inline: var(--s1); }
          #about .about-stat-value { font-size: 28px; }
          #about .about-stat-label { font-size: 11px; }
          #about .about-cta { flex-direction: column; }
          #about .about-cta-link { width: 100%; min-width: 0; }
          #about .about-cta-projects { min-height: 52px; }
        }
        @media (prefers-reduced-motion: reduce) {
          #about .about-terminal-link,
          #about .about-focus-card,
          #about .about-project-chip,
          #about .about-path-node,
          #about .about-cta-link { transition: none; }
        }
      `}</style>

      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <div className="about-layout">
          <header className="about-heading">
            <motion.p {...reveal(0)} className="about-eyebrow">
              <span aria-hidden="true">/</span>
              {about.eyebrow}
              <span className="about-eyebrow-line" aria-hidden="true" />
            </motion.p>
            <motion.h2 {...reveal(1)} id="about-heading" className="about-headline">
              {headlineIndex < 0 ? about.headline : (
                <>
                  {headlineBefore}
                  <span className="about-headline-accent">{about.headlineAccent}</span>
                  {headlineAfter}
                </>
              )}
            </motion.h2>
          </header>

          <TerminalProfile
            motionDisabled={motionDisabled}
            motionScale={motionSettings.motionScale}
          />

          <div className="about-main">
            <motion.p {...reveal(2)} className="about-story">
              {about.story}
            </motion.p>

            <section aria-labelledby="about-focus-heading">
              <motion.h3 {...reveal(3)} id="about-focus-heading" className="about-section-label">
                {about.focusHeading}
              </motion.h3>
              <div className="about-focus-grid">
                {focusCards.map((focus, index) => (
                  <motion.article
                    key={focus.title}
                    {...reveal(index + 4)}
                    className="about-focus-card"
                  >
                    <span className="about-focus-number">{String(index + 1).padStart(2, "0")}</span>
                    <h4 className="about-focus-title">{focus.title}</h4>
                    <p className="about-focus-text">{focus.text}</p>
                    {focus.projectEntries.length > 0 && (
                      <div className="about-project-chips">
                        {focus.projectEntries.map((project) => (
                          <button
                            key={project.id}
                            type="button"
                            aria-label={`${about.focusCardLabel} ${project.title}`}
                            className="about-project-chip"
                            onClick={() => requestProjectOpen(project.id)}
                          >
                            <span>{project.title}</span>
                            <ArrowUpRight size={14} aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.article>
                ))}
              </div>
            </section>

            <motion.section
              {...reveal(7)}
              ref={pathRef}
              aria-labelledby="about-path-heading"
              aria-label={about.accessibility.careerPath}
            >
              <h3 id="about-path-heading" className="about-section-label">
                {about.pathHeading}
              </h3>
              <div className="about-path-timeline">
                <div aria-hidden="true" className="about-path-track about-path-track-horizontal">
                  <motion.span
                    className="about-path-track-fill"
                    style={{ scaleX: motionDisabled ? 1 : scrollYProgress }}
                  />
                </div>
                <div aria-hidden="true" className="about-path-track about-path-track-vertical">
                  <motion.span
                    className="about-path-track-fill"
                    style={{ scaleY: motionDisabled ? 1 : scrollYProgress }}
                  />
                </div>
                <ol aria-label={about.accessibility.careerPath} className="about-path-list">
                  {about.path.map((item, index) => {
                    const isCurrent = index === about.path.length - 1;
                    return (
                      <li key={`${item.label}-${item.title}`} className="about-path-item">
                        <PathNode
                          progress={scrollYProgress}
                          threshold={index / Math.max(about.path.length - 1, 1)}
                          isCurrent={isCurrent}
                          motionDisabled={motionDisabled}
                          motionSettings={motionSettings}
                        />
                        <p className="about-path-label">{item.label}</p>
                        <h4 className={`about-path-title${isCurrent ? " about-path-title-current" : ""}`}>
                          {item.title}
                        </h4>
                        <p className="about-path-meta">{item.meta}</p>
                        {item.period && <p className="about-path-period">{item.period}</p>}
                      </li>
                    );
                  })}
                </ol>
              </div>
            </motion.section>

            <motion.section
              {...reveal(8)}
              aria-label={about.accessibility.statistics}
              className="about-stats"
            >
              {statistics.map((stat) => (
                <div className="about-stat" key={stat.label}>
                  <p className="about-stat-value">
                    <CountUp value={stat.value} motionDisabled={motionDisabled} motionSettings={motionSettings} />
                  </p>
                  <p className="about-stat-label">{stat.label}</p>
                </div>
              ))}
            </motion.section>

            <motion.div {...reveal(9)} className="about-cta">
              <a
                href="#projects"
                onClick={(event) => scrollToProjects(event, motionDisabled)}
                className="about-cta-link about-cta-primary about-cta-projects"
              >
                {about.actions.projects}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              {siteProfile.links.email && (
                <a href={siteProfile.links.email} className="about-cta-link about-cta-secondary">
                  <Mail size={15} aria-hidden="true" />
                  {about.actions.email}
                </a>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
