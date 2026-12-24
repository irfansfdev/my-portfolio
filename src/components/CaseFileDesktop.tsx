import { useEffect, useRef, useState, type Dispatch, type KeyboardEvent, type SetStateAction } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ExternalLink, GitBranch } from "lucide-react";
import type { ProjectEntry } from "./Projects";
import ProjectDevices from "./ProjectDevices";
import { useIntro } from "./IntroProvider";
import styles from "./CaseFileDesktop.module.css";

type MotionTokens = {
  mainSeconds: number;
  staggerSeconds: number;
  motionScale: number;
  ease: [number, number, number, number];
};
const STACK_QUERY = "(min-width: 1024px) and (min-height: 700px)";
const UI_INSTRUCTION = /^(select|click|tap|choose|scroll|press)\b/i;

function getSummary(project: ProjectEntry) {
  const summary = project.summary?.trim();
  if (summary && !UI_INSTRUCTION.test(summary)) return summary;
  const sentence = project.description.match(/^.*?[.!?](?=\s|$)/)?.[0]?.trim() ?? project.description.trim();
  return sentence && !UI_INSTRUCTION.test(sentence) ? sentence : "";
}

function getThemeValue(name: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!value) throw new Error(`Missing theme token: ${name}`);
  return value;
}

function getDocumentTop(element: HTMLElement) {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
}

function getPanelDocumentTop(panel: HTMLElement) {
  const main = panel.closest<HTMLElement>("#case-file-panels");
  if (!main) return getDocumentTop(panel);
  let top = getDocumentTop(main);
  for (const child of Array.from(main.children)) {
    if (child === panel) return top;
    const element = child as HTMLElement;
    top += element.offsetHeight + Number.parseFloat(getComputedStyle(element).marginBottom);
  }
  return top;
}

