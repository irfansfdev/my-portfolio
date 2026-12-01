import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useReducedMotion, type AnimationPlaybackControls } from "framer-motion";
import {
  Check,
  BookOpen,
  Calculator,
  ChevronDown,
  Globe2,
  GraduationCap,
  LockKeyhole,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  TriangleAlert,
} from "lucide-react";

const EDUCATION_CONFIG = {
  tag: "Platform Simulation",
  title: "Global Education",
  description:
    "A full-stack platform empowering students to navigate international education. Select a module to explore the dashboard's interactive capabilities in real time.",
  technologies: ["React", "Node.js", "PostgreSQL", "Interactive UI"],
  modules: [
    {
      id: "finder",
      title: "Global University Finder",
      description: "Compare universities by country, rank and fit.",
      path: "global-ed.app/finder",
      Icon: Globe2,
    },
    {
      id: "courses",
      title: "Smart Course Search",
      description: "Find specialised programs by field and level.",
      path: "global-ed.app/courses",
      Icon: Search,
    },
    {
      id: "scholarships",
      title: "Scholarship Calculator",
      description: "Estimate financial aid from your profile.",
      path: "global-ed.app/scholarships",
      Icon: Calculator,
    },
  ],
  countries: ["All", "USA", "UK", "Canada", "Germany", "Australia"],
  universityFields: ["All fields", "Computer Science", "Business", "Engineering", "Medicine"],
  universities: [
    {
      id: "northstar",
      name: "Northstar University",
      city: "Boston",
      country: "USA",
      rank: 1,
      match: 97,
      field: "Computer Science",
      tuition: "$28k–$42k",
      intakes: "September / January",
      programs: ["Computer Science", "Data Analytics", "Robotics"],
    },
    {
      id: "westbridge",
      name: "Westbridge Institute",
      city: "Oxford",
      country: "UK",
      rank: 2,
      match: 94,
      field: "Business",
      tuition: "$30k–$44k",
      intakes: "September / April",
      programs: ["Business", "Economics", "Public Policy"],
    },
    {
      id: "maple-coast",
      name: "Maple Coast University",
      city: "Vancouver",
      country: "Canada",
      rank: 3,
      match: 92,
      field: "Engineering",
      tuition: "$24k–$38k",
      intakes: "September / May",
      programs: ["Engineering", "Computer Science", "Design"],
    },
    {
      id: "rhine-valley",
      name: "Rhine Valley Technical",
      city: "Munich",
      country: "Germany",
      rank: 4,
      match: 89,
      field: "Computer Science",
      tuition: "$18k–$32k",
      intakes: "October / April",
      programs: ["Computer Science", "Automation", "Mathematics"],
    },
    {
      id: "southern-cross",
      name: "Southern Cross University",
      city: "Melbourne",
      country: "Australia",
      rank: 5,
      match: 87,
      field: "Medicine",
      tuition: "$26k–$41k",
      intakes: "February / July",
      programs: ["Medicine", "Health Science", "Biology"],
    },
    {
      id: "pacific-crest",
      name: "Pacific Crest College",
      city: "Seattle",
      country: "USA",
      rank: 6,
      match: 84,
      field: "Business",
      tuition: "$22k–$36k",
      intakes: "September / January",
      programs: ["Business", "Finance", "Marketing"],
    },
  ],
  courseLevels: ["Bachelor", "Master", "PhD"],
  courseFields: ["CS", "Business", "Engineering", "Medicine"],
  courses: [
    { id: "bsc-computing", name: "BSc Computer Science", university: "Northstar University", level: "Bachelor", field: "CS", duration: "3 years", language: "English", fit: 91 },
    { id: "bba-analytics", name: "BBA Business Analytics", university: "Westbridge Institute", level: "Bachelor", field: "Business", duration: "4 years", language: "English", fit: 86 },
    { id: "beng-systems", name: "BEng Systems Engineering", university: "Maple Coast University", level: "Bachelor", field: "Engineering", duration: "4 years", language: "English", fit: 89 },
    { id: "bmed-health", name: "Bachelor of Health Science", university: "Southern Cross University", level: "Bachelor", field: "Medicine", duration: "3 years", language: "English", fit: 82 },
    { id: "msc-ai", name: "MSc Applied AI", university: "Rhine Valley Technical", level: "Master", field: "CS", duration: "2 years", language: "English", fit: 96 },
    { id: "mba-global", name: "MBA Global Strategy", university: "Westbridge Institute", level: "Master", field: "Business", duration: "2 years", language: "English", fit: 88 },
    { id: "meng-energy", name: "MEng Renewable Energy", university: "Maple Coast University", level: "Master", field: "Engineering", duration: "2 years", language: "English", fit: 93 },
    { id: "phd-health", name: "PhD Public Health Systems", university: "Southern Cross University", level: "PhD", field: "Medicine", duration: "4 years", language: "English", fit: 85 },
  ],
  scholarships: [
    { id: "merit", name: "Merit Excellence Scholarship", minimumGpa: 3.5, minimumIelts: 7.0, maximumBudget: 45000, award: 8000 },
    { id: "access", name: "Global Access Grant", minimumGpa: 3.0, minimumIelts: 6.0, maximumBudget: 32000, award: 5000 },
    { id: "innovators", name: "Future Innovators Fund", minimumGpa: 3.8, minimumIelts: 7.5, maximumBudget: 52000, award: 10000 },
    { id: "emerging", name: "Emerging Scholars Award", minimumGpa: 3.2, minimumIelts: 6.5, maximumBudget: 18000, award: 4000 },
  ],
  calculator: {
    annualTuition: 38000,
    maximumAidRate: 0.6,
    gpa: { min: 2, max: 4, step: 0.1, initial: 3.6 },
    ielts: { min: 5, max: 9, step: 0.5, initial: 7 },
    budget: { min: 5000, max: 60000, step: 1000, initial: 22000 },
    presets: [
      { id: "average", label: "Average", gpa: 3.0, ielts: 6.5, budget: 36000 },
      { id: "strong", label: "Strong", gpa: 3.6, ielts: 7.0, budget: 22000 },
      { id: "top", label: "Top profile", gpa: 4.0, ielts: 8.5, budget: 12000 },
    ],
  },
} as const;

