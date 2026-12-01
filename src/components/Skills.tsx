import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "../utils/cn";

type SkillGroup = "Core" | "Frameworks" | "Styling" | "Backend & Data" | "Platform";

interface Skill {
  name: string;
  group: SkillGroup;
  weight: 1 | 2 | 3;
  related: string[];
}

interface PositionedSkill extends Skill {
  x: number;
  y: number;
}

const skills: Skill[] = [
  { name: "React.js", group: "Frameworks", weight: 2, related: ["Next.js", "React Router", "JavaScript (ES6+)", "TypeScript"] },
  { name: "JavaScript (ES6+)", group: "Core", weight: 2, related: ["TypeScript", "React.js", "HTML5", "Git & GitHub"] },
  { name: "TypeScript", group: "Core", weight: 2, related: ["JavaScript (ES6+)", "React.js", "Next.js", "Git & GitHub"] },
  { name: "Apex", group: "Platform", weight: 3, related: ["Salesforce", "LWC"] },
  { name: "HTML5", group: "Core", weight: 3, related: ["CSS3", "JavaScript (ES6+)", "Responsive UI"] },
  { name: "CSS3", group: "Styling", weight: 3, related: ["HTML5", "Tailwind CSS", "Bootstrap", "Responsive UI"] },
  { name: "Next.js", group: "Frameworks", weight: 2, related: ["React.js", "TypeScript", "Tailwind CSS", "Supabase"] },
  { name: "Tailwind CSS", group: "Styling", weight: 2, related: ["Next.js", "CSS3", "Responsive UI", "React.js"] },
  { name: "Bootstrap", group: "Styling", weight: 3, related: ["CSS3", "HTML5", "Responsive UI"] },
  { name: "Chakra UI", group: "Styling", weight: 3, related: ["React.js", "Responsive UI", "CSS3"] },
  { name: "React Router", group: "Frameworks", weight: 2, related: ["React.js", "JavaScript (ES6+)", "TypeScript"] },
  { name: "Responsive UI", group: "Styling", weight: 3, related: ["HTML5", "CSS3", "Tailwind CSS", "Bootstrap", "Chakra UI"] },
  { name: "Salesforce", group: "Platform", weight: 2, related: ["Apex", "LWC"] },
  { name: "WordPress", group: "Platform", weight: 2, related: ["PHP", "Shopify"] },
  { name: "Shopify", group: "Platform", weight: 2, related: ["WordPress"] },
  { name: "LWC", group: "Platform", weight: 2, related: ["Salesforce", "Apex"] },
  { name: "Laravel", group: "Backend & Data", weight: 1, related: ["PHP", "SQL"] },
  { name: "PHP", group: "Backend & Data", weight: 1, related: ["Laravel", "SQL", "WordPress"] },
  { name: "Git & GitHub", group: "Core", weight: 2, related: ["JavaScript (ES6+)", "TypeScript"] },
  { name: "Supabase", group: "Backend & Data", weight: 1, related: ["Next.js", "TypeScript", "SQL"] },
  { name: "SQL", group: "Backend & Data", weight: 1, related: ["Supabase", "Laravel", "PHP"] },
];

const groupColor: Record<SkillGroup, string> = {
  Core: "var(--theme-primary)",
  Frameworks: "var(--text-tertiary)",
  Styling: "var(--theme-secondary)",
  "Backend & Data": "var(--theme-secondary-dark)",
  Platform: "var(--text-primary)",
};

