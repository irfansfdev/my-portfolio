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
import { Check, Code2, MapPin, Sparkles } from "lucide-react";
import { PROJECT_COUNT } from "./Projects";

const ABOUT_CONFIG = {
  sectionLabel: "/ 03 — ABOUT",
  statement: [
    { text: "I'm a full stack developer who builds complete products, from the database to the last pixel. I care about fast, clean code and interfaces that feel effortless, where " },
    { text: "performance", accent: true },
    { text: " and " },
    { text: "thoughtful motion", accent: true },
    { text: " work together." },
  ],
  heading: {
    before: "Code is my ",
    accent: "craft",
    after: ", not just my job.",
  },
  paragraph:
    "My problem-solving approach is rooted in clean, maintainable architecture — componentized systems that scale gracefully as products grow. Every project is an opportunity to push a little further on speed, accessibility, and delight.",
  stats: {
    projects: "PROJECTS",
    coreStackLabel: "CORE STACK",
    coreStack: "React / Next.js",
    coreStackCaption: "Plus Laravel and Django",
    basedInLabel: "BASED IN",
    basedIn: "Karachi, PK",
    projectsCaption: "Built and showcased here",
    basedInCaption: "Open to remote roles",
  },
  statusCard: {
    label: "STATUS",

    info: [
      { label: "Focus", value: "Full-stack web apps", icon: "code" },
      { label: "Exploring", value: "AI agents and automation", icon: "sparkles" },
      { label: "Open to", value: "Karachi, Lahore, Islamabad, Remote", icon: "location" },
    ],
  },
  actions: {
    projects: "View projects",
    contact: "Contact",
    cv: "View CV",
  },
  accessibility: {
    profileHighlights: "Profile highlights",
    marquee: "Portfolio role marquee",
  },
  journeyTitle: "Education & journey",
  journey: [
    {
      label: "Education",
      title: "Bachelor in Computer Science",
      subtitle: "Iqra University",
      meta: ["2026", "GPA 3.14"],
    },
    {
      label: "Internship",
      title: "Information Technology Services",
      subtitle: "",
      meta: ["Completed"],
    },
    {
      label: "NOW",
      title: "Open to junior full-stack developer roles",
      subtitle: "",
      meta: [],
      current: true,
    },
  ],
  marqueeText: "FULL STACK DEVELOPER  /  UI ENGINEER  /  PROBLEM SOLVER  /  ",
  cvUrl: "",
} as const;

const statementWords = ABOUT_CONFIG.statement.flatMap((segment) =>
  segment.text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((text) => ({ text, accent: "accent" in segment && segment.accent })),
);
const MARQUEE_FONT_CLASS =
  "text-[clamp(2rem,4.2vw,4rem)] max-[639px]:text-[clamp(1.5rem,7vw,2.5rem)]";
const MARQUEE_ITEMS = [
  { text: "FULL STACK DEVELOPER" },
  { text: "UI ENGINEER", accent: true },
  { text: "PROBLEM SOLVER" },
] as const;

function MarqueeSequence({ row }: { row: "outline" | "fill" }) {
  return (
    <span className={`about-marquee-sequence about-marquee-sequence-${row}`} aria-hidden="true">
      {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
        <span className="about-marquee-group" key={`${item.text}-${index}`}>
          <span className={`about-marquee-item ${item.accent ? "about-marquee-item-accent" : ""}`}>
            {item.text}
          </span>
          <span className="about-marquee-separator" aria-hidden="true">◆</span>
        </span>
      ))}
    </span>
  );
}

