import { Fragment, useEffect, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Database, ExternalLink, GitBranch, Palette, Plus, ShoppingCart } from "lucide-react";
import { cn } from "../utils/cn";
import screenshotManifest from "../data/project-screenshots.json";
import ChickBiteSimulator, { menu as chickBiteMenu } from "./projects/ChickBiteSimulator";
import EducationProject from "./projects/EducationProject";
import MarketplaceCard from "./projects/MarketplaceCard.jsx";
import HospitalCard from "./projects/HospitalCard.jsx";
import PhpStoreProject from "./projects/PhpStoreProject";
import TypingSpeedTestProject from "./projects/TypingSpeedTestProject";
import CineBookProject from "./projects/CineBookProject";
import AIConstructionAgent from "./projects/AIConstructionAgent";

const ease = [0.22, 1, 0.36, 1] as const;
const unavailableProjectUrl = "https://project-link-unavailable.invalid";
const projectsSectionStyle = {
  "--projects-height": "max(696px, calc(100svh - 18rem + 96px))",
} as CSSProperties;

const desktopColumnVariants = {
  collapsed: { opacity: 0.45 },
  peek: { opacity: 0.22 },
  active: { opacity: 0 },
};

export type ProjectScreenshot = {
  src: string;
  width: number;
  height: number;
  device: "desktop" | "mobile";
  caption?: string;
};

type ScreenshotManifest = Record<string, ProjectScreenshot[]>;

const CHICKBITE_FEATURES = [
  { label: "Real-time cart", Icon: ShoppingCart },
  { label: "Brand-driven UI", Icon: Palette },
  { label: "Django backend", Icon: Database },
];
const CHICKBITE_STACK = ["React", "Django", "Tailwind CSS", "React Router", "Context API"];
const CHICKBITE_DELIVERY_FEE = 2.5;
const CHICKBITE_SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;

function AnimatedTicketPrice({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      return undefined;
    }

    const controls = animate(displayValue, value, {
      duration: 0.3,
      ease: "easeOut",
      onUpdate: setDisplayValue,
    });
    return () => controls.stop();
  }, [reducedMotion, value]);

  return <span>${displayValue.toFixed(2)}</span>;
}

