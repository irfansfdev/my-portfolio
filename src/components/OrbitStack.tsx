import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Atom,
  Code2,
  Cpu,
  Database,
  Layers,
  Scan,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { skills } from "./Skills";
import { siteProfile } from "../data/profile";

// ==========================================
// DATA DEFINITIONS & TELEMETRY
// ==========================================

interface TechNode {
  id: string;
  skillName: string;
  name: string;
  category: string;
  version: string;
  angle: number; // degrees around core
  radiusPercent: number; // distance from center (0 to 50%)
  icon: typeof Layers;
  description: string;
  projectLink: string;
  metrics: string;
  role: string;
}

const skillOrder = ["Next.js", "React.js", "TypeScript", "Supabase", "Django", "PHP", "SQL", "Tailwind CSS"];
const nodeAngles = [-60, -10, 40, 90, 140, 190, 240, 290];
const nodeDetails: Record<string, Omit<TechNode, "angle" | "radiusPercent" | "name" | "skillName">> = {
  "Next.js": {
    id: "nextjs",
    category: "Full-Stack Framework",
    version: "App Router",
    icon: Layers,
    description: "Server Components, Server Actions, Dynamic OG, Edge Middleware, ISR caching.",
    projectLink: "BabulShops & MediFlow",
    metrics: "Lighthouse performance",
    role: "Full-Stack Application Core",
  },
  "React.js": {
    id: "react",
    category: "UI Engine",
    version: "Concurrent UI",
    icon: Atom,
    description: "Concurrent rendering, optimistic updates, and interface micro-interactions.",
    projectLink: "ChickBite & all frontends",
    metrics: "Interactive interfaces",
    role: "Reactive Interface",
  },
  TypeScript: {
    id: "typescript",
    category: "Type Safety",
    version: "Strict typing",
    icon: Code2,
    description: "Typed application contracts, reusable schemas, and safer feature development.",
    projectLink: "BabulShops & KeySprint",
    metrics: "End-to-end type safety",
    role: "Application Type Contract",
  },
  Supabase: {
    id: "supabase",
    category: "Cloud Backend & DB",
    version: "PostgreSQL",
    icon: Database,
    description: "Authentication, Row Level Security, Postgres functions, and real-time data.",
    projectLink: "BabulShops",
    metrics: "Real-time data",
    role: "Data Persistence",
  },
  "Tailwind CSS": {
    id: "tailwind",
    category: "Styling System",
    version: "Utility-first CSS",
    icon: Sparkles,
    description: "Responsive interfaces and reusable token-driven styling.",
    projectLink: "Portfolio & FoodWeb",
    metrics: "Responsive UI",
    role: "Visual Engineering",
  },
  PHP: {
    id: "php",
    category: "Backend Language",
    version: "Web applications",
    icon: Code2,
    description: "Server-rendered applications and integrations for data-driven web projects.",
    projectLink: "PHP Store",
    metrics: "Dynamic web features",
    role: "Backend Development",
  },
  SQL: {
    id: "sql",
    category: "Data",
    version: "Relational queries",
    icon: Database,
    description: "Relational data modeling and queries for application workflows.",
    projectLink: "Supabase & Laravel projects",
    metrics: "Structured data",
    role: "Data Modeling",
  },
};

const availableSkillNames = new Set(skills.map((skill) => skill.name));
const orderedSkillNames = skillOrder.filter((name) => availableSkillNames.has(name));
const TECH_NODES: TechNode[] = orderedSkillNames.flatMap((skillName, index) => {
  const details = nodeDetails[skillName];
  if (!details) return [];
  return [{
    ...details,
    skillName,
    name: skillName === "React.js" ? "React" : skillName === "Tailwind CSS" ? "Tailwind" : skillName,
    angle: nodeAngles[index],
    radiusPercent: 44,
  }];
});

function getNodePosition(node: TechNode) {
  const radians = (node.angle * Math.PI) / 180;
  return {
    left: 50 + Math.cos(radians) * node.radiusPercent,
    top: 50 + Math.sin(radians) * node.radiusPercent,
  };
}

