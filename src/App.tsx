import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import NoiseOverlay from "./components/NoiseOverlay";
import Navbar from "./components/Navbar";
import CommandMenu from "./components/CommandMenu";
import Hero from "./components/Hero";
import Skills from "./components/Skills";
import About from "./components/About";
import Experience from "./components/Experience";
import ProjectsShowcase from "./components/ProjectsShowcase";
import Contact from "./components/Contact";
import CustomCursor from "./components/CustomCursor";
import IntroProvider from "./components/IntroProvider";

const sectionTitles: Record<string, string> = {
  home: "Home",
  skills: "Skills",
  about: "About",
  experience: "Experience",
  projects: "Work",
  contact: "Contact",
};

export default function App() {
  const [commandOpen, setCommandOpen] = useState(false);
  const [sectionFlash, setSectionFlash] = useState<{ id: string; label: string; key: number } | null>(null);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "cyberpunk");
  const [triggerPulse, setTriggerPulse] = useState(false);
  const flashKey = useRef(0);
  const flashTimeout = useRef<number | null>(null);
  const revealTimeout = useRef<number | null>(null);
  const revealSection = useRef<HTMLElement | null>(null);
  const revealItems = useRef<HTMLElement[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
      if (e.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const activeTheme = theme === "light" ? "cyberpunk" : theme;
    document.documentElement.setAttribute("data-theme", activeTheme);
    localStorage.setItem("portfolio-theme", activeTheme);

    // Trigger transition pulse
    setTriggerPulse(true);
    const t = setTimeout(() => setTriggerPulse(false), 800);
    return () => clearTimeout(t);
  }, [theme]);

  useEffect(() => {
    const clearReveal = () => {
      if (revealTimeout.current !== null) window.clearTimeout(revealTimeout.current);
      revealSection.current?.classList.remove("in");
      revealItems.current.forEach((item) => {
        item.classList.remove("rv");
        item.style.removeProperty("--section-reveal-delay");
      });
      revealTimeout.current = null;
      revealSection.current = null;
      revealItems.current = [];
    };

    const onSectionLinkClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[data-section-link][href^="#"]');
      if (!link) return;

      const id = link.hash.slice(1);
      const label = sectionTitles[id];
      const section = document.getElementById(id);
      if (!label || !(section instanceof HTMLElement)) return;

      event.preventDefault();
      clearReveal();
      if (flashTimeout.current !== null) window.clearTimeout(flashTimeout.current);

      if (window.location.hash !== link.hash) {
        window.history.pushState(null, "", link.hash);
      }
      section.scrollIntoView({ behavior: "instant", block: "start" });

      const key = ++flashKey.current;
      setSectionFlash({ id, label, key });
      flashTimeout.current = window.setTimeout(() => {
        if (revealSection.current === section) section.classList.add("in");
        setSectionFlash((current) => current?.key === key ? null : current);
        flashTimeout.current = null;
      }, 420);

      const contentRoots = Array.from(section.children).filter((child): child is HTMLElement => {
        if (!(child instanceof HTMLElement) || child.tagName === "STYLE") return false;
        const position = window.getComputedStyle(child).position;
        return position !== "absolute" && position !== "fixed";
      });
      if (contentRoots.length === 0) return;

      const directChildren = (root: HTMLElement) => Array.from(root.children).filter((child): child is HTMLElement => {
        if (!(child instanceof HTMLElement) || child.tagName === "STYLE") return false;
        const position = window.getComputedStyle(child).position;
        return position !== "absolute" && position !== "fixed";
      });
      revealItems.current = contentRoots.length > 1 ? contentRoots : directChildren(contentRoots[0]);
      if (revealItems.current.length === 0) revealItems.current = contentRoots;
      revealItems.current.forEach((item, index) => {
        item.style.setProperty("--section-reveal-delay", `${index * 90}ms`);
        item.classList.add("rv");
      });
      revealSection.current = section;
      revealTimeout.current = window.setTimeout(clearReveal, 2200);
    };

    document.addEventListener("click", onSectionLinkClick, true);
    return () => {
      document.removeEventListener("click", onSectionLinkClick, true);
      clearReveal();
      if (flashTimeout.current !== null) window.clearTimeout(flashTimeout.current);
    };
  }, []);

  return (
    /* YAHAN FIX KIYA HAI: max-w-[100vw] aur overflow-x-clip add kiya hai taake screen hile nahi aur sticky scroll work kare */
    <div className="relative min-h-screen w-full max-w-[100vw] overflow-x-clip bg-[var(--bg)] transition-colors duration-300">
      <AnimatePresence>
        {triggerPulse && (
          <motion.div
            key={theme}
            initial={{ opacity: 0.9, scale: 0.1 }}
            animate={{ opacity: 0, scale: 2.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="pointer-events-none fixed inset-0 z-[100] bg-[radial-gradient(circle,var(--theme-primary)_0%,transparent_70%)]"
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {sectionFlash && (
          <motion.div
            key={sectionFlash.key}
            role="status"
            aria-label={`Opening ${sectionFlash.label}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-none fixed inset-0 z-[110] grid place-items-center overflow-hidden"
            style={{ backgroundColor: "var(--bg)" }}
          >
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.85, 0.25] }}
              transition={{ duration: 0.72, times: [0, 0.16, 1], ease: "easeOut" }}
              className="absolute inset-0"
              style={{ background: "radial-gradient(circle at center, color-mix(in srgb, var(--theme-primary) 45%, transparent), transparent 65%)" }}
            />
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.94, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="relative text-center"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-(--theme-primary-light) sm:text-xs">
                Section / {sectionFlash.id}
              </p>
              <h2 className="font-display mt-3 text-5xl font-extrabold uppercase tracking-tight text-white sm:text-7xl">
                {sectionFlash.label}
              </h2>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <NoiseOverlay />
      <CustomCursor />
      <Navbar theme={theme} setTheme={setTheme} onCommandOpen={() => setCommandOpen(true)} />
      <CommandMenu open={commandOpen} onClose={() => setCommandOpen(false)} />

      {/* Yahan bhi safety ke liye overflow clip lagaya hai taake sticky scroll blocks glitch na kare */}
      <IntroProvider>
        <main id="main-content" tabIndex={-1} className="relative z-10 w-full overflow-x-clip">
          <Hero />
          <Skills />
          <About />
          <Experience />
          <ProjectsShowcase />
          <Contact />
        </main>
      </IntroProvider>
    </div>
  );
}