export default function CaseFileDesktop({
  projects,
  activeIndex,
  motionDisabled,
  motionTokens,
  onActiveChange,
  onOpenProject,
}: {
  projects: ProjectEntry[];
  activeIndex: number;
  motionDisabled: boolean;
  motionTokens: MotionTokens;
  onActiveChange: Dispatch<SetStateAction<number>>;
  onOpenProject: (index: number) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const panelRefs = useRef(new Map<string, HTMLElement>());
  const [progress, setProgress] = useState(0);
  const [stackingEnabled, setStackingEnabled] = useState(() => window.matchMedia(STACK_QUERY).matches);
  const [compactLayout, setCompactLayout] = useState(() => window.matchMedia("(max-width: 1023px)").matches);
  const { allowBackgroundPrefetch } = useIntro();
  const displayIndex = Math.max(0, Math.min(activeIndex, projects.length - 1));
  const gridStyle = getThemeValue("--grid-style");

  if (!["lines", "dots", "none"].includes(gridStyle)) {
    throw new Error(`Unsupported --grid-style token value: ${gridStyle}`);
  }

  useEffect(() => {
    const mediaQuery = window.matchMedia(STACK_QUERY);
    const updateStacking = () => setStackingEnabled(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateStacking);
    return () => mediaQuery.removeEventListener("change", updateStacking);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1023px)");
    const updateLayout = () => setCompactLayout(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  useEffect(() => {
    let frame = 0;
    const updatePanels = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const section = sectionRef.current;
        if (!section) return;
        const panels = projects
          .map((project) => panelRefs.current.get(project.id))
          .filter((panel): panel is HTMLElement => panel !== undefined);
        const stickyTop = Number.parseFloat(getComputedStyle(section).getPropertyValue("--sticky-header-offset"));
        const coverProgress = panels.map((panel, index) => {
          const next = panels[index + 1];
          if (!stackingEnabled || !next) return 0;
          const panelBounds = panel.getBoundingClientRect();
          const nextBounds = next.getBoundingClientRect();
          if (panelBounds.height <= 0) return 0;
          return Math.max(0, Math.min(1, (panelBounds.bottom - nextBounds.top) / panelBounds.height));
        });

        panels.forEach((panel, index) => {
          const surface = panel.querySelector<HTMLElement>("[data-case-surface]");
          if (!surface) throw new Error("Missing panel surface for stack progress.");
          const covered = coverProgress[index] ?? 0;
          const hidden = stackingEnabled && covered >= 0.999 && (coverProgress[index + 1] ?? 0) > 0;
          surface.style.setProperty("--cover-progress", String(covered));
          panel.dataset.hidden = String(hidden);
          panel.setAttribute("aria-hidden", String(hidden));
          panel.style.pointerEvents = hidden ? "none" : "auto";
        });

        if (panels.length === 0) return;
        const compactBar = section.querySelector<HTMLElement>("[data-case-compact-bar]");
        const activeBoundary = !stackingEnabled && compactBar?.getClientRects().length
          ? compactBar.getBoundingClientRect().bottom + 8
          : stickyTop + 2;
        const nextActive = Math.max(0, panels.reduce((current, panel, index) =>
          panel.getBoundingClientRect().top <= activeBoundary ? index : current, -1));
        const projectIndex = projects.findIndex((project) => project.id === panels[nextActive].dataset.projectId);
        if (projectIndex >= 0) onActiveChange(projectIndex);
        setProgress(projects.length > 0 ? (nextActive + 1) / projects.length : 0);
      });
    };

    updatePanels();
    window.addEventListener("scroll", updatePanels, { passive: true });
    window.addEventListener("resize", updatePanels);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updatePanels);
      window.removeEventListener("resize", updatePanels);
    };
  }, [onActiveChange, projects, stackingEnabled]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable='true']")) return;
    if (event.key === "Enter" && event.target === event.currentTarget) {
      event.preventDefault();
      onOpenProject(displayIndex);
      return;
    }
    if (target.closest("button, a")) return;
    if (["j", "J", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      onIndexSelect(projects[(displayIndex + 1) % projects.length]);
    } else if (["k", "K", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const previousIndex = (displayIndex - 1 + projects.length) % projects.length;
      onIndexSelect(projects[previousIndex]);
    }
  };

  const onIndexSelect = (project: ProjectEntry) => {
    const panel = panelRefs.current.get(project.id);
    if (panel) {
      const documentTop = getPanelDocumentTop(panel);
      const stickyTop = Number.parseFloat(
        getComputedStyle(sectionRef.current ?? document.documentElement).getPropertyValue("--sticky-header-offset"),
      );
      window.scrollTo({
        top: documentTop - stickyTop,
        behavior: motionDisabled ? "auto" : "smooth",
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="projects"
      className={styles.section}
      data-motion-disabled={motionDisabled}
      aria-labelledby="selected-work-heading"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <p className={styles.eyebrow}>/ 05 — Projects</p>
          <h2 className={`${styles.heading} section-heading`} id="selected-work-heading">
            <motion.span
              initial={motionDisabled ? false : { opacity: 0, y: compactLayout ? 16 * motionTokens.motionScale : 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: motionDisabled ? 0 : motionTokens.mainSeconds, ease: motionTokens.ease }}
            >
              Selected
            </motion.span>
            <motion.span
              initial={motionDisabled ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: motionDisabled ? 0 : motionTokens.mainSeconds,
                delay: motionDisabled ? 0 : motionTokens.staggerSeconds,
                ease: motionTokens.ease,
              }}
            >
              Work<span className={styles.accentDot}>.</span>
            </motion.span>
          </h2>
        </div>
        <p className={styles.subtitle}>A closer look at the systems behind the screen.</p>
      </header>

      <div className={styles.compactBar} data-case-compact-bar aria-live="polite">
        <span className={styles.counter} aria-current="true">
          {String(displayIndex + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
        </span>
        <span
          className={styles.compactProgress}
          role="progressbar"
          aria-label="Selected Work project progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <span style={{ transform: `scaleX(${progress})` }} />
        </span>
      </div>

      <div className={styles.desktopGrid}>
        <aside className={styles.rail} aria-label="Project navigation">
          <nav className={styles.index} aria-label="Projects">
            <div className={styles.progressTrack} aria-hidden="true">
              <span
                className={styles.progressFill}
                style={{ transform: `scaleY(${(displayIndex + 0.5) / projects.length})` }}
              />
            </div>
            {projects.map((project, index) => (
              <button
                className={styles.indexItem}
                key={project.id}
                type="button"
                aria-current={displayIndex === index ? "true" : undefined}
                onClick={() => onIndexSelect(project)}
              >
                <span className={styles.indexNumber}>{String(index + 1).padStart(2, "0")}</span>
                <span className={styles.indexTitle}>{project.title}</span>
              </button>
            ))}
          </nav>
          <p className={styles.railCounter}>
            {String(displayIndex + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
          </p>
        </aside>

        <main className={styles.main} id="case-file-panels">
          {projects.map((project, index) => {
            const status = project.status;
            const visibleTechnologies = compactLayout ? project.technologies : project.technologies.slice(0, 4);

            return (
              <motion.article
                className={styles.panel}
                key={project.id}
                id={`case-file-panel-${project.id}`}
                data-project-id={project.id}
                data-stacking-disabled={!stackingEnabled}
                ref={(element) => {
                  if (element) panelRefs.current.set(project.id, element);
                  else panelRefs.current.delete(project.id);
                }}
                style={{ zIndex: index + 1 }}
              >
                <motion.div
                  className={styles.panelReveal}
                  initial={motionDisabled ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: motionDisabled ? 0 : motionTokens.mainSeconds,
                    delay: motionDisabled ? 0 : index * motionTokens.staggerSeconds,
                    ease: motionTokens.ease,
                  }}
                >
                <div className={styles.surface} data-case-surface data-grid-style={gridStyle}>
                  <div className={styles.decoration} aria-hidden="true">
                    <span className={styles.texture} />
                    <span className={styles.glowLayer} />
                    <span className={styles.coverVeil} />
                  </div>
                  <div className={styles.contentClip}>
                    <div className={styles.panelContent}>
                    <div className={styles.topStrip}>
                      <span className={styles.outlineNumber}>{String(index + 1).padStart(2, "0")}</span>
                      <span className={styles.categoryLabel}>{project.category}</span>
                      {status && (
                        <span className={styles.status} data-status={status}>
                          <i aria-hidden="true" />
                          {status === "live" ? "Live" : "In progress"}
                        </span>
                      )}
                    </div>

                    <div className={styles.panelBody}>
                      <div className={styles.projectInfo}>
                        <h3
                          className={styles.projectTitle}
                          role={compactLayout ? "button" : undefined}
                          tabIndex={compactLayout ? 0 : undefined}
                          onClick={(event) => {
                            if (compactLayout) {
                              event.currentTarget.focus();
                              onOpenProject(index);
                            }
                          }}
                          onKeyDown={(event) => {
                            if (compactLayout && (event.key === "Enter" || event.key === " ")) {
                              event.preventDefault();
                              onOpenProject(index);
                            }
                          }}
                        >
                          {project.title}
                        </h3>
                        {getSummary(project) && <p className={styles.description}>{getSummary(project)}</p>}
                        {visibleTechnologies.length > 0 && (
                          <div className={styles.technologies} aria-label={`${project.title} technologies`}>
                            {visibleTechnologies.map((technology) => (
                              <span className={styles.technology} key={technology}>{technology}</span>
                            ))}
                            {project.technologies.length > visibleTechnologies.length && (
                              <span className={styles.technology}>
                                +{project.technologies.length - visibleTechnologies.length}
                              </span>
                            )}
                          </div>
                        )}
                        {project.facts && project.facts.length > 0 && (
                          <div
                            className={styles.facts}
                            aria-label={`${project.title} key facts`}
                            style={{ gridTemplateColumns: `repeat(${Math.min(project.facts.length, 3)}, minmax(0, 1fr))` }}
                          >
                            {project.facts.slice(0, 3).map((fact) => (
                              <div className={styles.fact} key={`${fact.label}-${fact.value}`}>
                                <strong>{fact.value}</strong>
                                <span>{fact.label}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {project.highlights && project.highlights.length > 0 && (
                          <ul className={styles.highlights} aria-label={`${project.title} key features`}>
                            {project.highlights.slice(0, 3).map((highlight) => (
                              <li key={highlight}>
                                <ArrowUpRight size={13} aria-hidden="true" />
                                <span>{highlight}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className={styles.actions}>
                          <button
                            className={styles.openButton}
                            type="button"
                            data-cursor-action="open"
                            onClick={() => onOpenProject(index)}
                          >
                            Open case study
                            <span><ArrowUpRight size={16} aria-hidden="true" /></span>
                          </button>
                          <div className={styles.secondaryActions}>
                            <a className={styles.secondaryButton} href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                              <GitBranch size={16} aria-hidden="true" /> GitHub
                            </a>
                            <a className={styles.secondaryButton} href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={16} aria-hidden="true" /> Live project
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className={styles.devices}>
                        <ProjectDevices
                          project={project}
                          enabled={allowBackgroundPrefetch && (index === displayIndex || index === displayIndex + 1)}
                          priority={allowBackgroundPrefetch && index >= displayIndex && index < displayIndex + 3}
                          desktopLayoutId={`selected-work-preview-${project.id}`}
                          onOpen={() => onOpenProject(index)}
                        />
                      </div>
                    </div>

                    </div>
                  </div>
                </div>
                </motion.div>
              </motion.article>
            );
          })}
        </main>
      </div>

    </section>
  );
}