interface NodeSize {
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

function getChipSize(name: string): NodeSize {
  return { width: name.length * 7.8 + 45, height: 36 };
}

function trimConnection(
  from: Point,
  to: Point,
  fromSize: NodeSize,
  toSize: NodeSize,
  boardWidth: number,
  boardHeight: number,
) {
  const dx = ((to.x - from.x) / 100) * boardWidth;
  const dy = ((to.y - from.y) / 100) * boardHeight;
  const distance = Math.hypot(dx, dy);
  if (!distance) return null;

  const edgeFraction = (size: NodeSize) => Math.min(
    dx ? size.width / 2 / Math.abs(dx) : Infinity,
    dy ? size.height / 2 / Math.abs(dy) : Infinity,
  ) + 4 / distance;
  const start = edgeFraction(fromSize);
  const end = 1 - edgeFraction(toSize);
  if (start >= end) return null;

  return {
    x1: from.x + (to.x - from.x) * start,
    y1: from.y + (to.y - from.y) * start,
    x2: from.x + (to.x - from.x) * end,
    y2: from.y + (to.y - from.y) * end,
  };
}

function layout(width: number, height: number): PositionedSkill[] {
  const groupSlots: Record<SkillGroup, Point[]> = {
    Frameworks: [{ x: 16, y: 38 }, { x: 27, y: 51 }, { x: 16, y: 64 }],
    Core: [{ x: 85, y: 37 }, { x: 87, y: 49 }, { x: 85, y: 61 }, { x: 87, y: 73 }],
    Styling: [{ x: 37, y: 71 }, { x: 63, y: 71 }, { x: 27, y: 86 }, { x: 50, y: 86 }, { x: 75, y: 86 }],
    "Backend & Data": [{ x: 16, y: 14 }, { x: 32, y: 14 }, { x: 16, y: 27 }, { x: 32, y: 27 }],
    Platform: [{ x: 49, y: 14 }, { x: 72, y: 14 }, { x: 66, y: 27 }, { x: 46, y: 27 }, { x: 85, y: 27 }],
  };
  const groupIndexes: Record<SkillGroup, number> = {
    Frameworks: 0,
    Core: 0,
    Styling: 0,
    "Backend & Data": 0,
    Platform: 0,
  };

  const positioned = skills.map((skill) => {
    const slot = groupSlots[skill.group][groupIndexes[skill.group]];
    groupIndexes[skill.group] += 1;
    return { ...skill, ...slot };
  });

  const boxes = positioned.map((node) => getChipSize(node.name));
  const x = positioned.map((node) => (node.x / 100) * width);
  const y = positioned.map((node) => (node.y / 100) * height);
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  for (let iteration = 0; iteration < 400; iteration += 1) {
    for (let i = 0; i < positioned.length; i += 1) {
      const centerOverlapX = 108 - Math.abs(x[i] - width / 2);
      const centerOverlapY = 116 - Math.abs(y[i] - height / 2);
      if (centerOverlapX > 0 && centerOverlapY > 0) {
        if (centerOverlapX < centerOverlapY) {
          const direction = x[i] < width / 2 ? -1 : 1;
          x[i] += direction * (centerOverlapX + 8);
        } else {
          const direction = y[i] < height / 2 ? -1 : 1;
          y[i] += direction * (centerOverlapY + 8);
        }
      }

      x[i] = clamp(x[i], boxes[i].width / 2 + 8, width - boxes[i].width / 2 - 8);
      y[i] = clamp(y[i], boxes[i].height / 2 + 8, height - boxes[i].height / 2 - 8);
    }

    for (let i = 0; i < positioned.length; i += 1) {
      for (let j = i + 1; j < positioned.length; j += 1) {
        const overlapX = (boxes[i].width + boxes[j].width) / 2 + 12 - Math.abs(x[i] - x[j]);
        const overlapY = (boxes[i].height + boxes[j].height) / 2 + 10 - Math.abs(y[i] - y[j]);
        if (overlapX <= 0 || overlapY <= 0) continue;

        if (overlapX < overlapY) {
          const direction = x[i] === x[j] ? (i % 2 === 0 ? -1 : 1) : Math.sign(x[i] - x[j]);
          x[i] += direction * (overlapX / 2 + 1);
          x[j] -= direction * (overlapX / 2 + 1);
          x[i] = clamp(x[i], boxes[i].width / 2 + 8, width - boxes[i].width / 2 - 8);
          x[j] = clamp(x[j], boxes[j].width / 2 + 8, width - boxes[j].width / 2 - 8);
        } else {
          const direction = y[i] === y[j] ? (i % 2 === 0 ? -1 : 1) : Math.sign(y[i] - y[j]);
          y[i] += direction * (overlapY / 2 + 1);
          y[j] -= direction * (overlapY / 2 + 1);
          y[i] = clamp(y[i], boxes[i].height / 2 + 8, height - boxes[i].height / 2 - 8);
          y[j] = clamp(y[j], boxes[j].height / 2 + 8, height - boxes[j].height / 2 - 8);
        }
      }
    }
  }

  return positioned.map((node, index) => ({
    ...node,
    x: (x[index] / width) * 100,
    y: (y[index] / height) * 100,
  }));
}

export default function Skills() {
  const [boardSize, setBoardSize] = useState({ width: 1000, height: 625 });
  const nodes = useMemo(() => layout(boardSize.width, boardSize.height), [boardSize]);
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState("Next.js");
  const [hasSelection, setHasSelection] = useState(false);
  const [activeGroup, setActiveGroup] = useState<SkillGroup | null>(null);
  const connectionMaskPrefix = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const board = ref.current;
    if (!board) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      setBoardSize((current) => current.width === width && current.height === height ? current : { width, height });
    });
    observer.observe(board);
    return () => observer.disconnect();
  }, []);

  const focused = nodes.find((node) => node.name === hover) ?? nodes.find((node) => node.name === selected);
  const groups = Array.from(new Set(skills.map((skill) => skill.group)));
  const isRelated = (node: PositionedSkill) => Boolean(
    (activeGroup && node.group === activeGroup) || focused?.related.includes(node.name),
  );
  const selectSkill = (name: string) => {
    setSelected(name);
    setHasSelection(true);
    setActiveGroup(null);
  };
  const selectCategory = (group: SkillGroup, skillName: string) => {
    setSelected(skillName);
    setHasSelection(true);
    setActiveGroup(group);
  };
  const relatedNodes = focused
    ? focused.related.map((name) => nodes.find((node) => node.name === name)).filter((node): node is PositionedSkill => Boolean(node))
    : [];
  const connections = focused
    ? [
        {
          key: "focused",
          from: { x: 50, y: 50 },
          to: focused,
          fromSize: { width: 80, height: 80 },
          fromName: null,
        },
        ...relatedNodes.map((node, index) => ({
          key: `related-${index}`,
          from: focused,
          to: node,
          fromSize: getChipSize(focused.name),
          fromName: focused.name,
        })),
      ].flatMap((connection, index) => {
        const points = trimConnection(
          connection.from,
          connection.to,
          connection.fromSize,
          getChipSize(connection.to.name),
          boardSize.width,
          boardSize.height,
        );
        if (!points) return [];

        const blockers = nodes.filter((node) => (
          node.name !== connection.to.name && node.name !== connection.fromName
        ));
        const maskRects = blockers.map((node) => {
          const size = getChipSize(node.name);
          const maskWidth = ((size.width + 12) / boardSize.width) * 100;
          const maskHeight = ((size.height + 10) / boardSize.height) * 100;
          return {
            x: node.x - maskWidth / 2,
            y: node.y - maskHeight / 2,
            width: maskWidth,
            height: maskHeight,
          };
        });

        if (connection.fromName) {
          const maskWidth = (100 / boardSize.width) * 100;
          const maskHeight = (120 / boardSize.height) * 100;
          maskRects.push({
            x: 50 - maskWidth / 2,
            y: 50 - maskHeight / 2,
            width: maskWidth,
            height: maskHeight,
          });
        }

        return [{
          ...connection,
          points,
          maskId: `${connectionMaskPrefix}-${index}`,
          maskRects,
        }];
      })
    : [];

  return (
    <section id="skills" className="relative overflow-hidden pt-5 pb-8 sm:pt-6 sm:pb-10 md:pt-6 md:pb-10 lg:pt-6 lg:pb-10">
      <div className="mx-auto max-w-[1500px] px-5 md:px-10">
        <div className="mb-8 max-w-3xl md:mb-16">
          <div className="font-mono text-xs uppercase tracking-[0.3em] text-(--theme-primary)">/ 02 — Toolkit</div>
          <h2 className="section-heading">
            My full-stack toolkit.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-(--text-tertiary) sm:text-lg">
            Technologies I use to build across the front end, back end, and data layer.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.4fr_0.6fr] lg:gap-12">
          <div
            ref={ref}
            onMouseLeave={() => setHover(null)}
            style={{
              borderColor: "var(--glass-border)",
              backgroundColor: "var(--glass-bg)",
            }}
            className="relative hidden aspect-4/3 w-full overflow-hidden border sm:block sm:aspect-16/10"
          >
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                {connections.map((connection) => (
                  <mask
                    key={connection.maskId}
                    id={connection.maskId}
                    maskUnits="userSpaceOnUse"
                    style={{ maskType: "luminance" }}
                  >
                    <rect x="0" y="0" width="100" height="100" fill="var(--text-white)" />
                    {connection.maskRects.map((rect, index) => (
                      <rect
                        key={`${connection.maskId}-blocker-${index}`}
                        x={rect.x}
                        y={rect.y}
                        width={rect.width}
                        height={rect.height}
                        fill="var(--theme-bg-darkest)"
                      />
                    ))}
                  </mask>
                ))}
              </defs>
              <ellipse cx="50" cy="50" rx="24" ry="18.7" fill="none" stroke="var(--glass-border)" strokeWidth="0.15" />
              <ellipse cx="50" cy="50" rx="42" ry="32.8" fill="none" stroke="var(--glass-border)" strokeWidth="0.15" />
              {focused && connections.map((connection) => (
                connection.key === "focused"
                  ? (
                    <line
                      key={connection.key}
                      {...connection.points}
                      mask={`url(#${connection.maskId})`}
                      stroke="var(--theme-primary-light)"
                      strokeWidth="0.25"
                    />
                  )
                  : (
                <motion.line
                  key={connection.key}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.6 }}
                  {...connection.points}
                  mask={`url(#${connection.maskId})`}
                  stroke="var(--theme-primary-light)"
                  strokeWidth={0.18}
                  strokeDasharray="1 0.6"
                />
                  )
              ))}
            </svg>

            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <motion.div
                animate={{ boxShadow: hover ? "0 0 60px var(--cursor-hover-bg)" : "0 0 30px var(--glass-border)" }}
                className="font-display mx-auto grid h-16 w-16 place-items-center rounded-full text-xl font-extrabold sm:h-20 sm:w-20 sm:text-2xl"
                style={{ backgroundColor: "var(--theme-primary)", color: "var(--theme-bg-darkest)" }}
              >
                FS
              </motion.div>
              <div className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] sm:tracking-[0.3em]" style={{ color: "var(--text-tertiary)" }}>
                Full-Stack
              </div>
            </div>

            {nodes.map((node, index) => {
              const lit = focused?.name === node.name;
              const kin = isRelated(node) && !lit;
              const dim = Boolean((hover || hasSelection) && focused && !lit && !kin);
              return (
                <motion.button
                  key={node.name}
                  type="button"
                  onMouseEnter={() => {
                    setActiveGroup(null);
                    setHover(node.name);
                  }}
                  onFocus={() => {
                    setHover(null);
                    selectSkill(node.name);
                  }}
                  onBlur={() => setHover(null)}
                  onClick={() => selectSkill(node.name)}
                  aria-label={`${node.name} — ${node.group}`}
                  aria-pressed={selected === node.name}
                  animate={{
                    scale: lit ? 1.15 : kin ? 1.03 : 1,
                    opacity: dim ? 0.45 : 1,
                    y: [0, -4, 0],
                  }}
                  transition={{
                    scale: { duration: 0.4 },
                    opacity: { duration: 0.4 },
                    y: { duration: 4 + (index % 4), repeat: Infinity, ease: "easeInOut", delay: index * 0.15 },
                  }}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] backdrop-blur-sm transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-3 sm:py-1.5 sm:text-[11px] sm:tracking-[0.12em]",
                  )}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    borderColor: lit ? "var(--theme-primary-light)" : kin ? groupColor[node.group] : "var(--glass-border)",
                    backgroundColor: lit ? "var(--theme-primary-light)" : "var(--theme-bg-darkest)",
                    color: lit ? "var(--theme-bg-darkest)" : "var(--text-primary)",
                    outlineColor: groupColor[node.group],
                  }}
                >
                  <span
                    className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                    style={{ background: groupColor[node.group] }}
                  />
                  {node.name}
                </motion.button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5 min-[380px]:grid-cols-2 sm:hidden">
            {groups.map((group) => (
              <div key={group} className="min-w-0 border-b pb-4" style={{ borderColor: "var(--glass-border)" }}>
                <button
                  type="button"
                  onClick={() => {
                    const firstSkill = skills.find((skill) => skill.group === group);
                    if (firstSkill) selectCategory(group, firstSkill.name);
                  }}
                  onFocus={() => {
                    const firstSkill = skills.find((skill) => skill.group === group);
                    if (firstSkill) selectCategory(group, firstSkill.name);
                  }}
                  aria-pressed={activeGroup === group}
                  className="mb-3 flex w-full items-center justify-between gap-2 text-left font-mono text-[9px] uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ color: "var(--text-tertiary)", outlineColor: groupColor[group] }}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: groupColor[group] }} />
                    <span className="wrap-break-word">{group}</span>
                  </span>
                  <span className="shrink-0" style={{ color: "var(--text-muted)" }}>{skills.filter((skill) => skill.group === group).length}</span>
                </button>
                <div className="flex flex-wrap gap-1.5">
                  {skills.filter((skill) => skill.group === group).map((skill) => {
                    const isSelected = focused?.name === skill.name;
                    const isHighlighted = isRelated(skill);
                    const dim = Boolean(hasSelection && focused && !isSelected && !isHighlighted);
                    return (
                      <button
                        key={skill.name}
                        type="button"
                        onClick={() => selectSkill(skill.name)}
                        onFocus={() => {
                          setHover(null);
                          selectSkill(skill.name);
                        }}
                        aria-pressed={selected === skill.name}
                        className={cn(
                          "max-w-full wrap-break-word rounded-sm border px-2 py-1.5 text-left font-mono text-[9px] leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
                        )}
                        style={{
                          borderColor: isSelected ? "var(--theme-primary-light)" : isHighlighted ? groupColor[group] : "var(--glass-border)",
                          backgroundColor: isSelected ? "var(--theme-primary-light)" : "var(--glass-bg)",
                          color: isSelected ? "var(--theme-bg-darkest)" : "var(--text-primary)",
                          outlineColor: groupColor[group],
                          opacity: dim ? 0.45 : 1,
                        }}
                      >
                        {skill.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-8">
            <div className="border p-6" style={{ borderColor: "var(--glass-border)" }}>
              <div className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>Focused node</div>
              <div className="font-display mt-3 min-h-10 wrap-break-word text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: "var(--text-white)" }}>
                {focused?.name ?? "—"}
              </div>
              <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--theme-primary)" }}>
                {focused?.group ?? "Select a skill"}
              </div>
              <div className="mt-5 flex gap-1" aria-label={focused ? `Usage depth: ${focused.weight} out of 3` : "Usage depth"}>
                {[1, 2, 3].map((weight) => (
                  <span
                    key={weight}
                    className="h-1 flex-1 transition-colors duration-500"
                    style={{ backgroundColor: focused && weight <= focused.weight ? "var(--theme-primary)" : "var(--glass-border)" }}
                  />
                ))}
              </div>
              <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--text-muted)" }}>
                {focused ? (focused.weight === 3 ? "Daily use" : focused.weight === 2 ? "Regular use" : "Exploring") : "Usage depth"}
              </div>
              <p className="mt-2 font-mono text-[10px] leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
                Usage depth reflects how regularly I work with each skill.
              </p>
            </div>

            <ul className="hidden space-y-3 lg:block">
              {groups.map((group) => {
                const firstSkill = nodes.find((node) => node.group === group);
                return (
                  <li key={group}>
                    <button
                      type="button"
                      onMouseEnter={() => firstSkill && setHover(firstSkill.name)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => {
                        setHover(null);
                        if (firstSkill) selectCategory(group, firstSkill.name);
                      }}
                      onClick={() => firstSkill && selectCategory(group, firstSkill.name)}
                      aria-pressed={activeGroup === group}
                      className="flex w-full items-center justify-between border-b pb-3 text-left font-mono text-[11px] uppercase tracking-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{ borderColor: "var(--glass-border)", outlineColor: groupColor[group] }}
                    >
                      <span className="flex items-center gap-3" style={{ color: "var(--text-primary)" }}>
                        <span className="h-2 w-2 rounded-full" style={{ background: groupColor[group] }} />
                        {group}
                      </span>
                      <span style={{ color: "var(--text-muted)" }}>{skills.filter((skill) => skill.group === group).length}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}