function MarqueeStyleRules() {
  return (
    <style>{`
      @keyframes about-marquee-forward {
        from { transform: translateX(0); }
        to { transform: translateX(-50%); }
      }
      @keyframes about-marquee-backward {
        from { transform: translateX(-50%); }
        to { transform: translateX(0); }
      }
      #about .about-marquee-track {
        animation-timing-function: linear;
        animation-iteration-count: infinite;
        will-change: transform;
      }
      #about .about-marquee-forward { animation-name: about-marquee-forward; }
      #about .about-marquee-backward { animation-name: about-marquee-backward; }
      #about .about-marquee-sequence {
        display: flex;
        align-items: center;
      }
      #about .about-marquee-group {
        display: inline-flex;
        flex: none;
        align-items: center;
      }
      #about .about-marquee-item {
        cursor: default;
        transition:
          color 0.3s cubic-bezier(0.76, 0, 0.24, 1),
          -webkit-text-stroke-color 0.3s cubic-bezier(0.76, 0, 0.24, 1);
      }
      #about .about-marquee-sequence-outline .about-marquee-item {
        color: transparent;
        -webkit-text-stroke: 1px var(--theme-primary-light);
      }
      #about .about-marquee-sequence-fill .about-marquee-item {
        color: var(--theme-primary);
        -webkit-text-stroke: 0;
      }
      #about .about-marquee-track {
        --about-marquee-duration: 50s;
        animation-duration: var(--about-marquee-duration);
      }
      #about .about-marquee-separator {
        margin: 0 0.48em;
        font-size: 0.23em;
        -webkit-text-stroke: 0;
      }
      #about .about-marquee-sequence-outline .about-marquee-separator {
        color: var(--theme-primary-light);
      }
      #about .about-marquee-sequence-fill .about-marquee-separator {
        color: var(--theme-primary);
      }
      #about .about-marquee-sequence-outline .about-marquee-item:hover,
      #about .about-marquee-sequence-outline .about-marquee-item:focus-visible {
        color: var(--theme-primary);
        -webkit-text-stroke: 0;
      }
      #about .about-marquee-sequence-fill .about-marquee-item:hover,
      #about .about-marquee-sequence-fill .about-marquee-item:focus-visible {
        color: transparent;
        -webkit-text-stroke: 1px var(--theme-primary-light);
      }
      #about .about-marquee-sequence-outline:has(.about-marquee-item:hover) .about-marquee-separator,
      #about .about-marquee-sequence-outline:has(.about-marquee-item:focus-visible) .about-marquee-separator {
        color: var(--theme-primary);
      }
      #about .about-marquee-sequence-fill:has(.about-marquee-item:hover) .about-marquee-separator,
      #about .about-marquee-sequence-fill:has(.about-marquee-item:focus-visible) .about-marquee-separator {
        color: var(--theme-primary-light);
      }
      #about .about-marquee:hover .about-marquee-track,
      #about .about-marquee:focus-within .about-marquee-track {
        animation-play-state: paused;
      }
      @media (prefers-reduced-motion: reduce) {
        #about .about-marquee-track {
          animation: none;
          transform: none;
          will-change: auto;
        }
      }
    `}</style>
  );
}

function RevealedWord({
  text,
  accent,
  progress,
  range,
  complete,
}: {
  text: string;
  accent?: boolean;
  progress: MotionValue<number>;
  range: [number, number];
  complete: boolean;
}) {
  const opacity = useTransform(progress, range, [0.28, 1]);
  const y = useTransform(progress, range, [3, 0]);
  const underline = useTransform(progress, range, [0, 1]);

  return (
    <motion.span
      style={{ opacity: complete ? 1 : opacity, y: complete ? 0 : y }}
      className={`relative mr-[0.28em] inline-block ${accent ? "text-gradient" : "text-(--text-primary)"}`}
    >
      {text}
      {accent && (
        <motion.span
          aria-hidden="true"
          style={{ scaleX: complete ? 1 : underline }}
          className="absolute -bottom-[0.08em] left-0 h-[2px] w-full origin-left rounded-full bg-(--theme-primary)"
        />
      )}
    </motion.span>
  );
}

function RevealingStatement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const completedRef = useRef(false);
  const [complete, setComplete] = useState(false);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "end 50%"],
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (value >= 1 && !completedRef.current) {
      completedRef.current = true;
      setComplete(true);
    }
  });

  return (
    <p
      ref={ref}
      className="about-statement min-w-0 font-display font-medium tracking-tight text-[clamp(1.5rem,2vw,1.75rem)] leading-[1.3] max-[639px]:text-[clamp(1.15rem,5.2vw,1.5rem)] max-[639px]:leading-[1.35]"
    >
      {statementWords.map((word, index) => (
        <RevealedWord
          key={`${word.text}-${index}`}
          text={word.text}
          accent={word.accent}
          progress={scrollYProgress}
          range={[index / statementWords.length, Math.min(1, (index + 1) / statementWords.length)]}
          complete={complete}
        />
      ))}
    </p>
  );
}