const MODULE_TRANSITION = { type: "spring", stiffness: 300, damping: 30 } as const;

function scholarshipIsUnlocked(
  scholarship: (typeof EDUCATION_CONFIG.scholarships)[number],
  gpa: number,
  ielts: number,
  budget: number,
) {
  return gpa >= scholarship.minimumGpa
    && ielts >= scholarship.minimumIelts
    && budget <= scholarship.maximumBudget;
}

function calculateEstimatedAid(gpa: number, ielts: number, budget: number) {
  // Sum awards for every unlocked demo scholarship, capped at 60% of annual tuition.
  const { annualTuition, maximumAidRate } = EDUCATION_CONFIG.calculator;
  const unlockedAwards = EDUCATION_CONFIG.scholarships
    .filter((scholarship) => scholarshipIsUnlocked(scholarship, gpa, ielts, budget))
    .reduce((total, scholarship) => total + scholarship.award, 0);
  return Math.min(
    unlockedAwards,
    Math.round(annualTuition * maximumAidRate),
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function CountUp({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  const [displayValue, setDisplayValue] = useState(0);
  const currentValue = useRef(0);

  useEffect(() => {
    if (reducedMotion) {
      currentValue.current = value;
      setDisplayValue(value);
      return undefined;
    }

    const controls = animate(currentValue.current, value, {
      duration: 0.32,
      ease: "easeOut",
      onUpdate: (nextValue) => {
        currentValue.current = nextValue;
        setDisplayValue(nextValue);
      },
    });
    return () => controls.stop();
  }, [reducedMotion, value]);

  return <>{formatCurrency(displayValue)}</>;
}

function MatchRing({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  return (
    <span className="relative grid h-9 w-9 shrink-0 place-items-center" aria-label={`${value}% profile fit`}>
      <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r="15" fill="none" stroke="var(--glass-border)" strokeWidth="3" />
        <motion.circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          stroke="var(--theme-primary)"
          strokeWidth="3"
          strokeLinecap="round"
          initial={reducedMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: value / 100 }}
          transition={reducedMotion ? { duration: 0 } : MODULE_TRANSITION}
        />
      </svg>
      <span className="font-mono text-[8px] font-semibold text-(--theme-primary-light)">{value}</span>
    </span>
  );
}

function FinderModule({ reducedMotion }: { reducedMotion: boolean }) {
  const [country, setCountry] = useState<string>("All");
  const [field, setField] = useState<string>("All fields");
  const [expandedUniversity, setExpandedUniversity] = useState<string | null>(null);
  const [savedUniversities, setSavedUniversities] = useState<string[]>(["northstar", "westbridge"]);
  const universities = EDUCATION_CONFIG.universities.filter((university) => {
    const matchesCountry = country === "All" || university.country === country;
    const matchesField = field === "All fields" || university.field === field;
    return matchesCountry && matchesField;
  });

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex min-w-0 flex-wrap gap-1" role="group" aria-label="Filter universities by country">
          {EDUCATION_CONFIG.countries.map((countryOption) => {
            const selected = country === countryOption;
            return (
              <button
                key={countryOption}
                type="button"
                aria-pressed={selected}
                onClick={() => setCountry(countryOption)}
                className="rounded-full border px-2 py-1 font-mono text-[8px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
                style={{
                  borderColor: selected ? "var(--theme-primary)" : "var(--glass-border)",
                  backgroundColor: selected
                    ? "color-mix(in srgb, var(--theme-primary) 16%, var(--theme-bg-darkest))"
                    : "var(--theme-bg-darker)",
                  color: selected ? "var(--theme-primary-light)" : "var(--text-muted)",
                }}
              >
                {countryOption}
              </button>
            );
          })}
        </div>
        <label className="relative ml-auto flex shrink-0 items-center gap-1 rounded-full border px-2 py-1" style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darker)" }}>
          <BookOpen size={10} className="text-(--theme-primary-light)" aria-hidden="true" />
          <span className="sr-only">Filter universities by field</span>
          <select
            value={field}
            onChange={(event) => setField(event.target.value)}
            className="max-w-28 appearance-none bg-transparent pr-3 font-mono text-[8px] text-(--text-secondary) outline-none focus-visible:ring-1 focus-visible:ring-(--theme-primary-light)"
          >
            {EDUCATION_CONFIG.universityFields.map((fieldOption) => (
              <option key={fieldOption} value={fieldOption} className="bg-(--theme-bg-darkest) text-(--text-primary)">
                {fieldOption}
              </option>
            ))}
          </select>
          <ChevronDown size={10} className="pointer-events-none absolute right-2 text-(--text-muted)" aria-hidden="true" />
        </label>
      </div>

      <div className="flex items-center justify-between gap-2 font-mono text-[9px]">
        <span className="text-(--text-secondary)">
          <strong className="text-(--theme-primary-light)">{universities.length}</strong> matches
          <span className="mx-1.5 text-(--text-muted)">·</span>
          <strong className="text-(--theme-primary-light)">{savedUniversities.length}</strong> saved
        </span>
        <span className="shrink-0 text-[8px] uppercase tracking-[0.12em] text-(--text-muted)">Illustrative results</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden" aria-label="University matches">
        <AnimatePresence initial={false} mode="popLayout">
          {universities.map((university) => {
            const expanded = expandedUniversity === university.id;
            const saved = savedUniversities.includes(university.id);
            return (
              <motion.div
                key={university.id}
                layout
                initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={reducedMotion ? { duration: 0 } : MODULE_TRANSITION}
                className="flex min-h-10 flex-1 flex-col overflow-hidden rounded-lg border"
                style={{
                  borderColor: expanded ? "color-mix(in srgb, var(--theme-primary) 34%, var(--glass-border))" : "var(--glass-border)",
                  backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 78%, transparent)",
                }}
              >
                <div className="flex min-h-10 items-center gap-2 px-2">
                  <span className="w-5 shrink-0 font-mono text-[9px] text-(--text-muted)">#{university.rank}</span>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedUniversity(expanded ? null : university.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left focus-visible:outline-2 focus-visible:outline-(--theme-primary-light)"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10px] font-semibold text-(--text-primary)">{university.name}</span>
                      <span className="mt-0.5 flex items-center gap-1 truncate font-mono text-[8px] text-(--text-muted)">
                        <MapPin size={8} aria-hidden="true" />
                        {university.city}, {university.country}
                      </span>
                    </span>
                    <MatchRing value={university.match} reducedMotion={reducedMotion} />
                  </button>
                  <button
                    type="button"
                    aria-label={`${saved ? "Remove" : "Save"} ${university.name}`}
                    aria-pressed={saved}
                    onClick={() =>
                      setSavedUniversities((current) =>
                        saved ? current.filter((id) => id !== university.id) : [...current, university.id],
                      )
                    }
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-(--theme-primary-light) transition-colors hover:bg-(--theme-primary)/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--theme-primary-light)"
                  >
                    <Star size={13} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-2 py-1.5 font-mono text-[8px]" style={{ borderColor: "var(--glass-border)" }}>
                        <span className="text-(--text-muted)">Tuition <b className="font-medium text-(--text-secondary)">{university.tuition}</b></span>
                        <span className="text-(--text-muted)">Intakes <b className="font-medium text-(--text-secondary)">{university.intakes}</b></span>
                        <div className="flex min-w-0 flex-wrap gap-1">
                          {university.programs.map((program) => (
                            <span key={program} className="rounded-full px-1.5 py-0.5 text-(--theme-primary-light)" style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 12%, transparent)" }}>
                              {program}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {universities.length === 0 && (
          <div className="grid min-h-24 flex-1 place-items-center rounded-lg border border-dashed px-3 text-center font-mono text-[10px] text-(--text-muted)" style={{ borderColor: "var(--glass-border)" }}>
            No matches for these filters.
          </div>
        )}
      </div>
    </div>
  );
}

function CoursesModule({ reducedMotion }: { reducedMotion: boolean }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string | null>(null);
  const [field, setField] = useState<string | null>(null);
  const courses = EDUCATION_CONFIG.courses.filter((course) => {
    const matchesLevel = level === null || course.level === level;
    const matchesField = field === null || course.field === field;
    const searchText = `${course.name} ${course.university} ${course.field}`.toLowerCase();
    return matchesLevel && matchesField && searchText.includes(query.trim().toLowerCase());
  });

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <label className="flex h-9 shrink-0 items-center gap-2 rounded-lg border px-2.5" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 30%, var(--glass-border))", backgroundColor: "var(--theme-bg-darkest)" }}>
        <Search size={13} className="shrink-0 text-(--theme-primary-light)" aria-hidden="true" />
        <span className="sr-only">Search demo courses</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search courses or universities..."
          className="min-w-0 flex-1 bg-transparent font-mono text-[9px] text-(--text-primary) outline-none placeholder:text-(--text-muted) focus-visible:ring-0"
        />
        <span className="shrink-0 rounded px-1.5 py-1 font-mono text-[8px] text-(--theme-primary-light)" style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 12%, transparent)" }}>
          {courses.length} found
        </span>
      </label>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Course level">
          <span className="mr-1 font-mono text-[8px] text-(--text-muted)">{level ?? "All levels"}</span>
          {EDUCATION_CONFIG.courseLevels.map((courseLevel) => {
            const selected = level === courseLevel;
            return (
              <button
                key={courseLevel}
                type="button"
                aria-pressed={selected}
                onClick={() => setLevel(selected ? null : courseLevel)}
                className="rounded-md border px-2 py-1 font-mono text-[8px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--theme-primary-light)"
                style={{
                  borderColor: selected ? "var(--theme-primary)" : "var(--glass-border)",
                  color: selected ? "var(--theme-primary-light)" : "var(--text-muted)",
                  backgroundColor: selected ? "color-mix(in srgb, var(--theme-primary) 13%, transparent)" : "transparent",
                }}
              >
                {courseLevel}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-(--text-muted)">Select a field</span>
      </div>

      <div className="flex shrink-0 flex-wrap gap-1" role="group" aria-label="Filter courses by field">
        {EDUCATION_CONFIG.courseFields.map((courseField) => {
          const selected = field === courseField;
          return (
            <button
              key={courseField}
              type="button"
              aria-pressed={selected}
              onClick={() => setField(selected ? null : courseField)}
              className="rounded-full border px-2 py-1 font-mono text-[8px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--theme-primary-light)"
              style={{
                borderColor: selected ? "var(--theme-primary)" : "var(--glass-border)",
                color: selected ? "var(--theme-primary-light)" : "var(--text-muted)",
                backgroundColor: selected ? "color-mix(in srgb, var(--theme-primary) 13%, transparent)" : "var(--theme-bg-darker)",
              }}
            >
              {courseField}
            </button>
          );
        })}
      </div>

      {courses.length > 0 ? (
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-1.5 overflow-hidden" aria-label="Matching demo courses">
          <AnimatePresence initial={false} mode="popLayout">
            {courses.map((course) => (
              <motion.article
                key={course.id}
                layout
                initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={reducedMotion ? { duration: 0 } : MODULE_TRANSITION}
                className="flex min-w-0 flex-col justify-between rounded-lg border px-2 py-2"
                style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 75%, transparent)" }}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <GraduationCap size={12} className="shrink-0 text-(--theme-primary-light)" aria-hidden="true" />
                  <h3 className="truncate text-[9px] font-semibold text-(--text-primary)">{course.name}</h3>
                </div>
                <p className="mt-0.5 truncate pl-[18px] text-[8px] text-(--text-muted)">{course.university}</p>
                <div className="mt-1 flex items-center justify-between gap-1 font-mono text-[7px] text-(--text-secondary)">
                  <span>{course.duration} · {course.language}</span>
                  <span className="shrink-0 text-(--theme-primary-light)">{course.fit}% fit</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--glass-border)" }}>
                  <motion.div
                    className="h-full rounded-full bg-(--theme-primary)"
                    initial={reducedMotion ? false : { width: 0 }}
                    animate={{ width: `${course.fit}%` }}
                    transition={reducedMotion ? { duration: 0 } : { duration: 0.28, ease: "easeOut" }}
                  />
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="grid min-h-24 flex-1 place-items-center rounded-lg border border-dashed px-3 text-center font-mono text-[10px] text-(--text-muted)" style={{ borderColor: "var(--glass-border)" }}>
          No courses found. Try another field.
        </div>
      )}
    </div>
  );
}

function ScholarshipModule({ reducedMotion }: { reducedMotion: boolean }) {
  const { calculator, scholarships } = EDUCATION_CONFIG;
  const [gpa, setGpa] = useState<number>(calculator.gpa.initial);
  const [ielts, setIelts] = useState<number>(calculator.ielts.initial);
  const [budget, setBudget] = useState<number>(calculator.budget.initial);
  const presetAnimations = useRef<AnimationPlaybackControls[]>([]);
  const stopPresetAnimations = () => {
    presetAnimations.current.forEach((animation) => animation.stop());
    presetAnimations.current = [];
  };
  useEffect(() => () => stopPresetAnimations(), []);

  const estimatedAid = calculateEstimatedAid(gpa, ielts, budget);
  const aidPercent = Math.round((estimatedAid / calculator.annualTuition) * 100);
  const tuitionAfterAid = calculator.annualTuition - estimatedAid;
  const budgetDifference = tuitionAfterAid - budget;
  const matchingScholarships = scholarships
    .map((scholarship) => ({
      ...scholarship,
      unlocked: scholarshipIsUnlocked(scholarship, gpa, ielts, budget),
    }))
    .sort((first, second) => Number(second.unlocked) - Number(first.unlocked) || second.award - first.award);
  const unlockedCount = matchingScholarships.filter((scholarship) => scholarship.unlocked).length;
  const profileScore = Math.max(1, Math.min(10, Math.round((
    ((gpa - calculator.gpa.min) / (calculator.gpa.max - calculator.gpa.min)) * 0.5
    + ((ielts - calculator.ielts.min) / (calculator.ielts.max - calculator.ielts.min)) * 0.3
    + ((calculator.budget.max - budget) / (calculator.budget.max - calculator.budget.min)) * 0.2
  ) * 10)));
  const profileStrength = profileScore >= 8 ? "Excellent" : profileScore >= 5 ? "Competitive" : "Developing";
  const sliders = [
    {
      label: "GPA",
      value: gpa,
      min: calculator.gpa.min,
      max: calculator.gpa.max,
      step: calculator.gpa.step,
      display: gpa.toFixed(1),
      setValue: setGpa,
    },
    {
      label: "IELTS",
      value: ielts,
      min: calculator.ielts.min,
      max: calculator.ielts.max,
      step: calculator.ielts.step,
      display: ielts.toFixed(1),
      setValue: setIelts,
    },
    {
      label: "Budget / year",
      value: budget,
      min: calculator.budget.min,
      max: calculator.budget.max,
      step: calculator.budget.step,
      display: formatCurrency(budget),
      setValue: setBudget,
    },
  ];
  const setPreset = (preset: { gpa: number; ielts: number; budget: number }) => {
    stopPresetAnimations();
    if (reducedMotion) {
      setGpa(preset.gpa);
      setIelts(preset.ielts);
      setBudget(preset.budget);
      return;
    }
    presetAnimations.current = [
      animate(gpa, preset.gpa, { duration: 0.28, onUpdate: setGpa }),
      animate(ielts, preset.ielts, { duration: 0.28, onUpdate: setIelts }),
      animate(budget, preset.budget, { duration: 0.28, onUpdate: setBudget }),
    ];
  };
  const getScholarshipHint = (scholarship: (typeof scholarships)[number]) => {
    const needs: string[] = [];
    if (gpa < scholarship.minimumGpa) needs.push(`GPA +${(scholarship.minimumGpa - gpa).toFixed(1)}`);
    if (ielts < scholarship.minimumIelts) needs.push(`IELTS +${(scholarship.minimumIelts - ielts).toFixed(1)}`);
    if (budget > scholarship.maximumBudget) needs.push(`budget ≤${formatCurrency(scholarship.maximumBudget)}`);
    return `Needs ${needs.join(" · ")}`;
  };
  const gaugeCircumference = 2 * Math.PI * 30;

  return (
    <>
      <style>{`
        .edu-scholarship-range {
          appearance: none;
          display: block;
          width: 100%;
          height: 14px;
          margin: 0;
          background: transparent;
          cursor: pointer;
          touch-action: pan-y;
        }
        .edu-scholarship-range::-webkit-slider-runnable-track {
          height: 8px;
          border-radius: 9999px;
          background: linear-gradient(90deg, var(--theme-primary) 0%, var(--theme-primary) var(--range-progress), color-mix(in srgb, var(--glass-border) 72%, var(--text-muted)) var(--range-progress), color-mix(in srgb, var(--glass-border) 72%, var(--text-muted)) 100%);
        }
        .edu-scholarship-range::-moz-range-track {
          height: 8px;
          border-radius: 9999px;
          background: color-mix(in srgb, var(--glass-border) 72%, var(--text-muted));
        }
        .edu-scholarship-range::-moz-range-progress {
          height: 8px;
          border-radius: 9999px;
          background: var(--theme-primary);
        }
        .edu-scholarship-range::-webkit-slider-thumb {
          appearance: none;
          width: 18px;
          height: 18px;
          margin-top: -5px;
          border: 2px solid var(--theme-bg-darkest);
          border-radius: 50%;
          background: var(--theme-primary-light);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--theme-primary) 22%, transparent), 0 0 12px color-mix(in srgb, var(--theme-primary) 62%, transparent);
          transition: box-shadow 140ms ease;
        }
        .edu-scholarship-range::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border: 2px solid var(--theme-bg-darkest);
          border-radius: 50%;
          background: var(--theme-primary-light);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--theme-primary) 22%, transparent), 0 0 12px color-mix(in srgb, var(--theme-primary) 62%, transparent);
          transition: box-shadow 140ms ease;
        }
        .edu-scholarship-range:focus-visible {
          outline: 2px solid var(--theme-primary-light);
          outline-offset: 5px;
          border-radius: 9999px;
        }
        @media (prefers-reduced-motion: reduce) {
          .edu-scholarship-range::-webkit-slider-thumb,
          .edu-scholarship-range::-moz-range-thumb {
            transition: none;
          }
        }
      `}</style>
      <div className="grid h-full min-h-0 grid-cols-1 grid-rows-[minmax(0,0.93fr)_minmax(0,1.07fr)] gap-2 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:grid-rows-1 md:gap-3">
        <section
          aria-label="Your scholarship profile"
          className="flex min-h-0 min-w-0 flex-col gap-1 overflow-hidden rounded-xl border p-1.5 sm:gap-2 sm:p-4"
          style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 32%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 82%, transparent)", boxShadow: "inset 0 0 22px color-mix(in srgb, var(--theme-primary) 5%, transparent)" }}
        >
          <div className="flex min-w-0 shrink-0 items-center justify-between gap-2">
            <h4 className="min-w-0 truncate font-mono text-[9px] font-semibold uppercase tracking-[0.15em] text-(--theme-primary-light)">
              Your profile
            </h4>
            <button
              type="button"
              onClick={() => setPreset({ gpa: calculator.gpa.initial, ielts: calculator.ielts.initial, budget: calculator.budget.initial })}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[8px] text-(--text-secondary) transition-colors hover:text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light) sm:py-1"
              style={{ borderColor: "var(--glass-border)" }}
            >
              <RotateCcw size={10} aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col justify-evenly">
            {sliders.map((slider) => {
              const rangeProgress = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
              return (
                <label key={slider.label} className="block min-w-0">
                  <span className="flex min-w-0 items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-(--text-secondary)">{slider.label}</span>
                    <output className="shrink-0 rounded-md border px-1 py-0 font-mono text-[9px] font-bold text-(--theme-primary-light) sm:px-2 sm:py-1 sm:text-[11px]" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-primary) 9%, transparent)" }} aria-live="polite">
                      {slider.display}
                    </output>
                  </span>
                  <input
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={slider.value}
                    aria-label={`${slider.label}, ${slider.display}`}
                    aria-valuetext={slider.display}
                    onChange={(event) => {
                      stopPresetAnimations();
                      slider.setValue(Number(event.target.value));
                    }}
                    className="edu-scholarship-range"
                    style={{ "--range-progress": `${rangeProgress}%` } as CSSProperties}
                  />
                  <span className="flex justify-between font-mono text-[6px] leading-none text-(--text-muted) sm:text-[8px] sm:leading-normal">
                    <span>{slider.label === "Budget / year" ? formatCurrency(slider.min) : slider.min.toFixed(1)}</span>
                    <span>{slider.label === "Budget / year" ? formatCurrency(slider.max) : slider.max.toFixed(1)}</span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="shrink-0">
            <p className="mb-0.5 font-mono text-[7px] uppercase tracking-[0.12em] text-(--text-muted) sm:mb-1.5 sm:text-[8px]">Quick presets</p>
            <div className="grid grid-cols-3 gap-1">
              {calculator.presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPreset(preset)}
                  className="min-w-0 truncate rounded-md border px-1 py-0.5 font-mono text-[7px] text-(--text-secondary) transition-colors hover:border-(--theme-primary) hover:text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--theme-primary-light) sm:px-1.5 sm:py-1.5 sm:text-[8px]"
                  style={{ borderColor: "var(--glass-border)" }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="shrink-0">
            <div className="mb-1 flex items-center justify-between gap-2 sm:mb-1.5">
              <span className="font-mono text-[7px] uppercase tracking-[0.1em] text-(--text-muted) sm:text-[8px]">Profile strength</span>
              <span className="font-mono text-[8px] font-semibold text-(--theme-primary-light) sm:text-[9px]" aria-live="polite">{profileStrength}</span>
            </div>
            <div className="flex gap-1" role="meter" aria-label="Profile strength" aria-valuemin={1} aria-valuemax={10} aria-valuenow={profileScore} aria-valuetext={`${profileStrength}, ${profileScore} of 10`}>
              {Array.from({ length: 10 }, (_, index) => (
                <span
                  key={index}
                  className="h-1.5 flex-1 rounded-full"
                  style={{
                    backgroundColor: index < profileScore ? "var(--theme-primary)" : "var(--glass-border)",
                    boxShadow: index < profileScore ? "0 0 7px color-mix(in srgb, var(--theme-primary) 45%, transparent)" : undefined,
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        <div className="flex min-h-0 min-w-0 flex-col gap-1 sm:gap-2">
          <section
            aria-label="Estimated scholarship aid"
            className="flex shrink-0 items-center gap-2 rounded-xl border px-2 py-1 sm:gap-3 sm:px-4 sm:py-2.5"
            style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 32%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 82%, transparent)", boxShadow: "inset 0 0 22px color-mix(in srgb, var(--theme-primary) 5%, transparent)" }}
          >
            <svg viewBox="0 0 72 72" className="h-10 w-10 shrink-0 sm:h-16 sm:w-16" role="img" aria-label={`${aidPercent}% of annual tuition estimated as aid`}>
              <circle cx="36" cy="36" r="30" fill="none" stroke="var(--glass-border)" strokeWidth="6" />
              <motion.circle
                cx="36"
                cy="36"
                r="30"
                fill="none"
                stroke="var(--theme-primary-light)"
                strokeWidth="6"
                strokeLinecap="round"
                transform="rotate(-90 36 36)"
                strokeDasharray={gaugeCircumference}
                initial={reducedMotion ? false : { strokeDashoffset: gaugeCircumference }}
                animate={{ strokeDashoffset: gaugeCircumference * (1 - aidPercent / 100) }}
                transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }}
              />
              <text x="36" y="39" textAnchor="middle" fill="var(--text-primary)" className="font-mono" fontSize="12" fontWeight="700">{aidPercent}%</text>
            </svg>
            <div className="min-w-0">
              <p className="truncate font-mono text-[7px] uppercase tracking-[0.12em] text-(--text-muted) sm:text-[8px]">Estimated aid</p>
              <p className="mt-0.5 truncate font-display text-xl font-bold leading-none text-(--theme-primary-light) sm:mt-1 sm:text-2xl" aria-live="polite">
                <CountUp value={estimatedAid} reducedMotion={reducedMotion} />
              </p>
              <p className="mt-0.5 font-mono text-[8px] text-(--text-secondary) sm:mt-1 sm:text-[9px]">{aidPercent}% of tuition</p>
              <p className="font-mono text-[7px] text-(--text-muted) sm:mt-0.5 sm:text-[8px]">Illustrative estimate</p>
            </div>
          </section>

          <section
            aria-label="Yearly tuition breakdown"
            className="shrink-0 rounded-xl border px-2 py-1 sm:px-4 sm:py-2.5"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 72%, transparent)" }}
          >
            <div className="mb-1 flex min-w-0 items-center justify-between gap-2 sm:mb-2">
              <h4 className="truncate font-mono text-[8px] uppercase tracking-[0.12em] text-(--text-muted)">Yearly tuition</h4>
              <span className="shrink-0 font-mono text-[10px] font-semibold text-(--text-primary)">{formatCurrency(calculator.annualTuition)}</span>
            </div>
            <div className="flex h-2.5 overflow-hidden rounded-full" role="img" aria-label={`${formatCurrency(estimatedAid)} aid and ${formatCurrency(tuitionAfterAid)} paid by student`}>
              <motion.div
                className="h-full bg-(--theme-primary)"
                initial={reducedMotion ? false : { width: 0 }}
                animate={{ width: `${aidPercent}%` }}
                transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }}
              />
              <motion.div
                className="h-full bg-(--glass-border)"
                initial={reducedMotion ? false : { width: 0 }}
                animate={{ width: `${100 - aidPercent}%` }}
                transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }}
              />
            </div>
            <div className="mt-1 grid grid-cols-2 gap-2 font-mono text-[7px] sm:mt-1.5 sm:text-[8px]">
              <span className="min-w-0 truncate text-(--theme-primary-light)">Aid {formatCurrency(estimatedAid)}</span>
              <span className="min-w-0 truncate text-right text-(--text-secondary)">You pay {formatCurrency(tuitionAfterAid)}</span>
            </div>
            <p className={`mt-1 flex items-center gap-1 font-mono text-[7px] sm:mt-1.5 sm:text-[8px] ${budgetDifference <= 0 ? "text-(--theme-primary-light)" : "text-(--text-secondary)"}`}>
              {budgetDifference <= 0 ? <Check size={10} aria-hidden="true" /> : <TriangleAlert size={10} aria-hidden="true" />}
              <span className="truncate">{budgetDifference <= 0 ? "Within your budget" : `${formatCurrency(budgetDifference)} over budget`}</span>
            </p>
          </section>

          <section
            aria-label="Scholarship matches"
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border px-2 py-1 sm:px-4 sm:py-2.5"
            style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 72%, transparent)" }}
          >
            <h4 className="mb-0 shrink-0 truncate font-mono text-[7px] font-semibold uppercase tracking-[0.1em] text-(--text-secondary) sm:mb-1.5 sm:text-[8px]">
              Scholarship matches: {unlockedCount} of {scholarships.length} unlocked
            </h4>
            <div className="grid min-h-0 flex-1 grid-rows-4">
              {matchingScholarships.map((scholarship) => (
                <motion.div
                  key={scholarship.id}
                  layout
                  initial={reducedMotion ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: scholarship.unlocked ? 1 : 0.68, y: 0 }}
                  transition={reducedMotion ? { duration: 0 } : MODULE_TRANSITION}
                  className="grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-1 border-t py-0 sm:gap-2 sm:py-1"
                  style={{ borderColor: "var(--glass-border)" }}
                >
                  <div className="min-w-0">
                    <p className={`truncate font-mono text-[7px] font-semibold leading-[1.1] sm:text-[8px] ${scholarship.unlocked ? "text-(--text-primary)" : "text-(--text-secondary)"}`}>
                      {scholarship.name}
                    </p>
                    <p className="truncate font-mono text-[6px] leading-[1.1] text-(--text-muted) sm:text-[7px]">
                      GPA {scholarship.minimumGpa.toFixed(1)}+ · IELTS {scholarship.minimumIelts.toFixed(1)}+ · budget ≤{formatCurrency(scholarship.maximumBudget)}
                    </p>
                    <p className={`truncate font-mono text-[6px] leading-[1.1] sm:text-[7px] ${scholarship.unlocked ? "text-(--theme-primary-light)" : "text-(--text-muted)"}`}>
                      {scholarship.unlocked ? "Requirements met" : getScholarshipHint(scholarship)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className={`font-mono text-[7px] font-semibold sm:text-[8px] ${scholarship.unlocked ? "text-(--theme-primary-light)" : "text-(--text-secondary)"}`}>
                      {formatCurrency(scholarship.award)}
                    </span>
                    {scholarship.unlocked
                      ? <Check size={11} className="text-(--theme-primary-light)" aria-label="Unlocked" />
                      : <LockKeyhole size={10} className="text-(--text-muted)" aria-label="Locked" />}
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
          <p className="shrink-0 truncate px-0.5 font-mono text-[7px] text-(--text-muted) sm:text-[8px]">
            Illustrative estimate only. Not financial advice.
          </p>
        </div>
      </div>
    </>
  );
}

export default function EducationProject() {
  const [activeModule, setActiveModule] = useState(0);
  const reducedMotion = useReducedMotion() ?? false;
  const interacted = useRef(false);
  const autoDemoTimer = useRef<number | null>(null);
  const active = EDUCATION_CONFIG.modules[activeModule];

  const stopAutoDemo = () => {
    if (interacted.current) return;
    interacted.current = true;
    if (autoDemoTimer.current !== null) {
      window.clearInterval(autoDemoTimer.current);
      autoDemoTimer.current = null;
    }
  };

  const selectModule = (index: number) => {
    stopAutoDemo();
    setActiveModule(index);
  };

  const handleModuleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex = (index + 1) % EDUCATION_CONFIG.modules.length;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      nextIndex = (index - 1 + EDUCATION_CONFIG.modules.length) % EDUCATION_CONFIG.modules.length;
    }
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = EDUCATION_CONFIG.modules.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      selectModule(nextIndex);
      document.getElementById(`education-module-${nextIndex}`)?.focus();
    }
  };

  useEffect(() => {
    autoDemoTimer.current = window.setInterval(() => {
      if (interacted.current) {
        if (autoDemoTimer.current !== null) window.clearInterval(autoDemoTimer.current);
        autoDemoTimer.current = null;
        return;
      }
      setActiveModule((current) => (current + 1) % EDUCATION_CONFIG.modules.length);
    }, 6000);
    return () => {
      if (autoDemoTimer.current !== null) window.clearInterval(autoDemoTimer.current);
    };
  }, []);

  return (
    <div
      className="relative grid min-w-0 gap-4 xl:h-full xl:min-h-0 xl:grid-cols-[minmax(0,0.4fr)_minmax(0,0.6fr)] xl:gap-5"
      onPointerDownCapture={stopAutoDemo}
      onKeyDownCapture={stopAutoDemo}
      style={{ color: "var(--text-primary)" }}
    >
      <section className="relative z-10 flex min-w-0 flex-col justify-between gap-4 xl:h-full xl:min-h-0 xl:gap-3">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-(--theme-primary-light) sm:text-[10px]">
            {EDUCATION_CONFIG.tag}
          </p>
          <h3 className="font-display mt-2 text-3xl font-bold leading-tight tracking-tight text-(--text-white) sm:text-4xl">
            {EDUCATION_CONFIG.title}
          </h3>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-(--text-secondary) sm:text-[13px]">
            {EDUCATION_CONFIG.description}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Education platform modules"
          className="flex min-w-0 snap-x gap-2 overflow-x-auto pb-1 xl:flex-1 xl:flex-col xl:justify-center xl:overflow-visible xl:pb-0"
        >
          {EDUCATION_CONFIG.modules.map((module, index) => {
            const selected = activeModule === index;
            const Icon = module.Icon;
            return (
              <button
                key={module.id}
                id={`education-module-${index}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="education-module-preview"
                tabIndex={selected ? 0 : -1}
                onClick={() => selectModule(index)}
                onKeyDown={(event) => handleModuleKeyDown(event, index)}
                className="group relative flex h-[82px] w-[290px] shrink-0 snap-start items-center gap-2.5 overflow-hidden rounded-xl border px-3 text-left outline-none transition-colors xl:h-auto xl:min-h-0 xl:w-full xl:flex-1 xl:px-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
                style={{
                  borderColor: selected ? "color-mix(in srgb, var(--theme-primary) 48%, var(--glass-border))" : "var(--glass-border)",
                  backgroundColor: selected ? "color-mix(in srgb, var(--theme-primary) 7%, var(--theme-bg-darkest))" : "color-mix(in srgb, var(--theme-bg-darker) 58%, transparent)",
                  boxShadow: selected ? "inset 0 0 24px color-mix(in srgb, var(--theme-primary) 7%, transparent)" : undefined,
                }}
              >
                {selected && (
                  <motion.span
                    layoutId="education-module-active"
                    className="absolute inset-0 rounded-xl"
                    style={{ backgroundColor: "color-mix(in srgb, var(--theme-primary) 5%, transparent)" }}
                    transition={reducedMotion ? { duration: 0 } : MODULE_TRANSITION}
                    aria-hidden="true"
                  />
                )}
                <span
                  className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                  style={{
                    color: selected ? "var(--theme-bg-darkest)" : "var(--theme-primary-light)",
                    backgroundColor: selected ? "var(--theme-primary)" : "color-mix(in srgb, var(--theme-primary) 11%, transparent)",
                  }}
                >
                  <Icon size={15} aria-hidden="true" />
                </span>
                <span className="relative z-10 min-w-0 flex-1">
                  <span className="block whitespace-nowrap text-[11px] font-semibold leading-tight text-(--text-primary)">
                    {module.title}
                  </span>
                  <span className="mt-1 block whitespace-nowrap text-[9px] leading-tight text-(--text-muted)">
                    {module.description}
                  </span>
                </span>
                {selected && (
                  <motion.span
                    layoutId="education-module-accent"
                    className="absolute bottom-2 left-0 top-2 w-0.5 rounded-r-full bg-(--theme-primary)"
                    transition={reducedMotion ? { duration: 0 } : MODULE_TRANSITION}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div>
          <div className="flex flex-wrap gap-1.5" aria-label="Technology stack">
            {EDUCATION_CONFIG.technologies.map((technology) => (
              <span
                key={technology}
                className="rounded-full border px-2 py-1 font-mono text-[8px] leading-none text-(--text-secondary)"
                style={{
                  borderColor: "color-mix(in srgb, var(--glass-border) 75%, var(--theme-primary) 25%)",
                  backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 80%, var(--theme-primary) 5%)",
                }}
              >
                {technology}
              </span>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1.5 font-mono text-[8px] text-(--text-muted)">
            <ShieldCheck size={11} className="shrink-0 text-(--theme-primary-light)" aria-hidden="true" />
            Demo data for showcase only.
          </p>
        </div>
      </section>

      <section
        id="education-module-preview"
        role="tabpanel"
        aria-label={`${active.title} preview`}
        className={`relative z-10 flex min-w-0 flex-col overflow-hidden rounded-xl border md:min-h-[570px] xl:h-full xl:min-h-0 ${
          activeModule === 2 ? "min-h-[700px]" : "min-h-[570px]"
        }`}
        style={{
          borderColor: "color-mix(in srgb, var(--theme-primary) 28%, var(--glass-border))",
          backgroundColor: "var(--theme-bg-darkest)",
          boxShadow: "inset 0 0 32px color-mix(in srgb, var(--theme-primary) 5%, transparent)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage: "radial-gradient(color-mix(in srgb, var(--theme-primary) 20%, transparent) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 flex h-10 shrink-0 items-center gap-1.5 border-b px-3" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 88%, transparent)" }}>
          <span className="h-2 w-2 rounded-full bg-(--theme-secondary)" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-(--theme-primary)" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-(--theme-primary-light)" aria-hidden="true" />
          <span className="ml-1.5 min-w-0 flex-1 truncate rounded-md border px-2 py-1 font-mono text-[8px] text-(--text-muted) sm:ml-2 sm:text-[9px]" style={{ borderColor: "var(--glass-border)", backgroundColor: "var(--theme-bg-darkest)" }}>
            {active.path}
          </span>
          <span className="ml-auto flex min-w-0 max-w-[42%] shrink-0 items-center gap-1 rounded-full border px-2 py-1 font-mono text-[7px] uppercase tracking-[0.1em] text-(--theme-primary-light) sm:text-[8px]" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 30%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 9%, transparent)" }}>
            <Globe2 size={9} aria-hidden="true" />
            <span className="truncate">Global Scope</span>
          </span>
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 flex-col p-2.5 sm:p-3">
          <div className="mb-2 flex min-w-0 shrink-0 items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-[8px] uppercase tracking-[0.15em] text-(--theme-primary-light)">
                STUDENT PORTAL / {active.title}
              </p>
            </div>
            <span className="min-w-0 max-w-[40%] shrink truncate text-right font-mono text-[7px] text-(--text-muted)">DEMO ENVIRONMENT</span>
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden" aria-live="polite">
            {EDUCATION_CONFIG.modules.map((module, index) => {
              const isActive = activeModule === index;
              return (
                <motion.div
                  key={module.id}
                  initial={false}
                  animate={isActive ? { opacity: 1, x: 0 } : { opacity: 0, x: reducedMotion ? 0 : -8 }}
                  transition={reducedMotion ? { duration: 0 } : { ...MODULE_TRANSITION, duration: 0.26 }}
                  aria-hidden={!isActive}
                  inert={!isActive}
                  className="absolute inset-0 min-h-0"
                  style={{ pointerEvents: isActive ? "auto" : "none" }}
                >
                  {index === 0 && <FinderModule reducedMotion={reducedMotion} />}
                  {index === 1 && <CoursesModule reducedMotion={reducedMotion} />}
                  {index === 2 && <ScholarshipModule reducedMotion={reducedMotion} />}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