export function ChickBiteShowcase() {
  const [cart, setCart] = useState<Record<number, number>>({});
  const reducedMotion = useReducedMotion() ?? false;
  const onAdd = (id: number) => setCart((current) => ({ ...current, [id]: (current[id] || 0) + 1 }));
  const onRemove = (id: number) =>
    setCart((current) => {
      const next = { ...current };
      if (next[id] > 1) next[id] -= 1;
      else delete next[id];
      return next;
    });
  const itemCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  const cartLines = chickBiteMenu
    .filter((item) => cart[item.id] > 0)
    .map((item) => ({ ...item, quantity: cart[item.id] }));
  const subtotal = cartLines.reduce((total, item) => total + item.price * item.quantity, 0);
  const delivery = itemCount > 0 ? CHICKBITE_DELIVERY_FEE : 0;
  const orderTotal = subtotal + delivery;
  const activeStep = itemCount > 0 ? 1 : 0;

  return (
    <div className="relative grid min-w-0 gap-5 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-center">
      <section
        className="relative flex min-w-0 flex-col gap-4 px-1 py-2 sm:px-3 lg:h-full lg:justify-between lg:gap-2 lg:py-1"
        style={{
          backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 10%, transparent) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      >
        <div className="relative z-10">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-(--theme-primary-light) sm:text-[10px]">
            FAST FOOD / ORDERING
          </span>
          <div className="mt-2 flex items-center gap-3">
            <h3 className="font-display text-4xl font-bold leading-none tracking-tight text-(--text-white) sm:text-5xl">
              ChickBite
            </h3>
            <motion.svg
              viewBox="0 0 48 48"
              className="h-10 w-10 shrink-0 text-(--theme-primary-light)"
              aria-hidden="true"
              animate={reducedMotion ? { rotate: 0, y: 0 } : { rotate: [0, -4, 3, 0], y: [0, -1, 0] }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.36, repeat: Infinity, ease: "easeInOut" }}
            >
              <path
                d="M9 34c0-9 6-16 15-16 7 0 12 4 14 10l5 3-5 4c-2 6-7 9-14 9-8 0-13-4-15-10Z"
                fill="none"
                stroke="var(--theme-primary)"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path d="M17 18c0-4 2-7 5-7 2 0 3 2 3 5" fill="none" stroke="var(--theme-primary-light)" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="29" cy="24" r="1.5" fill="var(--theme-primary-light)" />
              <path d="M20 33c3 2 6 2 9 0" fill="none" stroke="var(--theme-primary-light)" strokeWidth="2" strokeLinecap="round" />
            </motion.svg>
          </div>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-(--text-muted) sm:text-xs">
            Fast Food Web App
          </p>
          <p className="mt-3 max-w-xl text-xs leading-relaxed text-(--text-secondary) sm:text-[13px]">
            A blazing-fast food ordering experience built for real appetite. Browse a live menu, build a cart in real time, and check out through a playful, brand-driven interface.
          </p>
        </div>

        <div className="relative z-10 min-w-0">
          <div
            className="rounded-xl border border-t-2 border-dashed px-3 py-2.5 lg:min-h-[184px]"
            style={{
              borderColor: "color-mix(in srgb, var(--theme-primary) 32%, var(--glass-border))",
              backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, var(--theme-bg-darkest))",
              boxShadow: "inset 0 0 24px color-mix(in srgb, var(--theme-primary) 7%, transparent)",
            }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-dashed pb-2" style={{ borderColor: "var(--glass-border)" }}>
              <div>
                <p className="font-mono text-[9px] font-semibold tracking-[0.16em] text-(--theme-primary-light)">LIVE ORDER TICKET</p>
                <p className="mt-0.5 font-mono text-[8px] text-(--text-muted)">
                  CHICKBITE / CART 01{" "}
                  <span className="text-(--theme-primary-light)">· {itemCount} {itemCount === 1 ? "ITEM" : "ITEMS"}</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">
                <span className="h-1.5 w-1.5 rounded-full bg-(--theme-primary-light)" />
                Live sync
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {cartLines.length === 0 ? (
                <motion.div
                  key="empty-cart"
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.18 }}
                  className="flex min-h-[72px] items-center justify-between gap-3 py-2"
                >
                  <p className="font-mono text-[9px] text-(--text-muted)">No items yet. Add something in the phone.</p>
                  <motion.span
                    animate={reducedMotion ? { x: 0 } : { x: [0, 4, 0] }}
                    transition={reducedMotion ? { duration: 0 } : { duration: 0.36, repeat: Infinity, ease: "easeInOut" }}
                    className="shrink-0 text-(--theme-primary-light)"
                  >
                    <ArrowRight size={15} aria-hidden="true" />
                  </motion.span>
                </motion.div>
              ) : (
                <motion.div
                  key="cart-items"
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.18 }}
                >
                  <motion.ul layout className="space-y-1.5 py-2">
                    <AnimatePresence initial={false}>
                      {cartLines.map((item) => (
                        <motion.li
                          key={item.id}
                          layout
                          initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
                          transition={reducedMotion ? { duration: 0 } : CHICKBITE_SPRING}
                          className="flex items-center justify-between gap-3 font-mono text-[9px] text-(--text-secondary)"
                        >
                          <span className="min-w-0 truncate">
                            {item.name} <span className="text-(--theme-primary-light)">× {item.quantity}</span>
                          </span>
                          <span className="shrink-0">${(item.price * item.quantity).toFixed(2)}</span>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </motion.ul>
                  <div className="space-y-1 border-t border-dashed pt-2 font-mono text-[9px]" style={{ borderColor: "var(--glass-border)" }}>
                    <div className="flex justify-between text-(--text-muted)">
                      <span>Subtotal</span>
                      <AnimatedTicketPrice value={subtotal} reducedMotion={reducedMotion} />
                    </div>
                    <div className="flex justify-between text-(--text-muted)">
                      <span>Delivery</span>
                      <AnimatedTicketPrice value={delivery} reducedMotion={reducedMotion} />
                    </div>
                    <div className="flex justify-between font-semibold text-(--text-primary)">
                      <span>Total</span>
                      <AnimatedTicketPrice value={orderTotal} reducedMotion={reducedMotion} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <ol className="mt-2 flex items-center gap-2" aria-label="Order progress">
            {["Cart", "Checkout", "Confirmed"].map((step, index) => {
              const isCurrent = index === activeStep;
              const isComplete = index < activeStep;
              return (
                <Fragment key={step}>
                  <li className="flex shrink-0 items-center gap-1.5">
                    <span
                      className="grid h-4 w-4 place-items-center rounded-full border font-mono text-[8px]"
                      style={{
                        borderColor: isCurrent || isComplete ? "var(--theme-primary)" : "var(--glass-border)",
                        backgroundColor: isCurrent || isComplete ? "color-mix(in srgb, var(--theme-primary) 16%, transparent)" : "transparent",
                        color: isCurrent || isComplete ? "var(--theme-primary-light)" : "var(--text-muted)",
                      }}
                    >
                      {isComplete ? <Check size={9} aria-hidden="true" /> : index + 1}
                    </span>
                    <span className={`font-mono text-[8px] ${isCurrent ? "text-(--theme-primary-light)" : "text-(--text-muted)"}`}>
                      {step}
                    </span>
                  </li>
                  {index < 2 && <span className="h-px min-w-2 flex-1 bg-(--glass-border)" aria-hidden="true" />}
                </Fragment>
              );
            })}
          </ol>
        </div>

        <div className="relative z-10">
          <div className="grid grid-cols-3 gap-1.5">
            {CHICKBITE_FEATURES.map(({ label, Icon }) => (
              <div
                key={label}
                className="min-w-0 rounded-lg border px-2 py-1.5"
                style={{
                  borderColor: "color-mix(in srgb, var(--theme-primary) 22%, var(--glass-border))",
                  backgroundColor: "color-mix(in srgb, var(--theme-primary) 4%, transparent)",
                }}
              >
                <Icon size={13} className="mb-1 text-(--theme-primary-light)" aria-hidden="true" />
                <span className="block font-mono text-[8px] leading-tight text-(--text-secondary)">{label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Technology stack">
            <span className="mr-1 font-mono text-[8px] uppercase tracking-[0.14em] text-(--text-muted)">Stack</span>
            {CHICKBITE_STACK.map((technology) => (
              <span
                key={technology}
                className="rounded-full border px-2.5 py-1 font-mono text-[8px] leading-none tracking-wide text-(--text-secondary)"
                style={{
                  borderColor: "color-mix(in srgb, var(--glass-border) 82%, var(--theme-primary) 18%)",
                  backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 90%, var(--theme-primary) 10%)",
                }}
              >
                {technology}
              </span>
            ))}
          </div>
          <p className="mt-2 flex items-start gap-2 font-mono text-[9px] leading-relaxed text-(--text-muted)">
            <motion.span
              animate={reducedMotion ? { opacity: 1 } : { opacity: [1, 0.35, 1] }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.36, repeat: Infinity, ease: "easeInOut" }}
              className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-(--theme-primary-light)"
            />
            Add a menu item in the phone preview to see the ticket update.
          </p>
        </div>
      </section>
      <div className="min-w-0 overflow-hidden">
        <ChickBiteSimulator cart={cart} onAdd={onAdd} onRemove={onRemove} />
      </div>
    </div>
  );
}

export interface ProjectEntry {
  id: string;
  title: string;
  category: string;
  description: string;
  summary?: string;
  facts?: { value: string; label: string }[];
  highlights?: string[];
  role?: string;
  year?: string;
  team?: string;
  type?: string;
  technologies: string[];
  images?: { desktop?: ProjectScreenshot | string; mobile?: ProjectScreenshot | string };
  screens?: ProjectScreenshot[];
  previewImage?: string;
  status?: "live" | "wip";
  Preview: ComponentType;
  githubUrl: string;
  liveUrl: string;
}

const projectData: ProjectEntry[] = [
  {
    id: "marketplace",
    title: "BabulShops",
    category: "Commerce / Marketplace",
    description: "One customer checkout becomes coordinated shop orders, with separate vendor, rider and admin workflows.",
    summary: "One customer checkout becomes coordinated shop orders, with separate vendor, rider and admin workflows.",
    technologies: ["Next.js", "React", "Supabase", "PostgreSQL", "RLS", "Supabase Auth", "Role-based access"],
    status: "wip",
    type: "Web app",
    role: "Full-stack",
    facts: [
      { value: "4", label: "Roles" },
      { value: "RLS", label: "Enforced" },
      { value: "1 -> N", label: "Checkout" },
    ],
    highlights: [
      "Anyone can open their own shop and also shop from other shops",
      "Separate customer, shop admin, super admin and rider views",
      "Return and refund flow, including rider pickup",
    ],
    Preview: MarketplaceCard,
    githubUrl: "https://github.com/irfansfdev/Vendors-E-commerce",
    liveUrl: unavailableProjectUrl,
  },
  {
    id: "ai-construction-agent",
    title: "AI Construction Agent",
    category: "AI / Construction Intelligence",
    description: "A construction-document agent built with Python, Agno and Streamlit. Docling and OCR extract text from project files and images; recursive chunking and hybrid search help surface grounded answers from technical plans and specifications.",
    summary: "An AI agent that checks construction designs against UK regulations and produces a downloadable report.",
    technologies: ["Agno", "Streamlit", "Python"],
    status: "wip",
    type: "AI agent",
    role: "Full-stack",
    facts: [
      { value: "Agno", label: "Agent framework" },
      { value: "Streamlit", label: "Interface" },
      { value: "PDF / Image", label: "Design input" },
    ],
    highlights: [
      "Upload a design as a PDF or an image",
      "Checks the design against UK regulations",
      "Generates a downloadable report showing what is correct and what is not",
    ],
    Preview: AIConstructionAgent,
    githubUrl: "https://github.com/irfansfdev/ConstructionAgent",
    liveUrl: unavailableProjectUrl,
  },
  {
    id: "hospital",
    title: "MediFlow",
    category: "Healthcare / Operations",
    description: "A role-aware management system concept for coordinating patients, doctors, appointments, and operational data through a focused Next.js dashboard.",
    summary: "A role-aware management system concept for coordinating patients, doctors, appointments and operational data.",
    technologies: ["Next.js", "App Router", "Supabase", "Authentication", "Role-based dashboards"],
    status: "live",
    type: "Web app (concept)",
    role: "Full-stack",
    facts: [
      { value: "Role-based", label: "Dashboards" },
      { value: "Next.js", label: "App Router" },
      { value: "Supabase", label: "Auth" },
    ],
    highlights: [
      "Separate dashboards for each user role",
      "Coordinates patients, doctors and appointments",
      "Operational data in one focused dashboard",
    ],
    Preview: HospitalCard,
    githubUrl: "https://github.com/irfansfdev/Hospital-Management-System",
    liveUrl: "https://irfan-hospital-management-system.vercel.app/",
  },
  {
    id: "chickbite",
    title: "ChickBite",
    category: "Food / Commerce",
    description: "A blazing-fast food ordering experience built for real appetite. Browse a live menu, build a cart in real time, and check out through a playful, brand-driven interface.",
    summary: "A food ordering web app where customers browse the menu and place orders, built with React and Django.",
    technologies: CHICKBITE_STACK,
    status: "live",
    type: "Web app",
    role: "Full-stack",
    facts: [
      { value: "React", label: "Frontend" },
      { value: "Django", label: "Backend" },
      { value: "Food", label: "Online ordering" },
    ],
    highlights: [
      "Browse food items and place an order online",
      "React frontend connected to a Django backend",
    ],
    Preview: ChickBiteShowcase,
    githubUrl: "https://github.com/irfansfdev/FoodWeb",
    liveUrl: "https://chick-bite.vercel.app/",
  },
  {
    id: "php-store",
    title: "CartNest",
    category: "Commerce / PHP + SQL",
    description: "A database-driven store built on PHP logic and SQL persistence: product browsing, categories, stock visibility and a working cart.",
    summary: "A PHP and SQL e-commerce store with online card payments through Stripe.",
    technologies: ["PHP", "SQL", "Product listing", "Cart flow", "Database-driven"],
    status: "live",
    type: "Web app",
    role: "Full-stack",
    facts: [
      { value: "PHP", label: "Backend" },
      { value: "SQL", label: "Database" },
      { value: "Stripe", label: "Payments" },
    ],
    highlights: [
      "Complete e-commerce flow from browsing to checkout",
      "Card payments handled through Stripe",
    ],
    Preview: PhpStoreProject,
    githubUrl: "https://github.com/irfansfdev/Ecommerce-PHP",
    liveUrl: "https://irfan-php-domain.infy.click/",
  },
  {
    id: "typing-speed-test",
    title: "KeySprint",
    category: "Productivity / Next.js",
    description: "A focused typing challenge built with Next.js. Start typing to track your speed and accuracy in real time.",
    summary: "A timed typing challenge with live speed and accuracy feedback, multiple passage modes, and personal-best tracking.",
    technologies: ["Next.js"],
    status: "live",
    type: "Web app",
    role: "Full-stack",
    facts: [
      { value: "Next.js", label: "Framework" },
      { value: "10 / 20 / 30s", label: "Timed rounds" },
      { value: "Live", label: "Speed & accuracy" },
    ],
    highlights: [
      "Choose 10-, 20-, or 30-second rounds and switch between words, sentences, and quotes",
      "Track WPM, accuracy, and time while typing; review consistency and missed keys after each run",
      "Save personal bests for each timer length and retry or start a new passage",
    ],
    Preview: TypingSpeedTestProject,
    githubUrl: "https://github.com/irfansfdev/Typing-Speed-Test",
    liveUrl: "https://typing-speed-test-muhammad-irfan1.vercel.app/",
  },
  {
    id: "cinebook",
    title: "CineBook",
    category: "Laravel / Movie Booking",
    description: "A movie ticket booking platform built with Laravel, where customers book seats, staff run the cinema counter, and admins manage movies, showtimes and revenue.",
    summary: "A Laravel 12 movie reservation system with seat holds, Stripe checkout and QR tickets.",
    technologies: ["Laravel", "PHP", "MySQL", "Blade", "Role-based access"],
    status: "live",
    type: "Web app",
    team: "Team of 4",
    facts: [
      { value: "Laravel 12", label: "Framework" },
      { value: "10 min", label: "Seat hold" },
      { value: "QR", label: "Ticket per seat" },
    ],
    highlights: [
      "Stripe checkout, booking confirmed only by a verified webhook",
      "One QR ticket per seat with a staff scanner page",
      "Customer, staff and admin roles",
    ],
    Preview: CineBookProject,
    githubUrl: "https://github.com/moinuddin2003/TheaterReservation",
    liveUrl: "https://theaterreservation.free.je/",
  },
  {
    id: "education",
    title: "Global Education",
    category: "Education / Platform",
    description: "A final year project mobile app that brings international universities, scholarships and their details together in one place.",
    summary: "A final year mobile app for exploring international universities and scholarships.",
    technologies: ["React", "Node.js", "PostgreSQL", "Interactive UI"],
    status: "wip",
    type: "Mobile app (FYP)",
    facts: [
      { value: "Mobile", label: "Platform" },
      { value: "FYP", label: "Final year project" },
    ],
    highlights: [
      "International universities with their details",
      "Scholarship information in the same app",
      "Helps students plan studying abroad",
    ],
    Preview: EducationProject,
    githubUrl: unavailableProjectUrl,
    liveUrl: unavailableProjectUrl,
  },
];

const manifest = screenshotManifest as ScreenshotManifest;

export const projects: ProjectEntry[] = projectData.map((project) => {
  const screens = manifest[project.id] ?? [];
  const desktop = screens.find((screen) => screen.device === "desktop");
  const mobile = screens.find((screen) => screen.device === "mobile");
  const images = {
    ...project.images,
    desktop: project.images?.desktop ?? desktop,
    mobile: project.images?.mobile ?? mobile,
  };

  return {
    ...project,
    ...(images.desktop || images.mobile ? { images } : {}),
    screens: project.screens ?? screens,
  };
});

export const PROJECT_COUNT = projects.length;
export const PROJECT_MODAL_OPEN_EVENT = "portfolio:open-project";

function projectAccentMix(percent: number) {
  return `color-mix(in srgb, var(--theme-primary) ${percent}%, transparent)`;
}

function ProjectLinks({ project }: { project: ProjectEntry }) {
  const links = [
    { label: "View on GitHub", url: project.githubUrl, Icon: GitBranch },
    { label: "Live Preview", url: project.liveUrl, Icon: ExternalLink },
  ].filter(({ url }) => url);

  if (links.length === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap gap-2 border-t border-(--glass-border) pt-3 lg:mt-auto">
      {links.map(({ label, url, Icon }) => (
        <a
          key={label}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-9 min-w-[8rem] items-center justify-center gap-2 rounded-lg border px-3 py-2 font-mono text-[9px] font-semibold uppercase tracking-wide text-(--text-primary) transition duration-200 hover:-translate-y-0.5 hover:brightness-125"
          style={{
            borderColor: projectAccentMix(73),
            backgroundColor: projectAccentMix(15),
            boxShadow: `0 4px 18px ${projectAccentMix(12)}`,
          }}
        >
          <Icon size={14} />
          {label}
        </a>
      ))}
    </div>
  );
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(mediaQuery.matches);
    update();
    mediaQuery.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      mediaQuery.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return desktop;
}

function DesktopPanel({
  project,
  index,
  active,
  peek,
  reducedMotion,
  headerRef,
  onSelect,
  onPeekStart,
  onPeekEnd,
  onHeaderKeyDown,
}: {
  project: ProjectEntry;
  index: number;
  active: boolean;
  peek: boolean;
  reducedMotion: boolean;
  headerRef: (element: HTMLButtonElement | null) => void;
  onSelect: () => void;
  onPeekStart: () => void;
  onPeekEnd: () => void;
  onHeaderKeyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
}) {
  const Preview = project.Preview;
  const number = String(index + 1).padStart(2, "0");
  const headerId = `project-header-${project.id}`;
  const panelId = `project-panel-${project.id}`;

  return (
    <motion.article
      initial={false}
      onMouseEnter={onPeekStart}
      onMouseLeave={onPeekEnd}
      data-project-active={active ? "true" : undefined}
      data-project-peeking={peek ? "true" : undefined}
      transition={{
        flexGrow: reducedMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 260, damping: 30 },
        borderColor: { duration: reducedMotion ? 0 : 0.28, ease },
      }}
      animate={{
          flexGrow: active ? 6.5 : peek ? 1.18 : 1,
        borderColor: active
          ? "var(--theme-primary)"
          : peek
            ? "color-mix(in srgb, var(--theme-primary) 48%, var(--glass-border))"
            : "var(--glass-border)",
      }}
      className={cn(
        "project-accordion-column group relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden border-b border-(--glass-border) outline-none lg:border-b-0 lg:border-r last:border-r-0",
      )}
      style={{ flexBasis: 0, flexShrink: 1 }}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 z-30 bg-(--theme-bg-darkest)"
        initial={false}
        variants={desktopColumnVariants}
        animate={active ? "active" : peek ? "peek" : "collapsed"}
        transition={{ duration: reducedMotion ? 0 : 0.24, ease }}
      />

      <div
        aria-hidden="true"
        className="project-accordion-glow pointer-events-none absolute inset-0 z-0"
        style={{
          background: "radial-gradient(ellipse 80% 55% at 50% 0%, color-mix(in srgb, var(--theme-primary) 15%, transparent), transparent 70%)",
        }}
      />

      <motion.span
        aria-hidden="true"
        className="absolute left-1/2 top-0 z-20 h-0.5 -translate-x-1/2 bg-(--theme-primary)"
        initial={false}
        animate={{ width: active ? "100%" : peek ? "45%" : "0%", opacity: active ? 1 : peek ? 0.65 : 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.28, ease }}
      />

      <button
        ref={headerRef}
        id={headerId}
        type="button"
        aria-expanded={active}
        aria-controls={panelId}
        aria-label={`${active ? "Collapse" : "Open"} ${project.title} project`}
        onClick={onSelect}
        onKeyDown={(event) => onHeaderKeyDown(event, index)}
        className={cn(
          "relative z-20 shrink-0 focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)",
          active
            ? "flex h-14 w-full items-center gap-3 border-b border-(--glass-border) px-4 text-left sm:px-5"
            : "absolute inset-0 flex flex-col justify-between p-4 text-left lg:p-5",
        )}
      >
        <AnimatePresence initial={false} mode="sync">
          {active ? (
            <motion.div
              key="expanded-header"
              initial={{ opacity: 0, y: reducedMotion ? 0 : -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 0 }}
              transition={{ duration: reducedMotion ? 0.12 : 0.16, ease }}
              className="flex min-w-0 flex-1 items-center gap-3 font-mono text-[9px] uppercase tracking-[0.16em] sm:text-[10px]"
            >
              <span className="text-(--theme-primary-light)">{number}</span>
              <span className="h-px w-6 shrink-0 bg-(--glass-border)" />
              <span className="truncate text-(--text-secondary)">{project.category}</span>
              <span className="ml-auto shrink-0 text-[8px] tracking-[0.14em] text-(--text-muted)">Selected</span>
            </motion.div>
          ) : (
            <motion.div
              key="collapsed-header"
              initial={{ opacity: 0, y: reducedMotion ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 0 }}
              transition={{ duration: reducedMotion ? 0.12 : 0.16, ease }}
              className="absolute inset-0 flex flex-col p-4 text-left lg:p-5"
            >
              <span className={cn(
                "project-accordion-peek-highlight font-mono text-[10px] tracking-[0.24em]",
                peek ? "text-(--theme-primary-light)" : "text-(--text-tertiary)",
              )}>
                {number}
              </span>
              <span className="grid min-h-0 flex-1 py-4" style={{ placeItems: "start center" }}>
                <span
                  className={cn(
                    "project-accordion-peek-highlight font-display whitespace-nowrap text-[15px] font-bold",
                    peek ? "text-(--text-white)" : "text-(--text-primary)",
                  )}
                  style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
                >
                  {project.title}
                  <span className="font-mono text-[8px] font-normal uppercase tracking-[0.12em] text-(--text-muted)">
                    {" · "}{project.category}
                  </span>
                </span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.span
          aria-hidden="true"
          animate={{
            rotate: active ? 45 : 0,
            borderColor: active || peek ? "var(--theme-primary)" : "var(--glass-border)",
            color: active || peek ? "var(--theme-primary-light)" : "var(--text-tertiary)",
          }}
          transition={{ duration: reducedMotion ? 0 : 0.24, ease }}
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center border",
            active ? "absolute right-4 top-1/2 -translate-y-1/2" : "absolute bottom-4 right-4",
          )}
        >
          <Plus size={13} />
        </motion.span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={headerId}
        aria-hidden={!active}
        inert={!active}
        className="relative z-10 flex min-h-0 min-w-0 flex-1 overflow-hidden"
      >
        <AnimatePresence mode="wait" initial={false}>
          {active && (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, x: reducedMotion ? 0 : 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 0, transition: { duration: 0.12, delay: 0 } }}
              transition={{
                duration: reducedMotion ? 0.12 : 0.24,
                delay: reducedMotion ? 0 : 0.24,
                ease,
              }}
              className={cn(
                "flex h-full min-h-0 w-full min-w-0 flex-1 flex-col border-t border-(--glass-border)",
                project.id === "typing-speed-test" || project.id === "cinebook" ? "p-2 sm:p-3" : "p-3 sm:p-5",
                project.id !== "marketplace" && "overflow-hidden",
              )}
            >
              <motion.div
                initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0.12 : 0.22,
                  delay: reducedMotion ? 0 : 0.04,
                  ease,
                }}
                className="min-h-0 min-w-0 flex-1"
              >
                {project.id === "hospital" ? <HospitalCard /> : <Preview />}
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0.12 : 0.22,
                  delay: reducedMotion ? 0 : 0.09,
                  ease,
                }}
                className="mt-auto shrink-0"
              >
                <ProjectLinks project={project} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}