function getDurationSeconds(token: string): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount)) throw new Error(`Missing or invalid theme token: ${token}`);
  if (value.endsWith("ms")) return amount / 1000;
  if (value.endsWith("s")) return amount;
  throw new Error(`Theme token ${token} must use a time unit.`);
}

export default function OrbitStack() {
  const orbitRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedTech, setSelectedTech] = useState<TechNode | null>(null);
  const [activeMode, setActiveMode] = useState<"nexus" | "stack">("stack");
  const [isScanning, setIsScanning] = useState(false);
  const [isOrbitActive, setIsOrbitActive] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [motionScaleZero, setMotionScaleZero] = useState(false);
  const [shockwaveRevision, setShockwaveRevision] = useState(0);
  const shockwavesRef = useRef<{ x: number; y: number; r: number; maxR: number; alpha: number }[]>([]);
  const mouseCanvasPos = useRef<{ x: number; y: number }>({ x: -9999, y: -9999 });
  const motionDisabled = prefersReducedMotion || motionScaleZero;
  const inspectorDuration = getDurationSeconds("--dur-fast");

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const readMotionScale = () => {
      const value = Number.parseFloat(getComputedStyle(root).getPropertyValue("--motion-scale"));
      if (!Number.isFinite(value)) throw new Error("Missing or invalid theme token: --motion-scale");
      setMotionScaleZero(value === 0);
    };
    readMotionScale();
    const observer = new MutationObserver(readMotionScale);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "style"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const orbit = orbitRef.current;
    if (!orbit) return;
    let intersects = false;
    const updateActiveState = () => setIsOrbitActive(intersects && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      updateActiveState();
    }, { threshold: 0.1 });
    observer.observe(orbit);
    document.addEventListener("visibilitychange", updateActiveState);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateActiveState);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (canvasRef.current) {
      const cRect = canvasRef.current.getBoundingClientRect();
      mouseCanvasPos.current = {
        x: e.clientX - cRect.left,
        y: e.clientY - cRect.top,
      };
    }
  };

  const handleMouseLeave = () => {
    mouseCanvasPos.current = { x: -9999, y: -9999 };
  };

  const triggerScan = () => {
    if (isScanning) return;
    setIsScanning(true);

    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      shockwavesRef.current.push({
        x: rect.width / 2,
        y: rect.height / 2,
        r: 0,
        maxR: Math.max(rect.width, rect.height) * 0.75,
        alpha: 1,
      });
      setShockwaveRevision((revision) => revision + 1);
    }

    window.setTimeout(() => setIsScanning(false), getDurationSeconds("--dur-orbit-scan") * 1000);
  };

  const handleCoreClick = () => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      shockwavesRef.current.push({
        x: rect.width / 2,
        y: rect.height / 2,
        r: 10,
        maxR: Math.max(rect.width, rect.height) * 0.7,
        alpha: 1,
      });
      setShockwaveRevision((revision) => revision + 1);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    const root = document.documentElement;
    const palette = {
      accent: "",
    };
    const readPalette = () => {
      const previousColor = canvas.style.color;
      canvas.style.color = "var(--accent)";
      palette.accent = getComputedStyle(canvas).color;
      canvas.style.color = previousColor;
      if (!palette.accent) throw new Error("Missing orbit accent token.");
    };
    readPalette();

    let drawFrame: (time: number) => void;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(performance.now());
    };

    interface P3D {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      size: number;
      alpha: number;
      pulseSpeed: number;
      pulseOffset: number;
    }

    const particles: P3D[] = [];
    const desktopParticleCount = 88;
    const radius = 175;

    for (let i = 0; i < desktopParticleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = radius * (0.35 + 0.65 * Math.cbrt(Math.random()));

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      particles.push({
        x,
        y,
        z,
        vx: 0,
        vy: 0,
        size: Math.random() * 2.3 + 0.8,
        alpha: Math.random() * 0.7 + 0.3,
        pulseSpeed: Math.random() * 0.03 + 0.015,
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }

    const angleX = motionDisabled ? 0 : 0.003;
    const angleY = motionDisabled ? 0 : 0.0055;
    const projected: { x: number; y: number; scale: number; particle: P3D }[] = [];
    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      if (!width || !height) return;
      const activeParticleCount = window.innerWidth < 768 ? Math.floor(desktopParticleCount * 0.4) : desktopParticleCount;
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const cx = width / 2;
      const cy = height / 2;
      const fov = 340;
      projected.length = 0;

      const waves = shockwavesRef.current;
      for (let i = waves.length - 1; i >= 0; i--) {
        const sw = waves[i];
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = sw.alpha * 0.65;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (!motionDisabled && isOrbitActive) {
          sw.r += 6.5;
          sw.alpha *= 0.95;
          if (sw.alpha < 0.02 || sw.r > sw.maxR) waves.splice(i, 1);
        }
      }

      const mx = mouseCanvasPos.current.x;
      const my = mouseCanvasPos.current.y;
      for (let i = 0; i < activeParticleCount; i++) {
        const particle = particles[i];
        const x1 = particle.x * cosY - particle.z * sinY;
        const z1 = particle.z * cosY + particle.x * sinY;
        const y1 = particle.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + particle.y * sinX;
        particle.x = x1;
        particle.y = y1;
        particle.z = z2;
        const depth = z2 + fov;
        if (depth > 10) {
          const scale = fov / depth;
          const x2d = cx + x1 * scale + particle.vx;
          const y2d = cy + y1 * scale + particle.vy;
          if (mx > -1000) {
            const dx = x2d - mx;
            const dy = y2d - my;
            const dist = Math.hypot(dx, dy);
            const repelRadius = 85;
            if (dist < repelRadius) {
              const force = (repelRadius - dist) / repelRadius;
              particle.vx += (dx / (dist || 1)) * force * 1.5;
              particle.vy += (dy / (dist || 1)) * force * 1.5;
            }
          }
          particle.vx *= 0.88;
          particle.vy *= 0.88;
          projected.push({ x: x2d, y: y2d, scale, particle });
        }
      }

      const maxDist = 38;
      ctx.lineWidth = 0.65;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.22 * Math.min(a.scale, b.scale);
            ctx.strokeStyle = palette.accent;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      for (let i = 0; i < projected.length; i++) {
        const { x, y, scale, particle } = projected[i];
        const pulse = motionDisabled ? 1 : Math.sin(time * particle.pulseSpeed + particle.pulseOffset) * 0.3 + 0.7;
        const dotRadius = particle.size * scale * pulse;
        const alpha = particle.alpha * Math.min(scale, 1.4);
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.5, dotRadius), 0, Math.PI * 2);
        ctx.fill();
        if (particle.size > 2) {
          ctx.globalAlpha = alpha * 0.25;
          ctx.beginPath();
          ctx.arc(x, y, dotRadius * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    drawFrame = (time) => {
      render(time);
      if (!motionDisabled && isOrbitActive) animId = requestAnimationFrame(drawFrame);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const themeObserver = new MutationObserver(() => {
      readPalette();
      if (motionDisabled || !isOrbitActive) render(performance.now());
    });
    themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    resize();
    if (!motionDisabled && isOrbitActive) animId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [isOrbitActive, motionDisabled, shockwaveRevision]);

  return (
    <div
      ref={orbitRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handleMouseLeave}
      data-active={isOrbitActive}
      data-motion-disabled={motionDisabled}
      className="orbit-stack relative mx-auto w-full max-w-[660px] select-none lg:max-w-none"
    >
      <div className="relative flex w-full flex-col items-center justify-center">
        {/* ======================================================== */}
        {/* TOP STATUS & MODE SELECTOR BAR (HUD HEADER) */}
        {/* ======================================================== */}
        <div
          className="orbit-toolbar relative z-30 mb-3 hidden h-[50px] w-full items-center justify-between gap-2 border px-3 py-2 backdrop-blur-xl md:flex sm:px-5"
          style={{ borderColor: "var(--border)", background: "var(--bg-elevated)", borderRadius: "var(--radius-lg)" }}
        >
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="orbit-status-pulse absolute inline-flex h-full w-full rounded-full opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--accent)", boxShadow: "0 0 8px var(--accent-glow)" }} />
            </span>
            <div className="flex flex-col">
              <span className="font-mono text-[11px] font-bold tracking-wider text-(--fg-muted)">
                DEVELOPER IDENTITY
              </span>
              <span className="font-mono text-[11px] text-(--fg-muted)">
                {siteProfile.title.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 border p-1" style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--bg) 72%, transparent)", borderRadius: "var(--radius-md)" }}>
            {(
              [
                { id: "nexus", label: "Network", icon: Cpu },
                { id: "stack", label: "Stack", icon: Layers },
              ] as const
            ).map((mode) => {
              const Icon = mode.icon;
              const isActive = activeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setActiveMode(mode.id)}
                  aria-label={`Show ${mode.label.toLowerCase()} view`}
                  title={mode.label}
                  aria-pressed={isActive}
                  className="orbit-control flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] font-medium tracking-wider"
                  style={{
                    borderColor: isActive ? "var(--accent)" : "transparent",
                    background: isActive ? "color-mix(in srgb, var(--accent) 15%, transparent)" : "transparent",
                    color: isActive ? "var(--fg)" : "var(--fg-muted)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <Icon size={11} />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={triggerScan}
            aria-label="Run orbit scan"
            title="Scan"
            className={`orbit-control orbit-scan-control flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px]${isScanning ? " is-scanning" : ""}`}
            style={{
              borderColor: isScanning ? "var(--accent-2)" : "color-mix(in srgb, var(--accent) 40%, var(--border))",
              background: isScanning ? "color-mix(in srgb, var(--accent-2) 12%, transparent)" : "color-mix(in srgb, var(--accent) 10%, transparent)",
              color: isScanning ? "var(--fg)" : "var(--fg-muted)",
              borderRadius: "var(--radius-sm)",
            }}
          >
            <Scan size={12} className={isScanning ? "orbit-scan-icon" : ""} />
            <span>Scan</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* MAIN 3D HOLOGRAPHIC STAGE */}
        {/* ======================================================== */}
        <div className="orbit-stage relative isolate flex aspect-square w-full max-w-[540px] items-center justify-center overflow-visible [perspective:1400px]">
          {/* Subtle Cybernetic Grid Base Plate (Receding 3D Plane) */}
          <div
            className="pointer-events-none absolute inset-0 -z-20 rounded-full opacity-25"
            style={{
              background: "radial-gradient(circle, color-mix(in srgb, var(--accent) 22%, transparent) 0%, color-mix(in srgb, var(--accent) 6%, transparent) 45%, transparent 70%)",
              filter: "blur(32px)",
            }}
          />

          {/* Radar Scanline Wave */}
          {isScanning && !motionDisabled && (
            <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden rounded-full">
              <div className="orbit-radar-sweep h-full w-full rounded-full border-b-2" style={{ borderColor: "var(--accent)", background: "linear-gradient(to top, color-mix(in srgb, var(--accent) 15%, transparent), transparent)" }} />
            </div>
          )}

          {/* 3D Interactive Canvas Particle Sphere */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
          />

          {/* ======================================================== */}
          {/* SVG LASER NEURAL DATA BUS (CONNECTS NODES DIRECTLY TO CORE) */}
          {/* ======================================================== */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="orbit-data-bus pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
            style={{
              transformOrigin: "50% 50%",
            }}
          >
            {TECH_NODES.map((node) => {
              const { left, top } = getNodePosition(node);
              const isSelected = selectedTech?.id === node.id;
              const isStackMode = activeMode === "stack";

              if (!isSelected && !isStackMode) return null;

              return (
                <line
                  key={`line-${node.id}`}
                  x1={50}
                  y1={50}
                  x2={left}
                  y2={top}
                  stroke={isSelected ? "var(--accent)" : "color-mix(in srgb, var(--accent) 40%, transparent)"}
                  strokeWidth={isSelected ? "0.6" : "0.35"}
                  strokeDasharray="1.2 0.8"
                  className="orbit-laser-flow"
                />
              );
            })}
          </svg>

          {/* ======================================================== */}
          {/* MULTI-AXIS GYROSCOPE RINGS (CSS 3D HARDWARE ACCELERATED) */}
          {/* ======================================================== */}

          {/* Outer Calibration Ring */}
          <div
            className="orbit-outer-ring pointer-events-none absolute inset-[6%] z-1 rounded-full border"
            style={{
              transform: "rotateZ(12deg)",
              borderColor: "color-mix(in srgb, var(--accent) 25%, var(--border))",
              boxShadow: "0 0 24px color-mix(in srgb, var(--accent) 8%, transparent)",
            }}
          >
            {/* Compass degree ticks */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <span
                key={deg}
                className="absolute top-1/2 left-1/2 block h-2 w-0.5 -translate-x-1/2 -translate-y-1/2"
                style={{
                  transform: `rotate(${deg}deg) translateY(-210px)`,
                  backgroundColor: "color-mix(in srgb, var(--accent) 40%, transparent)",
                }}
              />
            ))}
            <span className="orbit-traveling-spark absolute top-0 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border" style={{ borderColor: "var(--accent-2)", backgroundColor: "var(--accent-2)", boxShadow: "0 0 12px color-mix(in srgb, var(--accent-2) 50%, transparent)" }} />
          </div>

          {/* Mid Gimbal Ring (Tilted 3D Hex/Ellipse) */}
          <div
            className="orbit-mid-ring pointer-events-none absolute inset-[15%] z-2 rounded-full border border-dashed"
            style={{
              transform: "rotateX(58deg) rotateY(18deg)",
              borderColor: "color-mix(in srgb, var(--accent) 35%, transparent)",
            }}
          >
            <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full" style={{ backgroundColor: "var(--accent)", boxShadow: "0 0 10px var(--accent-glow)" }} />
            <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full" style={{ backgroundColor: "var(--accent)", boxShadow: "0 0 10px var(--accent-glow)" }} />
          </div>

          {/* Inner High-Speed Laser Ring */}
          <div
            className="orbit-inner-ring pointer-events-none absolute inset-[25%] z-3 rounded-full border"
            style={{
              transform: "rotateX(-52deg) rotateY(28deg)",
              borderColor: "color-mix(in srgb, var(--accent) 40%, transparent)",
              boxShadow: "0 0 16px color-mix(in srgb, var(--accent) 18%, transparent)",
            }}
          >
            <span className="absolute top-1/2 -right-1 h-2 w-2 -translate-y-1/2 rounded-full" style={{ backgroundColor: "var(--fg)", boxShadow: "0 0 14px color-mix(in srgb, var(--fg) 45%, transparent)" }} />
          </div>

          {/* ======================================================== */}
          {/* CENTRAL HYPER-REACTOR CORE (INTERACTIVE CLICK/TAP) */}
          {/* ======================================================== */}
          <button
            type="button"
            onClick={handleCoreClick}
            title="Click to trigger quantum ripple"
            className="orbit-core group relative z-10 flex h-[135px] w-[135px] cursor-pointer items-center justify-center rounded-full border transition-transform sm:h-[160px] sm:w-[160px]"
            style={{ transform: "translateZ(45px)", borderColor: "color-mix(in srgb, var(--accent) 60%, var(--border))", background: "linear-gradient(135deg, var(--bg-elevated), var(--bg), var(--bg-subtle))", boxShadow: "0 0 60px color-mix(in srgb, var(--accent) 25%, transparent), inset 0 0 30px color-mix(in srgb, var(--accent) 18%, transparent)", transitionDuration: "var(--dur-fast)", transitionTimingFunction: "var(--ease-main)" }}
          >
            <span className="orbit-core-ping pointer-events-none absolute inset-[-14px] rounded-full border" style={{ borderColor: "color-mix(in srgb, var(--accent) 20%, transparent)" }} />
            <span className="orbit-core-pulse pointer-events-none absolute inset-[-30px] rounded-full border" style={{ borderColor: "color-mix(in srgb, var(--accent) 10%, transparent)" }} />

            <div className="absolute inset-2 rounded-full" style={{ background: "linear-gradient(to top, transparent, color-mix(in srgb, var(--accent) 5%, transparent), color-mix(in srgb, var(--fg) 10%, transparent))" }} />

            {/* Center Monogram & Cyber Data */}
            <div className="relative flex flex-col items-center justify-center text-center">
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
                <span className="font-mono text-[11px] tracking-widest text-(--fg-muted)">
                  {siteProfile.title.split(" ")[0].toUpperCase()}
                </span>
              </div>
              <h2 className="font-display my-0.5 text-3xl font-extrabold tracking-tight text-(--fg) sm:text-4xl" style={{ textShadow: "0 0 20px var(--accent-glow)" }}>
                MI<span style={{ color: "var(--accent-2)" }}>.</span>
              </h2>
              <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-(--accent)">
                {siteProfile.title.split(" ").slice(-1)[0].toUpperCase()}
              </span>
              <div className="mt-1 flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] text-(--fg-muted)" style={{ borderColor: "var(--border)", backgroundColor: "color-mix(in srgb, var(--bg) 70%, transparent)" }}>
                <ShieldCheck size={11} className="text-(--accent)" />
                <span>ONLINE</span>
              </div>
            </div>
          </button>

          {/* ======================================================== */}
          {/* SATELLITE TECH NODES (INTERACTIVE 3D ORBIT CONSTELLATION) */}
          {/* ======================================================== */}
          <div className="orbit-tech-rotation pointer-events-none">
            {TECH_NODES.map((node) => {
              const { left, top } = getNodePosition(node);
              const isSelected = selectedTech?.id === node.id;
              const Icon = node.icon;
              const nodeAccent = "var(--accent)";

              return (
                <div
                  key={node.id}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    transform: `translate(-50%, -50%) translateZ(${isSelected ? 70 : 35}px)`,
                  }}
                  className="orbit-node-position pointer-events-auto absolute z-20"
                >
                  <div className="orbit-tech-counter-rotation">
                    <button
                      type="button"
                      onClick={() => setSelectedTech(isSelected ? null : node)}
                      aria-label={`Show ${node.name} details`}
                      title={node.name}
                      className={`orbit-tech-button group relative flex min-h-8 items-center gap-1.5 whitespace-nowrap border px-2.5 py-1 font-mono leading-none backdrop-blur-md sm:gap-2 sm:px-3 sm:py-1.5${isSelected ? " is-selected" : ""}`}
                      style={{
                        borderColor: isSelected ? "var(--accent)" : "var(--border)",
                        background: "var(--bg-elevated)",
                        color: "var(--fg)",
                        boxShadow: isSelected ? "0 0 24px var(--accent-glow)" : "none",
                        borderRadius: "var(--radius-pill)",
                      }}
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${nodeAccent} 15%, transparent)`,
                          borderColor: "var(--border)",
                        }}
                      >
                        <Icon size={12} style={{ color: nodeAccent }} />
                      </span>
                      <span className="text-xs font-semibold tracking-wide">
                        {node.name}
                      </span>
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: "var(--accent)",
                          boxShadow: "0 0 6px var(--accent-glow)",
                        }}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ======================================================== */}
          {/* HOLOGRAPHIC TECH INSPECTOR (POPOVER WHEN NODE IS CLICKED) */}
          {/* ======================================================== */}
          <AnimatePresence>
            {selectedTech && (
              <motion.div
                initial={motionDisabled ? false : { opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={motionDisabled ? undefined : { opacity: 0, scale: 0.9, y: 10 }}
                transition={{ duration: motionDisabled ? 0 : inspectorDuration }}
                className="absolute z-50 w-[min(340px,90vw)] border p-4 backdrop-blur-2xl"
                style={{
                  transform: "translateZ(85px)",
                  borderColor: "color-mix(in srgb, var(--accent) 60%, var(--border))",
                  background: "color-mix(in srgb, var(--bg) 95%, transparent)",
                  boxShadow: "0 20px 60px color-mix(in srgb, var(--bg) 80%, transparent), 0 0 30px var(--accent-glow)",
                  borderRadius: "var(--radius-lg)",
                  color: "var(--fg)",
                }}
              >
                <div className="flex items-start justify-between border-b pb-2.5" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-xl border"
                      style={{ backgroundColor: "var(--accent-glow)", borderColor: "var(--border)" }}
                    >
                      <selectedTech.icon size={16} className="text-(--accent)" />
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-bold text-(--fg)">
                        {selectedTech.name}
                      </h4>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-(--fg-muted)">
                        {selectedTech.category} · {selectedTech.version}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTech(null)}
                    aria-label="Close technology details"
                    title="Close details"
                    className="orbit-control rounded-lg border p-1 text-(--fg-muted)"
                    style={{ borderColor: "var(--border)" }}
                  >
                    ✕
                  </button>
                </div>

                <div className="mt-3 space-y-2 text-[11px] leading-relaxed text-(--fg-muted)">
                  <p>{selectedTech.description}</p>
                  <div className="rounded-xl border p-2 font-mono text-[11px]" style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--bg) 70%, transparent)" }}>
                    <div className="flex items-center justify-between text-(--fg-muted)">
                      <span>ROLE</span>
                      <span className="text-(--accent)">{selectedTech.role}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-(--fg-muted)">
                      <span>METRIC</span>
                      <span className="text-(--fg)">{selectedTech.metrics}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-(--fg-muted)">
                      <span>PROJECTS</span>
                      <span className="text-(--fg)">{selectedTech.projectLink}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* ======================================================== */}
      {/* SCOPED CUSTOM ANIMATION STYLES */}
      {/* ======================================================== */}
      <style>{`
        @keyframes orbit-spin-slow {
          to { transform: rotateZ(360deg); }
        }

        @keyframes orbit-spin-reverse {
          from { transform: rotateX(58deg) rotateY(18deg) rotateZ(360deg); }
          to { transform: rotateX(58deg) rotateY(18deg) rotateZ(0deg); }
        }

        @keyframes orbit-tech-spin {
          to { transform: rotate(360deg); }
        }

        @keyframes orbit-tech-counterspin {
          to { transform: rotate(-360deg); }
        }

        @keyframes orbit-radar-sweep {
          0% { transform: rotate(0deg); opacity: 0.9; }
          100% { transform: rotate(360deg); opacity: 0.2; }
        }

        @keyframes orbit-laser-flow {
          to { stroke-dashoffset: -24; }
        }

        @keyframes orbit-core-ping {
          75%, 100% { transform: scale(1.35); opacity: 0; }
        }

        @keyframes orbit-core-pulse {
          50% { transform: scale(1.08); opacity: 0.45; }
        }

        @keyframes orbit-status-pulse {
          0%, 100% { transform: scale(1); opacity: 0.75; }
          50% { transform: scale(1.7); opacity: 0; }
        }

        @keyframes orbit-icon-spin {
          to { transform: rotate(360deg); }
        }

        .orbit-toolbar { display: none; }
        .orbit-status-pulse {
          background: var(--accent);
          animation: orbit-status-pulse var(--dur-orbit-pulse) var(--ease-out-soft) infinite;
        }
        .orbit-data-bus,
        .orbit-tech-rotation {
          animation: orbit-tech-spin var(--dur-orbit-nodes) var(--ease-linear) infinite;
        }
        .orbit-tech-rotation {
          position: absolute;
          z-index: 20;
          inset: 0;
          transform-origin: 50% 50%;
        }
        .orbit-tech-counter-rotation {
          animation: orbit-tech-counterspin var(--dur-orbit-nodes) var(--ease-linear) infinite;
        }
        .orbit-outer-ring {
          animation: orbit-spin-slow var(--dur-orbit-outer) var(--ease-linear) infinite;
        }
        .orbit-mid-ring {
          animation: orbit-spin-reverse var(--dur-orbit-mid) var(--ease-linear) infinite;
        }
        .orbit-inner-ring {
          animation: orbit-spin-slow var(--dur-orbit-inner) var(--ease-linear) infinite;
        }
        .orbit-radar-sweep {
          animation: orbit-radar-sweep var(--dur-orbit-scan) var(--ease-out-soft) infinite;
        }
        .orbit-scan-icon {
          animation: orbit-icon-spin var(--dur-orbit-scan) var(--ease-linear) infinite;
        }
        .orbit-laser-flow {
          animation: orbit-laser-flow var(--dur-orbit-line) var(--ease-linear) infinite;
        }
        .orbit-core-ping {
          animation: orbit-core-ping var(--dur-orbit-pulse) var(--ease-out-soft) infinite;
        }
        .orbit-core-pulse {
          animation: orbit-core-pulse var(--dur-orbit-breathe) var(--ease-pulse) infinite;
        }
        .orbit-node-position { transition: transform var(--dur-orbit-ui) var(--ease-main); }
        .orbit-core:hover { transform: translateZ(45px) scale(1.05) !important; }
        .orbit-tech-button { transition: border-color var(--dur-orbit-ui) var(--ease-main), box-shadow var(--dur-orbit-ui) var(--ease-main); }
        .orbit-tech-button:hover,
        .orbit-tech-button:focus-visible {
          border-color: var(--accent) !important;
          box-shadow: 0 0 18px var(--accent-glow);
          outline-color: var(--accent);
        }
        .orbit-control { transition: border-color var(--dur-orbit-ui) var(--ease-main), color var(--dur-orbit-ui) var(--ease-main), background-color var(--dur-orbit-ui) var(--ease-main); }
        .orbit-control:hover,
        .orbit-control:focus-visible { border-color: var(--accent) !important; color: var(--fg) !important; }
        .orbit-scan-control.is-scanning:hover,
        .orbit-scan-control.is-scanning:focus-visible { border-color: var(--accent-2) !important; }
        .orbit-stack .rounded-full { border-radius: var(--radius-pill); }
        .orbit-stack .rounded-xl,
        .orbit-stack .rounded-lg { border-radius: var(--radius-md); }
        .orbit-stack[data-active="false"] .orbit-data-bus,
        .orbit-stack[data-active="false"] .orbit-tech-rotation,
        .orbit-stack[data-active="false"] .orbit-tech-counter-rotation,
        .orbit-stack[data-active="false"] .orbit-outer-ring,
        .orbit-stack[data-active="false"] .orbit-mid-ring,
        .orbit-stack[data-active="false"] .orbit-inner-ring,
        .orbit-stack[data-active="false"] .orbit-radar-sweep,
        .orbit-stack[data-active="false"] .orbit-scan-icon,
        .orbit-stack[data-active="false"] .orbit-laser-flow,
        .orbit-stack[data-active="false"] .orbit-core-ping,
        .orbit-stack[data-active="false"] .orbit-core-pulse,
        .orbit-stack[data-active="false"] .orbit-status-pulse {
          animation-play-state: paused !important;
        }
        .orbit-stack[data-motion-disabled="true"] *,
        .orbit-stack[data-motion-disabled="true"] .orbit-tech-rotation,
        .orbit-stack[data-motion-disabled="true"] .orbit-tech-counter-rotation {
          animation: none !important;
          transition: none !important;
        }
        @media (min-width: 768px) {
          .orbit-toolbar { display: flex; }
        }
        @media (max-width: 640px) {
          .orbit-stage { perspective: 800px; }
        }
        @media (max-width: 767px) {
          .orbit-tech-rotation,
          .orbit-tech-counter-rotation { animation: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .orbit-stack *,
          .orbit-stack .orbit-tech-rotation,
          .orbit-stack .orbit-tech-counter-rotation {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}
