import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Film, FileText, FolderKanban, Mail, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import OrbitStack from "./OrbitStack";
import GithubIcon from "./icons/GithubIcon";
import LinkedinIcon from "./icons/LinkedinIcon";
import { useIntro } from "./IntroProvider";
import { PROJECT_COUNT } from "./Projects";
import { skills } from "./Skills";
import { siteProfile } from "../data/profile";

type HeroMotionTokens = {
  slowSeconds: number;
  staggerSeconds: number;
  motionScale: number;
  ease: [number, number, number, number];
};

function getHeroMotionTokens(): HeroMotionTokens {
  const style = getComputedStyle(document.documentElement);
  const readSeconds = (token: string) => {
    const value = style.getPropertyValue(token).trim();
    const amount = Number.parseFloat(value);
    if (!Number.isFinite(amount)) throw new Error(`Missing or invalid theme token: ${token}`);
    if (value.endsWith("ms")) return amount / 1000;
    if (value.endsWith("s")) return amount;
    throw new Error(`Theme token ${token} must use a time unit.`);
  };
  const motionScale = Number.parseFloat(style.getPropertyValue("--motion-scale"));
  const easing = style.getPropertyValue("--ease-main").match(/cubic-bezier\(([^)]+)\)/);
  const points = easing?.[1].split(",").map((point) => Number.parseFloat(point.trim()));
  if (!Number.isFinite(motionScale)) throw new Error("Missing or invalid theme token: --motion-scale");
  if (!points || points.length !== 4 || points.some((point) => !Number.isFinite(point))) {
    throw new Error("Theme token --ease-main must be a cubic-bezier value.");
  }
  return {
    slowSeconds: readSeconds("--dur-slow"),
    staggerSeconds: readSeconds("--dur-stagger"),
    motionScale,
    ease: points as HeroMotionTokens["ease"],
  };
}

function MagneticButton({
  children,
  className,
  href,
  target,
  rel,
}: {
  children: React.ReactNode;
  className?: string;
  href: string;
  target?: string;
  rel?: string;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  const handleMouse = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    el.style.setProperty("--magnetic-x", `${x * 0.35}px`);
    el.style.setProperty("--magnetic-y", `${y * 0.35}px`);
  };
  const reset = () => {
    if (ref.current) {
      ref.current.style.setProperty("--magnetic-x", "0px");
      ref.current.style.setProperty("--magnetic-y", "0px");
    }
  };

  return (
    <a
      ref={ref}
      href={href}
      target={target}
      rel={rel}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      className={`magnetic-btn ${className}`}
    >
      {children}
    </a>
  );
}

const proofTechnologyOrder = ["Next.js", "Supabase", "Django", "Laravel", "Tailwind CSS"];
const proofTechnologies = proofTechnologyOrder
  .filter((name) => skills.some((skill) => skill.name === name))
  .slice(0, 4)
  .map((name) => name === "Tailwind CSS" ? "Tailwind" : name);

const profileSocialLinks = [
  { icon: GithubIcon, href: siteProfile.links.github, label: "GitHub" },
  { icon: LinkedinIcon, href: siteProfile.links.linkedin, label: "LinkedIn" },
  { icon: Mail, href: siteProfile.links.email, label: "Email" },
].filter((item) => Boolean(item.href));

const featuredProjects = [
  {
    id: "marketplace",
    name: "BabulShops",
    category: "Commerce / Platform",
    headline: "One checkout.\nMany shops.",
    description: "A complete marketplace flow, from storefront to fulfillment.",
    accent: "#35d5e8",
    metric: "4",
    metricLabel: "ROLES",
    items: ["Customer", "Shop Admin", "Rider", "Admin"],
    technologies: "NEXT.JS  /  SUPABASE",
    icon: ShoppingBag,
    bars: [34, 48, 42, 70, 55, 84, 68, 100],
  },
  {
    id: "education",
    name: "Global Education",
    category: "Education / Product",
    headline: "Find your next\nplace to grow.",
    description: "A student portal connecting courses, funding, and opportunity.",
    accent: "#c1ef69",
    metric: "82%",
    metricLabel: "SCHOLARSHIP MATCH",
    items: ["Course finder", "Funding", "Applications"],
    technologies: "REACT  /  POSTGRESQL",
    icon: BookOpen,
    bars: [62, 76, 48, 92, 72, 100, 82, 94],
  },
  {
    id: "movies",
    name: "Movie Recommendation Engine",
    category: "Discovery / Data",
    headline: "A better pick\nfor tonight.",
    description: "A personal discovery feed shaped around your taste.",
    accent: "#f4b55e",
    metric: "96%",
    metricLabel: "TASTE MATCH",
    items: ["Drama", "Sci-fi", "Mystery"],
    technologies: "REACT  /  API",
    icon: Film,
    bars: [48, 84, 62, 100, 72, 90, 55, 78],
  },
];