function MobileProject({
  project,
  index,
  open,
  panelHeight,
  panelRef,
  contentRef,
  reducedMotion,
  headerRef,
  onToggle,
  onHeaderKeyDown,
}: {
  project: ProjectEntry;
  index: number;
  open: boolean;
  panelHeight: number | null;
  panelRef?: (element: HTMLDivElement | null) => void;
  contentRef?: (element: HTMLDivElement | null) => void;
  reducedMotion: boolean;
  headerRef: (element: HTMLButtonElement | null) => void;
  onToggle: () => void;
  onHeaderKeyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
}) {
  const Preview = project.Preview;
  const number = String(index + 1).padStart(2, "0");
  const panelId = `project-preview-${project.id}`;
  const headerId = `project-mobile-header-${project.id}`;

  return (
    <article className="last:border-b-0 border-b border-(--glass-border)">
      <button
        ref={headerRef}
        id={headerId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${open ? "Collapse" : "Open"} ${project.title} project`}
        onClick={onToggle}
        onKeyDown={(event) => onHeaderKeyDown(event, index)}
        className="flex w-full items-center gap-4 px-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-(--theme-primary-light) sm:px-5"
      >
        <span className="font-mono text-[10px] tracking-[0.2em] text-(--theme-primary-light)">{number}</span>
        <span className="min-w-0 flex-1">
          <span className="font-display block truncate text-lg font-bold text-(--text-primary)">{project.title}</span>
          <span className="mt-1 block truncate font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted)">{project.category}</span>
        </span>
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.24, ease }}
          className="grid h-9 w-9 shrink-0 place-items-center border border-(--glass-border) text-(--text-tertiary)"
        >
          <Plus size={15} />
        </motion.span>
      </button>

      <div
        className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            ref={panelRef}
            id={panelId}
            role="region"
            aria-labelledby={headerId}
            aria-hidden={!open}
            inert={!open}
            style={open && panelHeight !== null && project.id === "marketplace" ? { height: panelHeight } : undefined}
            className={cn("scroll-mt-24 border-t border-(--glass-border) px-3 py-4 sm:px-5 sm:py-5", !open && "pointer-events-none")}
          >
            {(open || project.id === "marketplace") && (
              <motion.div
                ref={contentRef}
                initial={false}
                animate={{ opacity: open ? 1 : 0, y: open || reducedMotion ? 0 : 8 }}
                transition={{ duration: reducedMotion ? 0.12 : 0.22, ease }}
              >
                {project.id === "hospital" ? <HospitalCard /> : <Preview />}
                <ProjectLinks project={project} />
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  const desktop = useIsDesktop();
  const [active, setActive] = useState(0);
  const [peek, setPeek] = useState<number | null>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const marketplacePanelRef = useRef<HTMLDivElement | null>(null);
  const marketplaceContentRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollToMobileProject = useRef(false);
  const [mobilePanelHeight, setMobilePanelHeight] = useState<number | null>(null);

  useEffect(() => {
    if (desktop) return;
    const panel = marketplacePanelRef.current;
    const content = marketplaceContentRef.current;
    if (!panel || !content) return;

    const updateHeight = () => {
      const style = window.getComputedStyle(panel);
      const height = content.scrollHeight
        + parseFloat(style.paddingTop)
        + parseFloat(style.paddingBottom)
        + parseFloat(style.borderTopWidth)
        + parseFloat(style.borderBottomWidth);
      if (height > 0) setMobilePanelHeight(Math.ceil(height));
    };
    const observer = new ResizeObserver(updateHeight);
    observer.observe(content);
    window.addEventListener("resize", updateHeight);
    updateHeight();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, [desktop]);

  const clearHoverTimer = () => {
    if (hoverTimer.current !== null) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const selectProject = (index: number) => {
    clearHoverTimer();
    setPeek(null);
    shouldScrollToMobileProject.current = !desktop;
    setActive((current) => {
      if (current !== index) return index;
      return current === 0 ? Math.min(1, projects.length - 1) : 0;
    });
  };

  useEffect(() => {
    if (desktop) {
      shouldScrollToMobileProject.current = false;
      return;
    }
    if (!shouldScrollToMobileProject.current) return;
    shouldScrollToMobileProject.current = false;

    const panel = document.getElementById(`project-preview-${projects[active].id}`);
    if (!panel) return;
    const frame = window.requestAnimationFrame(() => {
      panel.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active, desktop, reducedMotion]);

  const beginPeek = (index: number) => {
    if (!desktop || index === active) return;
    clearHoverTimer();
    hoverTimer.current = setTimeout(() => setPeek(index), 200);
  };

  const endPeek = (index: number) => {
    clearHoverTimer();
    setPeek((current) => current === index ? null : current);
  };

  const handleHeaderKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const nextIndexByKey: Record<string, number> = desktop
      ? {
          ArrowLeft: (index - 1 + projects.length) % projects.length,
          ArrowRight: (index + 1) % projects.length,
        }
      : {
          ArrowUp: (index - 1 + projects.length) % projects.length,
          ArrowDown: (index + 1) % projects.length,
        };
    const nextIndex = nextIndexByKey[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    headerRefs.current[nextIndex]?.focus();
  };

  const handleEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    clearHoverTimer();
    setPeek(null);
    setActive(0);
    headerRefs.current[0]?.focus();
  };

  useEffect(() => () => clearHoverTimer(), []);

  return (
    <section id="projects" style={projectsSectionStyle} className="relative w-full px-6 pt-5 pb-8 sm:px-8 md:px-12 md:pt-20 md:pb-10 lg:px-14 lg:pb-10" onKeyDownCapture={handleEscape}>
      <div className="mx-auto mb-9 flex max-w-[1500px] flex-col gap-5 sm:mb-12 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-(--theme-primary-light) sm:text-xs">/ 05 — Selected Work</span>
          <h2 className="section-heading">
            Projects you can <span className="text-gradient">touch.</span>
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-(--text-muted) sm:text-lg">
            Interactive product ideas, systems, and the engineering behind them.
          </p>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-(--text-muted) sm:text-[10px]">
          {String(projects.length).padStart(2, "0")} projects / 2025 - 2026
        </span>
      </div>

      {desktop ? (
        <div className="mx-auto max-w-[1500px] border border-(--glass-border) bg-(--glass-bg)">
          <div className="flex items-stretch gap-2" style={{ height: projects[active]?.id === "typing-speed-test" || projects[active]?.id === "marketplace" ? "max(760px, calc(100svh - 2.5rem))" : "var(--projects-height)" }}>
            {projects.map((project, index) => (
              <DesktopPanel
                key={project.id}
                project={project}
                index={index}
                active={active === index}
                peek={peek === index && active !== index}
                reducedMotion={reducedMotion}
                headerRef={(element) => { headerRefs.current[index] = element; }}
                onSelect={() => selectProject(index)}
                onPeekStart={() => beginPeek(index)}
                onPeekEnd={() => endPeek(index)}
                onHeaderKeyDown={handleHeaderKeyDown}
              />
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-(--glass-border) px-4 py-3 sm:px-5">
            <span className="min-w-0 truncate font-mono text-[9px] uppercase tracking-[0.16em] text-(--text-muted) sm:text-[10px]">
              <span className="text-(--theme-primary-light)">{String(active + 1).padStart(2, "0")}</span>
              <span className="mx-2 text-(--text-tertiary)">/</span>
              {projects[active].title}
            </span>
            <div className="ml-4 flex shrink-0 items-center gap-1.5">
              {projects.map((project, index) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => selectProject(index)}
                  aria-label={`Open ${project.title}`}
                  aria-pressed={active === index}
                  className={cn(
                    "h-1 transition-all duration-500",
                    active === index ? "w-7 bg-(--theme-primary)" : "w-2 bg-(--glass-border)",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-4xl border-y border-(--glass-border) sm:border">
          {projects.map((project, index) => (
            <MobileProject
              key={project.id}
              project={project}
              index={index}
              open={active === index}
              panelHeight={mobilePanelHeight}
              panelRef={project.id === "marketplace" ? (element) => { marketplacePanelRef.current = element; } : undefined}
              contentRef={project.id === "marketplace" ? (element) => { marketplaceContentRef.current = element; } : undefined}
              reducedMotion={reducedMotion}
              headerRef={(element) => { headerRefs.current[index] = element; }}
              onToggle={() => selectProject(index)}
              onHeaderKeyDown={handleHeaderKeyDown}
            />
          ))}
        </div>
      )}
    </section>
  );
}