function StaticStatement() {
  return (
    <p
      className="about-statement min-w-0 font-display font-medium tracking-tight text-(--text-primary) text-[clamp(1.5rem,2vw,1.75rem)] leading-[1.3] max-[639px]:text-[clamp(1.15rem,5.2vw,1.5rem)] max-[639px]:leading-[1.35]"
    >
      {ABOUT_CONFIG.statement.map((segment, index) => (
        <span key={index} className={"accent" in segment && segment.accent ? "text-gradient" : undefined}>
          {segment.text}
        </span>
      ))}
    </p>
  );
}

function StatusCard({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div
      className="about-status-card flex min-w-0 flex-col gap-1.5 rounded-2xl border p-3.5 sm:p-3"
      style={{
        borderColor: "color-mix(in srgb, var(--theme-primary) 22%, var(--glass-border))",
        backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, var(--theme-bg-darkest))",
        backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 10%, transparent) 1px, transparent 1px)",
        backgroundSize: "16px 16px",
        boxShadow: "inset 0 0 28px color-mix(in srgb, var(--theme-primary) 5%, transparent)",
      }}
    >
      <style>{`
        #about .about-status-card {
          transition: border-color 220ms ease, box-shadow 220ms ease;
        }
        #about .about-status-card:hover {
          border-color: color-mix(in srgb, var(--theme-primary) 48%, var(--glass-border));
          box-shadow: inset 0 0 28px color-mix(in srgb, var(--theme-primary) 8%, transparent),
            0 0 18px color-mix(in srgb, var(--theme-primary) 14%, transparent);
        }
      `}</style>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 font-mono text-xs font-semibold tracking-[0.18em] text-(--text-secondary) max-[639px]:text-[13px]">
          {ABOUT_CONFIG.statusCard.label}
        </p>
        <div className="flex min-w-0 items-center gap-2">
          <motion.span
            aria-hidden="true"
            animate={reducedMotion ? undefined : { opacity: [0.65, 1, 0.65], scale: [0.9, 1, 0.9] }}
            transition={reducedMotion ? undefined : { duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="h-2 w-2 shrink-0 rounded-full bg-(--theme-success)"
          />
          <p className="min-w-0 text-wrap-balance text-right font-display text-[15px] font-semibold leading-snug text-(--text-primary) max-[639px]:text-sm">
            {ABOUT_CONFIG.statusCard.status}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        {ABOUT_CONFIG.statusCard.info.map((item) => {
          const Icon = item.icon === "code" ? Code2 : item.icon === "sparkles" ? Sparkles : MapPin;
          return (
            <div
              key={item.label}
              className="flex min-w-0 items-center gap-2"
            >
              <span
                className="grid h-5 w-5 shrink-0 place-items-center rounded-md"
                style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 10%, transparent)" }}
              >
                <Icon size={14} aria-hidden="true" className="text-(--theme-primary-light)" />
              </span>
              <p className="min-w-0 font-display text-sm leading-snug text-(--text-primary) max-[639px]:text-[13px]">
                <span className="font-mono text-xs font-medium text-(--text-secondary) max-[639px]:text-[13px]">
                  {item.label}:
                </span>{" "}
                <span className="text-[15px]">
                  {item.value}
                </span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProjectCount({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const count = useMotionValue(0);
  const display = useTransform(count, (value) => String(Math.round(value)).padStart(2, "0"));

  useEffect(() => {
    if (!inView || reducedMotion) return;
    const controls = animate(count, PROJECT_COUNT, { duration: 0.75, ease: "easeOut" });
    return () => controls.stop();
  }, [count, inView, reducedMotion]);

  useEffect(() => {
    if (inView && reducedMotion) count.set(PROJECT_COUNT);
  }, [count, inView, reducedMotion]);

  return <motion.span ref={ref}>{reducedMotion ? String(PROJECT_COUNT).padStart(2, "0") : display}</motion.span>;
}

function StatTiles({ reducedMotion }: { reducedMotion: boolean }) {
  const tiles = [
    {
      label: ABOUT_CONFIG.stats.projects,
      value: <ProjectCount reducedMotion={reducedMotion} />,
      caption: ABOUT_CONFIG.stats.projectsCaption,
    },
    {
      label: ABOUT_CONFIG.stats.coreStackLabel,
      value: ABOUT_CONFIG.stats.coreStack,
      caption: ABOUT_CONFIG.stats.coreStackCaption,
    },
    {
      label: ABOUT_CONFIG.stats.basedInLabel,
      value: ABOUT_CONFIG.stats.basedIn,
      caption: ABOUT_CONFIG.stats.basedInCaption,
    },
  ];

  return (
    <div
      className="about-stat-grid grid min-w-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-3"
      aria-label={ABOUT_CONFIG.accessibility.profileHighlights}
    >
      <style>{`
        #about .about-stat-value {
          font-size: clamp(1.35rem, 2.6vw, 2.1rem);
          line-height: 1.1;
          letter-spacing: -0.045em;
          min-width: 0;
          overflow-wrap: anywhere;
          text-wrap: balance;
        }
        #about .about-stat-caption {
          min-width: 0;
          overflow-wrap: anywhere;
          text-wrap: balance;
          transform: scaleX(0.9);
          transform-origin: left center;
        }
        @media (max-width: 639px) {
          #about .about-stat-value {
            font-size: clamp(1.15rem, 5.4vw, 1.5rem);
          }
          #about .about-stat-tile {
            padding: 12px 14px;
          }
          #about .about-stat-caption {
            transform: none;
          }
        }
        @media (min-width: 640px) and (max-width: 1023px) {
          #about .about-stat-value {
            font-size: clamp(1.1rem, 2.8vw, 1.6rem);
          }
        }
      `}</style>
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className="about-stat-tile flex h-full min-w-0 flex-col gap-1.5 rounded-xl border px-3.5 py-3 sm:gap-2 sm:p-4"
          style={{
            borderColor: "color-mix(in srgb, var(--theme-primary) 18%, var(--glass-border))",
            borderTopWidth: "2px",
            borderTopColor: "var(--theme-primary)",
            backgroundColor: "color-mix(in srgb, var(--theme-primary) 4%, var(--theme-bg-darkest))",
          }}
        >
          <p className="font-mono text-xs font-medium tracking-[0.1em] text-(--text-secondary)">
            {tile.label}
          </p>
          <p className="about-stat-value min-w-0 font-display font-bold tabular-nums text-(--text-primary)">
            {tile.value}
          </p>
          <p className="about-stat-caption mt-auto font-mono text-xs text-(--text-secondary)">
            {tile.caption}
          </p>
        </div>
      ))}
    </div>
  );
}

function JourneyTimeline({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="min-w-0">
      <h3 className="font-display text-xl font-bold text-(--text-primary) max-[639px]:text-lg sm:text-2xl">
        {ABOUT_CONFIG.journeyTitle}
      </h3>
      <ol className="mt-5 grid" style={{ rowGap: "clamp(14px, 2.4svh, 24px)" }}>
        {ABOUT_CONFIG.journey.map((item, index) => {
          const current = "current" in item && item.current;
          const nextItem = ABOUT_CONFIG.journey[index + 1];
          const nextCurrent = nextItem && "current" in nextItem && nextItem.current;

          return (
            <motion.li
              key={item.label}
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: reducedMotion ? 0 : 0.35, delay: reducedMotion ? 0 : index * 0.1, ease: "easeOut" }}
              className="grid min-w-0 grid-cols-[32px_minmax(0,1fr)] items-stretch gap-3"
            >
              <div className="relative">
                {!current && index < ABOUT_CONFIG.journey.length - 1 && (
                  <motion.span
                    aria-hidden="true"
                    initial={reducedMotion ? false : { scaleY: 0 }}
                    whileInView={reducedMotion ? undefined : { scaleY: 1 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: reducedMotion ? 0 : 0.75, ease: "easeOut" }}
                    className="absolute left-[15px] top-2 z-0 w-0.5 origin-top rounded-full"
                    style={{
                      height: `calc(100% + clamp(14px, 2.4svh, 24px)${nextCurrent ? " + 8px" : ""})`,
                      backgroundImage: "linear-gradient(to bottom, var(--theme-primary), var(--theme-success))",
                    }}
                  />
                )}
                <motion.span
                  aria-hidden="true"
                  className={`absolute left-2 z-10 grid h-4 w-4 place-items-center rounded-full border-2 ${
                    current ? "top-2" : "top-0"
                  }`}
                  animate={current && !reducedMotion ? { scale: [1, 1.18, 1], opacity: [0.7, 1, 0.7] } : undefined}
                  transition={current && !reducedMotion ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" } : undefined}
                  style={{
                    borderColor: current ? "var(--theme-success)" : "var(--theme-primary)",
                    backgroundColor: "var(--theme-bg-darkest)",
                  }}
                >
                  {current ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-(--theme-success)" />
                  ) : (
                    <Check size={9} aria-hidden="true" className="text-(--theme-primary)" />
                  )}
                </motion.span>
              </div>
              <div
                className={`about-journey-content min-w-0 wrap-anywhere ${current ? "rounded-xl border p-3" : ""}`}
                style={current ? {
                  borderColor: "color-mix(in srgb, var(--theme-success) 24%, var(--glass-border))",
                  backgroundColor: "color-mix(in srgb, var(--theme-success) 5%, var(--theme-bg-darkest))",
                } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 font-mono text-xs font-medium uppercase tracking-[0.14em] text-(--text-secondary)">
                    {item.label}
                  </p>
                  {current && (
                    <span className="min-w-0 rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.1em] text-(--theme-success) max-[639px]:text-xs" style={{ borderColor: "color-mix(in srgb, var(--theme-success) 40%, var(--glass-border))" }}>
                      NOW
                    </span>
                  )}
                </div>
                <h4 className="mt-1 min-w-0 font-display text-base font-semibold leading-snug text-(--text-primary) max-[639px]:text-[15px]">
                  {item.title}
                </h4>
                {item.subtitle && (
                  <p className="mt-1 min-w-0 text-sm leading-relaxed text-(--text-secondary) max-[639px]:text-[13px]">
                    {item.subtitle}
                  </p>
                )}
                {item.meta.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.meta.map((meta) => (
                      <span key={meta} className="min-w-0 wrap-anywhere rounded-md border px-2 py-1 font-mono text-xs text-(--text-secondary)" style={{ borderColor: "var(--glass-border)" }}>
                        {meta}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

function AnimatedMarquee() {
  const maskImage = "linear-gradient(to right, transparent 0, #000 12%, #000 88%, transparent 100%)";

  return (
    <div role="region" className="about-marquee min-w-0 overflow-hidden border-y py-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--theme-primary-light) sm:py-6" style={{ borderColor: "var(--glass-border)", maskImage, WebkitMaskImage: maskImage }} tabIndex={0} aria-label={ABOUT_CONFIG.accessibility.marquee}>
      <p className="sr-only">{ABOUT_CONFIG.marqueeText}</p>
      <MarqueeStyleRules />
      <div
        aria-hidden="true"
        className={`about-marquee-track about-marquee-forward flex w-max whitespace-nowrap ${MARQUEE_FONT_CLASS} font-display font-extrabold leading-none`}
      >
        <MarqueeSequence row="outline" />
        <MarqueeSequence row="outline" />
      </div>
      <div
        aria-hidden="true"
        className={`about-marquee-track about-marquee-backward mt-1 flex w-max whitespace-nowrap sm:mt-3 ${MARQUEE_FONT_CLASS} font-display font-extrabold leading-none`}
      >
        <MarqueeSequence row="fill" />
        <MarqueeSequence row="fill" />
      </div>
    </div>
  );
}

function StaticMarquee() {
  const text = ABOUT_CONFIG.marqueeText.trim();
  const maskImage = "linear-gradient(to right, transparent 0, #000 12%, #000 88%, transparent 100%)";

  return (
    <div className="about-marquee min-w-0 overflow-hidden border-y py-4 sm:py-6" style={{ borderColor: "var(--glass-border)", maskImage, WebkitMaskImage: maskImage }}>
      <p className="sr-only">{text}</p>
      <MarqueeStyleRules />
      <div aria-hidden="true" className={`space-y-1 break-words font-display font-extrabold leading-none ${MARQUEE_FONT_CLASS}`}>
        <div className="about-marquee-static-row about-marquee-sequence-outline"><MarqueeSequence row="outline" /></div>
        <div className="about-marquee-static-row about-marquee-sequence-fill"><MarqueeSequence row="fill" /></div>
      </div>
    </div>
  );
}

function ScrollMarquee({ reducedMotion }: { reducedMotion: boolean }) {
  return reducedMotion ? <StaticMarquee /> : <AnimatedMarquee />;
}

function scrollToAnchor(
  event: MouseEvent<HTMLAnchorElement>,
  id: string,
  reducedMotion: boolean,
) {
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
}

export default function About() {
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative w-full overflow-hidden pt-5 md:pt-20"
      style={{ paddingBottom: "clamp(2rem, 3vw, 2.5rem)" }}
    >
      <style>{`
        #about .about-content-grid {
          row-gap: clamp(32px, 5svh, 56px);
        }
        #about .about-content-grid > *,
        #about .about-content-grid .grid {
          min-width: 0;
        }
        #about .about-content-grid :is(.about-statement, #about-heading, p, h2, h3, h4, a, span) {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        #about .about-content-grid :is(.about-status-card, .about-stat-tile, .about-journey-content),
        #about .about-content-grid :is(.about-status-card, .about-stat-tile, .about-journey-content) :is(p, h2, h3, h4, span) {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        #about .about-content-grid :is(.about-statement, #about-heading, .about-stat-value, .about-journey-content h4) {
          text-wrap: balance;
        }
        @media (max-width: 639px) {
          #about .about-content-grid {
            row-gap: clamp(20px, 3.5svh, 32px);
          }
        }
      `}</style>
      <div className="relative z-10 mx-auto min-w-0 max-w-[1500px] px-5 md:px-10">
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reducedMotion ? 0 : 0.35, ease: "easeOut" }}
          className="mb-6 flex items-center gap-4 font-mono text-xs uppercase tracking-[0.3em] text-gradient"
        >
          {ABOUT_CONFIG.sectionLabel}
          <span className="h-px w-12 bg-(--glass-border)" aria-hidden="true" />
        </motion.p>

        <div className="about-content-grid grid min-w-0">
          <div className="grid min-w-0 grid-cols-12 gap-x-5 gap-y-6 lg:gap-x-8">
            <div className="col-span-12 min-w-0 self-center lg:col-span-7">
              {reducedMotion ? <StaticStatement /> : <RevealingStatement />}
            </div>
            <div className="col-span-12 min-w-0 self-center lg:col-span-5">
              <StatusCard reducedMotion={reducedMotion} />
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-12 items-start gap-x-5 gap-y-10 lg:gap-x-8">
            <div className="col-span-12 min-w-0 lg:col-span-5">
              <h2 id="about-heading" className="font-display text-[clamp(1.75rem,3.5vw,3rem)] font-bold leading-[1.12] text-(--text-primary) max-[639px]:text-[clamp(1.4rem,6.4vw,1.9rem)]">
                {ABOUT_CONFIG.heading.before}
                <span className="text-gradient">{ABOUT_CONFIG.heading.accent}</span>
                {ABOUT_CONFIG.heading.after}
              </h2>
              <p className="mt-4 min-w-0 text-base leading-[1.7] text-(--text-secondary) max-[639px]:text-[0.95rem]">
                {ABOUT_CONFIG.paragraph}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#projects"
                  onClick={(event) => scrollToAnchor(event, "projects", reducedMotion)}
                  className="inline-flex min-h-10 items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold text-(--text-primary) transition-colors hover:bg-(--theme-bg-darker) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light) max-[639px]:text-[13px]"
                  style={{ borderColor: "var(--theme-primary)" }}
                >
                  {ABOUT_CONFIG.actions.projects}
                </a>
                <a
                  href="#contact"
                  onClick={(event) => scrollToAnchor(event, "contact", reducedMotion)}
                  className="inline-flex min-h-10 items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold text-(--text-primary) transition-colors hover:bg-(--theme-bg-darker) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light) max-[639px]:text-[13px]"
                  style={{ borderColor: "var(--glass-border)" }}
                >
                  {ABOUT_CONFIG.actions.contact}
                </a>
                {ABOUT_CONFIG.cvUrl && (
                  <a
                    href={ABOUT_CONFIG.cvUrl}
                    className="inline-flex min-h-10 items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold text-(--text-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light) max-[639px]:text-[13px]"
                    style={{ borderColor: "var(--glass-border)" }}
                  >
                    {ABOUT_CONFIG.actions.cv}
                  </a>
                )}
              </div>
            </div>

            <div className="col-span-12 min-w-0 lg:col-span-7">
              <JourneyTimeline reducedMotion={reducedMotion} />
            </div>
          </div>

          <StatTiles reducedMotion={reducedMotion} />
          <ScrollMarquee reducedMotion={reducedMotion} />
        </div>
      </div>
    </section>
  );
}