export function ProjectShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const tiltX = useSpring(useMotionValue(0), { stiffness: 120, damping: 18, mass: 0.4 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 120, damping: 18, mass: 0.4 });
  const project = featuredProjects[activeIndex];
  const ProjectIcon = project.icon;

  useEffect(() => {
    if (shouldReduceMotion) return;
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % featuredProjects.length);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [shouldReduceMotion]);

  const moveTilt = (event: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    tiltX.set(y * -5);
    tiltY.set(x * 6);
  };

  const resetTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  const selectProject = (index: number) => setActiveIndex((index + featuredProjects.length) % featuredProjects.length);

  return (
    <div className="relative mx-auto w-full max-w-[560px] perspective-[1400px] lg:max-w-none">
      <motion.div
        style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: "preserve-3d" }}
        onMouseMove={moveTilt}
        onMouseLeave={resetTilt}
        className="relative border border-white/15 bg-[#080d13] shadow-[0_30px_100px_rgba(0,0,0,0.45)]"
      >
        <div className="flex h-11 items-center justify-between border-b border-white/10 px-4 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-400/80" />
            <span className="h-2 w-2 rounded-full bg-amber-300/80" />
            <span className="h-2 w-2 rounded-full bg-emerald-300/80" />
          </div>
          <div className="flex items-center gap-2 font-mono text-[9px] text-slate-500 sm:text-[10px]">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: project.accent }} />
            irfan.sfdev@gmail.com / work
          </div>
          <span className="font-mono text-[9px] text-slate-600">LIVE</span>
        </div>

        <div className="p-3 sm:p-5">
          <div className="relative isolate min-h-[300px] overflow-hidden border border-white/10 bg-[#0e151d] p-4 sm:min-h-[350px] sm:p-6">
            <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18]" style={{ backgroundImage: "linear-gradient(to right, rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.1) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
            <motion.div
              key={`wash-${project.id}`}
              initial={shouldReduceMotion ? false : { x: "-100%" }}
              animate={{ x: "150%" }}
              transition={{ duration: shouldReduceMotion ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 bg-linear-to-r from-transparent via-white/5 to-transparent"
            />

            <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.16em] text-slate-500 sm:text-[9px]">
              <span>Selected work</span>
              <span aria-live="polite" className="flex items-center gap-1 border border-white/10 px-2 py-1">
                <span style={{ color: project.accent }}>{activeIndex + 1}</span>
                <span className="text-slate-600">/ 3</span>
              </span>
              <span>Interactive preview</span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={project.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 20, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -12, filter: "blur(3px)" }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
                className="relative"
              >
                <div className="mt-6 flex items-start justify-between gap-3 sm:mt-8">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.15em] sm:text-[9px]" style={{ color: project.accent }}>
                      <ProjectIcon size={13} aria-hidden="true" /> {project.category}
                    </div>
                    <h2 className="font-display mt-3 whitespace-pre-line text-2xl font-bold leading-[0.98] text-white sm:text-4xl">{project.headline}</h2>
                    <p className="mt-2 max-w-[230px] text-[9px] leading-relaxed text-slate-400 sm:mt-3 sm:text-[11px]">{project.description}</p>
                  </div>
                  <div className="hidden border border-white/10 bg-black/20 p-2.5 font-mono text-[8px] leading-relaxed text-slate-500 sm:block">
                    <span className="text-slate-300">const</span> experience =<br />
                    <span className="pl-3" style={{ color: project.accent }}>wellDesigned</span>;
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-[1fr_0.8fr] gap-2 sm:mt-7 sm:gap-3">
                  <div className="border border-white/10 bg-[#080d13]/80 p-2.5 sm:p-3">
                    <div className="mb-2 flex items-center justify-between gap-1 font-mono text-[7px] uppercase tracking-widest text-slate-500 sm:text-[8px]">
                      <span>{project.id === "marketplace" ? "Order activity" : project.id === "education" ? "Study planner" : "Your watchlist"}</span>
                      <span style={{ color: project.accent }}>LIVE</span>
                    </div>
                    {project.id === "movies" ? (
                      <div className="grid grid-cols-3 gap-1.5">
                        {project.items.map((item, index) => (
                          <div key={item} className="flex aspect-[0.78] flex-col justify-end border border-white/10 p-1.5" style={{ background: `linear-gradient(160deg, ${project.accent}${index === 1 ? "66" : "28"}, #111820 74%)` }}>
                            <span className="font-mono text-[6px] uppercase text-slate-300 sm:text-[7px]">{item}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {project.items.map((item, index) => (
                          <div key={item} className="flex items-center gap-2 border border-white/6 bg-white/2.5 px-2 py-1.5">
                            <span className="grid h-5 w-5 shrink-0 place-items-center text-[8px]" style={{ color: project.accent, backgroundColor: `${project.accent}18` }}>{`0${index + 1}`}</span>
                            <span className="min-w-0 flex-1 truncate text-[8px] text-slate-300 sm:text-[9px]">{item}</span>
                            <span className="h-1 w-1 rounded-full" style={{ backgroundColor: project.accent }} />
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 flex h-9 items-end gap-1 border-t border-white/6 pt-2 sm:h-11">
                      {project.bars.map((height, index) => (
                        <motion.span
                          key={`${project.id}-${index}`}
                          initial={{ height: 0 }}
                          animate={{ height: `${height}%` }}
                          transition={{ delay: shouldReduceMotion ? 0 : 0.12 + index * 0.045, duration: shouldReduceMotion ? 0 : 0.42, ease: "easeOut" }}
                          className="flex-1"
                          style={{ backgroundColor: project.accent, opacity: index === project.bars.length - 1 ? 0.9 : 0.34 }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between border border-white/10 bg-[#080d13]/80 p-2.5 sm:p-3">
                    <div>
                      <span className="font-mono text-[7px] uppercase leading-relaxed tracking-widest text-slate-500 sm:text-[8px]">{project.metricLabel}</span>
                      <motion.div
                        key={`metric-${project.id}`}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.35, delay: 0.1 }}
                        className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl"
                      >
                        {project.metric}
                      </motion.div>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      {project.technologies.split("  /  ").map((technology) => (
                        <span key={technology} className="block border-l pl-2 font-mono text-[7px] uppercase tracking-widest text-slate-400 sm:text-[8px]" style={{ borderColor: project.accent }}>{technology}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="absolute bottom-3 right-3 font-mono text-[7px] uppercase tracking-[0.12em] text-slate-600 sm:bottom-4 sm:right-5 sm:text-[8px]">{project.name}</div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 sm:mt-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button type="button" onClick={() => selectProject(activeIndex - 1)} aria-label="Previous project" className="grid h-8 w-8 shrink-0 place-items-center border border-white/10 text-slate-400 transition hover:border-white/30 hover:text-white">
                <ArrowLeft size={13} />
              </button>
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                {featuredProjects.map((item, index) => (
                  <button key={item.id} type="button" onClick={() => selectProject(index)} aria-label={`Show ${item.name}`} aria-pressed={activeIndex === index} className="group h-8 flex-1">
                    <span className="relative block h-px overflow-hidden bg-white/15">
                      {activeIndex === index && <motion.span layoutId="project-progress" className="absolute inset-y-0 left-0 w-full origin-left" style={{ backgroundColor: item.accent }} />}
                    </span>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => selectProject(activeIndex + 1)} aria-label="Next project" className="grid h-8 w-8 shrink-0 place-items-center border border-white/10 text-slate-400 transition hover:border-white/30 hover:text-white">
                <ArrowRight size={13} />
              </button>
            </div>
            <a href="#projects" className="flex shrink-0 items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-slate-400 transition-colors hover:text-white sm:text-[9px]">
              All work <ArrowUpRight size={12} />
            </a>
          </div>
        </div>
      </motion.div>

    </div>
  );
}

export default function Hero() {
  const shouldReduceMotion = useReducedMotion();
  const { heroCanAnimate, heroNameVisible } = useIntro();
  const motionStyle = getHeroMotionTokens();
  const motionDisabled = shouldReduceMotion || motionStyle.motionScale === 0;
  const firstName = "MUHAMMAD";
  const lastName = "IRFAN";
  const entrance = (index: number) => ({
    initial: motionDisabled ? false : { opacity: 0, y: 16 },
    animate: motionDisabled || heroCanAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
    transition: {
      delay: motionDisabled ? 0 : index * motionStyle.staggerSeconds * motionStyle.motionScale,
      duration: motionDisabled ? 0 : motionStyle.slowSeconds * motionStyle.motionScale,
      ease: motionStyle.ease,
    },
  });

  return (
    <section
      id="home"
      className="hero-section relative isolate flex min-h-[90svh] w-full items-center overflow-visible px-5 pb-8 pt-[104px] sm:px-8 sm:pt-[108px] md:px-10 md:pb-8 md:pt-[108px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage: "radial-gradient(ellipse at 70% 50%, color-mix(in srgb, var(--accent) 18%, transparent) 0%, transparent 65%), linear-gradient(color-mix(in srgb, var(--accent) 3.5%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--accent) 3.5%, transparent) 1px, transparent 1px)",
          backgroundSize: "auto, 56px 56px, 56px 56px",
          maskImage: "radial-gradient(ellipse at 70% 50%, var(--fg) 0%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse at 70% 50%, var(--fg) 0%, transparent 70%)",
        }}
      />

      <div className="hero-layout relative z-10 mx-auto grid w-full max-w-[1500px] grid-cols-1 items-center gap-14 overflow-visible lg:grid-cols-[minmax(0,1.1fr)_minmax(390px,0.9fr)] xl:gap-20 min-[1580px]:px-10">
        <div className="hero-copy min-w-0 overflow-visible [container-type:inline-size]">
          <motion.div
            {...entrance(0)}
            className="availability-badge mb-6 inline-flex h-[50px] max-w-full items-center gap-3 rounded-2xl border px-3 py-2 font-mono text-[clamp(11px,1.6cqi,12px)] uppercase tracking-[0.12em]"
            style={{
              borderColor: "color-mix(in srgb, var(--hero-accent) 30%, transparent)",
              color: "var(--fg-muted)",
            }}
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span
                aria-hidden="true"
                className="hero-availability-pulse absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: "var(--hero-accent)" }}
              />
              <span
                aria-hidden="true"
                className="relative inline-flex h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: "var(--hero-accent)",
                  boxShadow: "0 0 8px color-mix(in srgb, var(--hero-accent) 70%, transparent)",
                }}
              />
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="availability-copy whitespace-nowrap text-[11px] font-bold tracking-[0.15em] max-[767px]:whitespace-normal">
                AVAILABLE FOR FREELANCE &amp; FULL-TIME
              </span>
              <span className="font-mono text-[11px] tracking-[0.14em] text-(--fg-muted)">
                KARACHI, PAKISTAN
              </span>
            </span>
          </motion.div>

          <h1
            data-hero-heading
            aria-label="Muhammad Irfan"
            className="hero-name font-display select-none font-extrabold"
            style={{
              opacity: heroNameVisible ? 1 : 0,
              whiteSpace: "nowrap",
              overflowWrap: "normal",
              wordBreak: "keep-all",
              letterSpacing: "-0.01em",
              lineHeight: 0.98,
            }}
          >
            <motion.span
              {...entrance(1)}
              className="block whitespace-nowrap leading-[0.9]"
              style={{ color: "var(--accent)" }}
            >
              {firstName}
            </motion.span>
            <motion.span
              {...entrance(2)}
              className="block whitespace-nowrap leading-[0.9]"
              style={{ color: "var(--fg)" }}
            >
              {lastName}.
            </motion.span>
          </h1>

          <div
            className="hero-title-rule mt-6 h-[2px] w-28 rounded-full sm:w-36"
            style={{
              background: "linear-gradient(90deg, var(--hero-accent), transparent)",
              boxShadow: "0 0 16px color-mix(in srgb, var(--hero-accent) 42%, transparent)",
            }}
          />

          <motion.p
            {...entrance(3)}
            className="hero-subtitle mt-6 max-w-xl text-[1.25rem] font-semibold leading-snug text-(--fg) sm:text-[1.8rem]"
          >
            {siteProfile.title} <span style={{ color: "var(--hero-accent)" }}>&amp;</span> Next.js Engineer
          </motion.p>
          <motion.p
            {...entrance(4)}
            className="hero-description mt-3 max-w-[520px] text-lg leading-relaxed text-(--fg-muted) sm:text-xl"
          >
            I build fast, secure, multi-role web apps with Next.js, TypeScript and Supabase.
          </motion.p>

          <motion.div
            {...entrance(5)}
            className="hero-buttons mt-6 grid max-w-[520px] grid-cols-1 gap-3 min-[390px]:grid-cols-2"
          >
            <MagneticButton
              href="#projects"
              className="hero-button hero-button--primary group flex w-full items-center justify-center gap-2 px-4 text-sm font-semibold sm:px-5"
            >
              <FolderKanban size={16} />
              Projects
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </MagneticButton>
            <MagneticButton
              href="/Muhammad_Irfan_CV.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hero-button hero-button--secondary flex w-full items-center justify-center gap-2 px-4 text-sm font-medium sm:px-5"
            >
              <FileText size={16} style={{ color: "var(--hero-accent)" }} />
              View Resume
            </MagneticButton>
          </motion.div>

          <motion.p
            {...entrance(6)}
            className="hero-proof mt-4 font-mono text-[13px] leading-relaxed text-(--fg-muted)"
          >
            {PROJECT_COUNT} projects built · {proofTechnologies.join(" · ")}
          </motion.p>
        </div>

        <OrbitStack />

        <motion.div
          {...entrance(7)}
          className="hero-social mt-8 flex items-center gap-3 border-t pt-5 sm:mt-10"
        >
          <div className="flex items-center gap-2">
            {profileSocialLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                className="hero-social-link"
              >
                <item.icon size={16} aria-hidden="true" />
              </a>
            ))}
          </div>
          <a href="#skills" className="hero-scroll ml-auto flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-(--fg-muted)">
            Scroll to explore <ArrowDown size={13} />
          </a>
        </motion.div>
      </div>
      <style>{`
        #home {
          --hero-accent: var(--accent);
        }

        #home.hero-section {
          background: radial-gradient(ellipse at 74% 48%, color-mix(in srgb, var(--hero-accent) 8%, transparent), transparent 48%);
        }

        #home .rounded-2xl {
          border-radius: var(--radius-lg);
        }

        #home .rounded-full {
          border-radius: var(--radius-pill);
        }

        #home .hero-availability-pulse {
          animation: hero-availability-pulse var(--dur-slow) var(--ease-main) infinite;
        }

        @keyframes hero-availability-pulse {
          0%, 100% { transform: scale(1); opacity: 0.75; }
          50% { transform: scale(1.7); opacity: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          #home .hero-availability-pulse {
            animation: none;
          }
        }

        #home .hero-name {
          font-size: min(clamp(4rem, 18cqi, 11rem), 17dvh);
          line-height: 0.9;
          width: max-content;
          transform: scaleX(0.45);
          transform-origin: left center;
          white-space: nowrap;
          color: var(--fg);
        }

        #home .availability-badge {
          background: color-mix(in srgb, var(--theme-bg-darker) 72%, transparent);
          box-shadow: inset 0 1px color-mix(in srgb, var(--fg) 4%, transparent), 0 8px 24px color-mix(in srgb, var(--bg) 12%, transparent);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }

        #home .hero-button {
          position: relative;
          min-height: 48px;
          overflow: hidden;
          isolation: isolate;
          border-radius: var(--radius-sm);
          transform: translate(var(--magnetic-x, 0px), var(--magnetic-y, 0px));
          transition: transform var(--dur-fast) var(--ease-main);
        }

        #home .hero-button::before {
          position: absolute;
          z-index: -1;
          inset: 0;
          border-radius: inherit;
          background: color-mix(in srgb, var(--hero-accent) 18%, transparent);
          content: "";
          opacity: 0;
          transition: opacity var(--dur-fast) var(--ease-main);
        }

        #home .hero-button:hover {
          transform: translate(var(--magnetic-x, 0px), calc(var(--magnetic-y, 0px) - 2px));
        }

        #home .hero-button:hover::before {
          opacity: 1;
        }

        #home .hero-button:focus-visible {
          outline: 2px solid var(--hero-accent);
          outline-offset: 3px;
        }

        #home .hero-button svg {
          transition-duration: var(--dur-fast);
          transition-timing-function: var(--ease-main);
        }

        #home .hero-button--primary {
          border: 1px solid var(--hero-accent);
          background: var(--hero-accent);
          box-shadow: 0 6px 24px color-mix(in srgb, var(--hero-accent) 27%, transparent);
          color: var(--accent-fg);
        }

        #home .hero-button--secondary {
          border: 1px solid color-mix(in srgb, var(--hero-accent) 38%, transparent);
          background: color-mix(in srgb, var(--theme-bg-darker) 72%, transparent);
          color: var(--fg);
          backdrop-filter: blur(10px);
        }

        #home .hero-social-link,
        #home .hero-scroll:hover {
          color: var(--hero-accent);
        }

        #home .hero-social {
          border-color: var(--border);
        }

        #home .hero-social-link {
          display: grid;
          width: 40px;
          height: 40px;
          place-items: center;
          border: 1px solid var(--border);
          border-radius: var(--radius-pill);
          color: var(--fg-muted);
          transition: border-color var(--dur-fast) var(--ease-main), color var(--dur-fast) var(--ease-main);
        }

        #home .hero-social-link:hover {
          border-color: var(--hero-accent);
          color: var(--hero-accent);
        }

        #home .hero-social-link:focus-visible {
          outline: 2px solid var(--hero-accent);
          outline-offset: 3px;
        }

        @media (min-width: 1024px) {
          #home .hero-layout {
            top: 32px;
            align-items: start;
            grid-template-areas: "copy visual" "social visual";
            grid-template-columns: minmax(0, 1.08fr) minmax(420px, 0.92fr);
            grid-template-rows: auto auto;
            column-gap: clamp(1.5rem, 3vw, 2.75rem);
            row-gap: 0;
          }

          #home .hero-copy {
            grid-area: copy;
          }

          #home .orbit-stack {
            grid-area: visual;
            grid-row: 1 / span 2;
            align-self: start;
          }

          #home .hero-social {
            grid-area: social;
          }
        }

        @media (max-width: 1023px) {
          #home .hero-layout {
            display: flex;
            flex-direction: column;
            align-items: stretch;
            gap: 0;
          }

          #home .hero-social {
            order: 3;
          }

          #home .orbit-stack {
            order: 2;
            margin-top: 32px;
          }
        }

        @media (max-width: 767px) {
          #home.hero-section {
            min-height: auto;
            align-items: flex-start;
            overflow-x: clip;
            padding-top: 80px;
            padding-bottom: 32px;
          }

          #home .hero-copy {
            width: 100%;
          }

          #home .availability-badge {
            align-items: flex-start;
            line-height: 1.7;
          }

          #home .availability-copy {
            white-space: normal;
          }

          #home .hero-social {
            width: 100%;
            gap: 8px;
          }

          #home .hero-social-link {
            display: grid;
            width: 44px;
            height: 44px;
            flex: 0 0 44px;
            place-items: center;
          }

          #home .hero-scroll {
            display: none;
          }
        }

        @media (min-width: 1024px) and (max-height: 800px) {
          #home.hero-section {
            min-height: 100dvh;
            padding-top: calc(64px + 3dvh);
            padding-bottom: 2dvh;
          }

          #home .hero-layout {
            top: 0;
          }

          #home .availability-badge {
            margin-bottom: 2dvh;
          }

          #home .hero-name {
            font-size: min(clamp(4rem, 18cqi, 11rem), 17dvh);
          }

          #home .hero-title-rule {
            margin-top: 2dvh;
          }

          #home .hero-subtitle {
            margin-top: 2dvh;
          }

          #home .hero-description {
            margin-top: 1.5dvh;
          }

          #home .hero-buttons {
            margin-top: 2dvh;
          }

          #home .hero-proof {
            margin-top: 1.5dvh;
          }

          #home .hero-social {
            margin-top: 2dvh;
            padding-top: 1.5dvh;
          }
        }
      `}</style>
    </section>
  );
}