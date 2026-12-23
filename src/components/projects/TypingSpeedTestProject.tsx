import { useCallback, useEffect, useRef, useState, type ChangeEvent, type CompositionEvent, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { cn } from "../../utils/cn";

const TYPING_CONFIG = {
  defaultDuration: 20,
  defaultTextMode: "sentences",
  durations: [10, 20, 30],
  textModes: [
    { id: "words", label: "Words" },
    { id: "sentences", label: "Sentences" },
    { id: "quotes", label: "Quotes" },
  ],
  texts: {
    words: [
      "focus rhythm practice progress patience clarity momentum steady careful useful reliable precise improve design system browser server database response measure signal access update keyboard layout mobile desktop viewport component function readable feedback accurate smooth stable efficient simple clear resilient thoughtful consistent curious confident adaptive responsive trusted secure checked balanced deliberate fluent explore organize test revise listen observe compare support maintain refine confirm guide discover protect recover decide create plan trace learn ship share help solve deliver inspect connect prepare respond repeat expand sharpen persist connect focus build measure adjust understand explain reduce repair verify continue simplify gather compare refine record restore balance choose translate test describe arrange support practice improve sequence prototype baseline branch commit review release metric benchmark compare observe question hypothesis effort quality outcome direction context domain action owner timeline estimate architecture behavior constraint scenario edge case tradeoff platform framework dependency integration contract selector property mutation render gesture lifecycle persistence migration recovery privacy permission identity query result failure exception fallback guard sample transform aggregate event queue callback promise closure token policy validation formatting documentation tutorial experiment feedback insight collaboration iteration refinement handoff checklist rollout version compatibility runtime device performance reliability accessibility focus target contrast typography spacing animation transition loading notification error boundary artifact workflow deployment telemetry audit retention restore backup snapshot consistency transaction durability timeout retry threshold acceptance support dashboard report semantic maintainable composable predictable graceful informative adaptable inclusive sustainable",
      "engine model route query cache request packet record object type schema document index session token proof margin surface texture contrast pattern alignment range duration sample score average variance accuracy speed interval thread frame target import export package module runtime client service action trigger state update event origin result detail format reserve flow handle compose affordability verify polish inspect debug track focus reflect measure compare retest adapt read write listen design rethink improve share mentor return prepare review access control safety clarity latency response queue stream memory storage network browser server keyboard pointer touch feedback progress consistency input output context sequence exercise challenge precision confidence curiosity patience resilience workflow iteration milestone commit release deploy monitor restore transform validate explain organize calculate estimate predict prevent recover useful reliable calm direct visible accessible responsive purposeful deliberate gradual stable meaningful sustainable syntax compile profile feature license boundary constraint option preference requirement artifact archive telemetry latency throughput uptime ownership coordination precision stewardship maintenance interoperability observability accessibility inclusivity performance benchmark regression scenario variant selector hook component prop state reducer effect dependency validation fallback retry deadline signal discovery reasoning evidence assumption test report dashboard documentation onboarding reliability thoughtful",
    ],
    sentences: [
      "Build a steady rhythm, focus on each key, and let small improvements compound over time. Clear signals help a reliable system respond quickly and make complex work feel simple. A useful workflow leaves room to pause, review the result, and correct the next small mistake. Good tools reduce friction, but careful attention still turns a routine action into dependable progress. When an interface stays calm, people can notice patterns, choose the next step, and keep moving without guessing. Measure the outcome, learn from the details, and make one thoughtful adjustment before the next attempt. Consistent practice joins these choices together, helping a strong result feel repeatable instead of accidental. Every clear message, clean boundary, and patient revision gives the work a little more room to grow. Start with what you can verify, keep useful information visible, and make the next decision with care. A steady pace creates time to think while momentum carries each completed task forward. The goal is not speed alone; it is useful progress that remains accurate, clear, and ready for the person who needs it. Leave a short note that explains what changed, and give someone else enough context to continue. Test one assumption at a time, compare the result with a useful baseline, and keep the evidence close to the decision. When a tool fails, offer a recovery path that preserves the work and makes the next action clear. Small, reliable choices add up to a system that feels calm even when the task is demanding.",
      "A dependable product begins with a simple question: what does the person need to do next? Put that answer where it can be seen, then make every control behave in a way that feels familiar. Small details matter when they help someone recover from a mistake, understand a result, or finish a task without searching for help. Keep important information close, use clear language, and let feedback arrive at the moment it is useful. When a change is difficult to explain, take another look at the design before adding more instructions. Test the common path, explore the unusual case, and listen closely when someone gets stuck. A thoughtful improvement can remove several confusing steps at once. Keep the system responsive, respect the user's attention, and make the next action easy to recognize. Good work grows through patient questions, careful experiments, and steady follow through. Each finished detail becomes a stronger foundation for the next useful idea. A clear boundary makes a component easier to test and safer to change. Reuse an idea when it fits, but keep the interface focused on the task instead of the implementation. Notice which actions repeat, measure where time is lost, and improve the smallest thing that makes the largest difference. Then share the result, ask what remains confusing, and refine the experience with evidence rather than guesswork.",
    ],
    quotes: [
      "Take the next step with patience; a careful beginning can make a difficult task easier to understand. Keep your attention on the work in front of you, and let each small success build confidence for the next. If a plan changes, pause long enough to see what is true, then choose a useful direction and continue. Progress can be quiet: a clearer note, a kinder reply, a simpler tool, or a finished detail that saves someone time. Stay curious about what can improve, generous with what you learn, and steady when results take longer than expected. Strong habits are built from ordinary choices repeated with care. Make room for questions, test the answer, and share the result so others can build on it. A thoughtful pace leaves space for accuracy and still carries an idea toward completion. Keep going; the next useful step is closer than it appears. Choose progress that you can explain and repeat. Give a new idea room to grow, while keeping the next step small enough to begin today. When the path feels uncertain, ask a better question, listen to the answer, and move forward with care. What you practice quietly can become the confidence someone else needs tomorrow. Let kindness guide the pace, and let clear action guide the work.",
      "Make the system easy to understand before making it clever. Let every control explain what it changes, every message say what happened, and every recovery path offer a clear next step. Reliable work comes from small checks that catch a problem while it is still easy to fix. When information is organized, people spend less time searching and more time solving the real task. Protect the quiet details: readable labels, sensible defaults, helpful feedback, and room for mistakes. Good engineering makes careful decisions feel natural. It turns a complex process into a sequence that people can trust, repeat, and improve together. Stay open to evidence, keep the design humane, and favor clarity over unnecessary surprise. The best result is not merely finished; it is understandable, maintainable, and useful the next time it matters. Let the smallest reliable step set the direction for a larger improvement. Share what you learn, welcome a careful review, and make it easy to understand why a decision was made. When the design serves real needs, simplicity becomes a form of respect. Keep testing the details, keep the purpose visible, and leave the work in a shape that another person can confidently continue.",
    ],
  },
  chips: ["Next.js"],
  storageKey: "portfolio-typing-speed-bests",
} as const;

const PREVIEW_WPM_SAMPLES = [24, 31, 28, 38, 35, 46, 52] as const;

type TextMode = keyof typeof TYPING_CONFIG.texts;
type AttemptMetrics = { correct: number; wrong: number };
type PersonalBests = Record<number, number>;
type TypingResult = AttemptMetrics & {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  total: number;
};

function calculateTypingStats(
  metrics: AttemptMetrics,
  elapsedSeconds: number,
  wpmSamples: number[],
): TypingResult {
  // Net WPM uses correct characters, raw WPM uses all typed characters, and consistency is the inverse relative standard deviation.
  const total = metrics.correct + metrics.wrong;
  const minutes = elapsedSeconds > 0 ? elapsedSeconds / 60 : 0;
  const wpm = minutes > 0 ? Math.round((metrics.correct / 5) / minutes) : 0;
  const rawWpm = minutes > 0 ? Math.round((total / 5) / minutes) : 0;
  const accuracy = total > 0 ? Math.round((metrics.correct / total) * 100) : 100;
  const mean = wpmSamples.length ? wpmSamples.reduce((sum, sample) => sum + sample, 0) / wpmSamples.length : 0;
  const variance = mean > 0
    ? wpmSamples.reduce((sum, sample) => sum + ((sample - mean) ** 2), 0) / wpmSamples.length
    : 0;
  const deviation = Math.sqrt(variance);
  const consistency = mean > 0 ? Math.max(0, Math.round((1 - deviation / mean) * 100)) : 100;

  return { ...metrics, total, wpm, rawWpm, accuracy, consistency };
}

function readPersonalBests(): PersonalBests {
  const saved = window.localStorage.getItem(TYPING_CONFIG.storageKey);
  if (!saved) return {};
  const parsed: unknown = JSON.parse(saved);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};

  return Object.fromEntries(
    Object.entries(parsed).filter(([duration, value]) =>
      TYPING_CONFIG.durations.some((option) => String(option) === duration)
      && typeof value === "number"
      && Number.isFinite(value)
      && value >= 0,
    ),
  ) as PersonalBests;
}

function useCountUp(value: number, enabled: boolean, reducedMotion: boolean) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setCount(0);
      return;
    }

    const controls = animate(0, value, {
      duration: reducedMotion ? 0 : 0.9,
      ease: "easeOut",
      onUpdate: (next) => setCount(Math.round(next)),
    });
    return () => controls.stop();
  }, [enabled, reducedMotion, value]);

  return count;
}

function chartPoints(values: number[], width = 300, height = 72) {
  const samples = values.length > 1 ? values : [0, values[0] ?? 0];
  const max = Math.max(1, ...samples);
  const min = Math.min(0, ...samples);
  const range = Math.max(1, max - min);

  return samples.map((value, index) => ({
    x: samples.length === 1 ? width : (index / (samples.length - 1)) * width,
    y: height - ((value - min) / range) * (height - 8) - 4,
  }));
}

function chartPath(values: number[], width = 300, height = 72) {
  return chartPoints(values, width, height)
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");
}

function chartAreaPath(values: number[], width: number, height: number) {
  return `${chartPath(values, width, height)} L${width},${height} L0,${height} Z`;
}

function TimerRing({ seconds, duration }: { seconds: number; duration: number }) {
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const progress = duration > 0 ? Math.max(0, seconds / duration) : 1;

  return (
    <svg viewBox="0 0 44 44" className="h-10 w-10 shrink-0" role="img" aria-label={`${seconds} seconds remaining`}>
      <circle cx="22" cy="22" r={radius} fill="none" stroke="var(--glass-border)" strokeWidth="3" />
      <circle
        cx="22"
        cy="22"
        r={radius}
        fill="none"
        stroke="var(--theme-primary)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
        transform="rotate(-90 22 22)"
      />
      <text x="22" y="25" textAnchor="middle" fill="var(--text-primary)" className="font-mono" fontSize="11">
        {seconds}
      </text>
    </svg>
  );
}

function StatTile({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-lg border px-2 py-1.5 sm:px-2.5" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 75%, transparent)" }}>
      <p className="truncate font-mono text-[8px] uppercase tracking-[0.12em] text-(--text-muted) sm:text-[9px]">{label}</p>
      <p className="truncate font-mono text-sm font-semibold text-(--text-primary) sm:text-base">
        {value}<span className="ml-0.5 text-[8px] font-normal text-(--text-tertiary)">{suffix}</span>
      </p>
    </div>
  );
}

function BestRow({ bests }: { bests: PersonalBests }) {
  return (
    <div className="rounded-lg border p-2.5 sm:p-3" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 78%, transparent)" }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-(--text-secondary)">Personal best</p>
        <span className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">WPM</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {TYPING_CONFIG.durations.map((duration) => (
          <div key={duration} className="min-w-0 rounded-md border px-1.5 py-1.5 text-center" style={{ borderColor: "var(--glass-border)" }}>
            <p className="font-mono text-[8px] text-(--text-muted)">{duration}s</p>
            <p className="mt-0.5 truncate font-mono text-sm font-semibold text-(--theme-primary-light)">{bests[duration] ?? "—"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Chips() {
  return (
    <div className="flex flex-wrap gap-1.5">
      {TYPING_CONFIG.chips.map((chip) => (
        <span key={chip} className="rounded-full border px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-(--text-secondary)" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 35%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 8%, transparent)" }}>
          {chip}
        </span>
      ))}
    </div>
  );
}

export default function TypingSpeedTestProject() {
  const reducedMotion = useReducedMotion() ?? false;
  const [duration, setDuration] = useState<number>(TYPING_CONFIG.defaultDuration);
  const [textMode, setTextMode] = useState<TextMode>(TYPING_CONFIG.defaultTextMode);
  const [textIndex, setTextIndex] = useState(0);
  const [typedText, setTypedText] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [finished, setFinished] = useState(false);
  const [attempts, setAttempts] = useState<AttemptMetrics>({ correct: 0, wrong: 0 });
  const [wpmSamples, setWpmSamples] = useState<number[]>([]);
  const [missedKeys, setMissedKeys] = useState<Record<string, number>>({});
  const [personalBests, setPersonalBests] = useState<PersonalBests>({});
  const [storageFailed, setStorageFailed] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isNewPersonalBest, setIsNewPersonalBest] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);
  const passageViewportRef = useRef<HTMLDivElement>(null);
  const currentCharacterRef = useRef<HTMLSpanElement>(null);
  const lastCountedTextRef = useRef("");
  const composingRef = useRef(false);
  const lastSampledSecondRef = useRef(0);
  const resultSavedRef = useRef(false);
  const attemptsRef = useRef(attempts);
  attemptsRef.current = attempts;

  const passages = TYPING_CONFIG.texts[textMode];
  const passage = passages[textIndex % passages.length];
  const typedCharacters = [...typedText];
  const elapsedSeconds = elapsedMs / 1000;
  const secondsLeft = Math.max(0, duration - Math.floor(elapsedSeconds));
  const liveStats = calculateTypingStats(attempts, elapsedSeconds, wpmSamples);
  const progress = Math.min(100, (typedCharacters.length / passage.length) * 100);
  const result = calculateTypingStats(attempts, elapsedSeconds, wpmSamples);
  const newBest = finished && isNewPersonalBest;
  const countUpWpm = useCountUp(result.wpm, finished, reducedMotion);
  const topMissedKeys = Object.entries(missedKeys).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const resetTest = useCallback(() => {
    setTypedText("");
    setStartedAt(null);
    setElapsedMs(0);
    setFinished(false);
    setAttempts({ correct: 0, wrong: 0 });
    setWpmSamples([]);
    setMissedKeys({});
    setIsNewPersonalBest(false);
    setIsFocused(false);
    lastCountedTextRef.current = "";
    lastSampledSecondRef.current = 0;
    resultSavedRef.current = false;
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const selectDuration = (nextDuration: number) => {
    setDuration(nextDuration);
    resetTest();
  };

  const selectTextMode = (nextMode: TextMode) => {
    setTextMode(nextMode);
    setTextIndex(0);
    resetTest();
  };

  const addInputAttempts = useCallback((nextValue: string) => {
    const previous = lastCountedTextRef.current;
    let prefixLength = 0;
    while (prefixLength < previous.length && prefixLength < nextValue.length && previous[prefixLength] === nextValue[prefixLength]) {
      prefixLength += 1;
    }
    const added = [...nextValue.slice(prefixLength)];
    if (added.length) {
      const expected = [...passage];
      let correct = 0;
      let wrong = 0;
      const missed: Record<string, number> = {};

      added.forEach((character, offset) => {
        const expectedCharacter = expected[prefixLength + offset];
        if (character === expectedCharacter) {
          correct += 1;
        } else {
          wrong += 1;
          if (expectedCharacter) {
            const key = expectedCharacter === " " ? "SPACE" : expectedCharacter.toUpperCase();
            missed[key] = (missed[key] ?? 0) + 1;
          }
        }
      });

      setAttempts((current) => ({ correct: current.correct + correct, wrong: current.wrong + wrong }));
      if (Object.keys(missed).length) {
        setMissedKeys((current) => {
          const next = { ...current };
          Object.entries(missed).forEach(([key, count]) => { next[key] = (next[key] ?? 0) + count; });
          return next;
        });
      }
    }
    lastCountedTextRef.current = nextValue;
  }, [passage]);

  const handleInputValue = (value: string) => {
    const nextValue = value.slice(0, passage.length);
    if (startedAt === null && nextValue.length > 0) setStartedAt(Date.now());
    setTypedText(nextValue);
    if (!composingRef.current) addInputAttempts(nextValue);
    if (nextValue.length >= passage.length) {
      setElapsedMs(startedAt === null ? 0 : Date.now() - startedAt);
      setFinished(true);
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleInputValue(event.currentTarget.value);
  };

  const handleCompositionStart = () => {
    composingRef.current = true;
  };

  const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    composingRef.current = false;
    handleInputValue(event.currentTarget.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      resetTest();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      restartRef.current?.focus();
      return;
    }
    if (event.key === " " && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleInputValue(`${event.currentTarget.value} `);
    }
  };

  const restartSameText = () => {
    resetTest();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const startNewText = () => {
    setTextIndex((current) => (current + 1) % passages.length);
    resetTest();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  useEffect(() => {
    try {
      setPersonalBests(readPersonalBests());
    } catch {
      setStorageFailed(true);
    }
  }, []);

  useEffect(() => {
    if (startedAt === null || finished) return;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const seconds = Math.floor(elapsed / 1000);
      setElapsedMs(Math.min(elapsed, duration * 1000));

      if (seconds > lastSampledSecondRef.current) {
        lastSampledSecondRef.current = seconds;
        const currentStats = calculateTypingStats(attemptsRef.current, Math.max(1, seconds), []);
        setWpmSamples((current) => [...current, currentStats.wpm]);
      }
      if (elapsed >= duration * 1000) {
        setElapsedMs(duration * 1000);
        setFinished(true);
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [duration, finished, startedAt]);

  useEffect(() => {
    if (!finished || resultSavedRef.current) return;
    resultSavedRef.current = true;
    const finalResult = calculateTypingStats(attempts, elapsedSeconds, wpmSamples);
    if (finalResult.wpm <= (personalBests[duration] ?? 0)) return;

    const nextBests = { ...personalBests, [duration]: finalResult.wpm };
    try {
      window.localStorage.setItem(TYPING_CONFIG.storageKey, JSON.stringify(nextBests));
      setPersonalBests(nextBests);
      setIsNewPersonalBest(true);
    } catch {
      setStorageFailed(true);
    }
  }, [attempts, duration, elapsedSeconds, finished, personalBests, wpmSamples]);

  useEffect(() => {
    if (!typedText.length) return;
    const viewport = passageViewportRef.current;
    const currentCharacter = currentCharacterRef.current;
    if (!viewport || !currentCharacter) return;
    const viewportBounds = viewport.getBoundingClientRect();
    const characterBounds = currentCharacter.getBoundingClientRect();
    const targetTop = viewport.scrollTop + characterBounds.top - viewportBounds.top - viewport.clientHeight / 2 + characterBounds.height / 2;
    viewport.scrollTo({ top: targetTop, behavior: reducedMotion ? "auto" : "smooth" });
  }, [reducedMotion, typedText]);

  const durationControls = (
    <div className="grid w-full grid-cols-3 gap-1 rounded-lg border p-1" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 70%, transparent)", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
      {TYPING_CONFIG.durations.map((option) => (
        <button key={option} type="button" aria-pressed={duration === option} onClick={() => selectDuration(option)} className="relative min-h-10 min-w-0 whitespace-nowrap rounded-md px-1 font-mono text-sm leading-none text-(--text-secondary) transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)" style={{ fontSize: "clamp(0.45rem, 4.4cqi, 0.875rem)" }}>
          {duration === option && <motion.span layoutId="typing-duration-selection" className="absolute inset-0 rounded-md border" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 55%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 15%, transparent)" }} transition={{ duration: reducedMotion ? 0 : 0.2 }} />}
          <span className={cn("relative z-10", duration === option && "text-(--theme-primary-light)")}>{option}s</span>
        </button>
      ))}
    </div>
  );

  const textControls = (
    <div className="grid w-full grid-cols-3 gap-1 rounded-lg border p-1" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 70%, transparent)", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
      {TYPING_CONFIG.textModes.map((option) => (
        <button key={option.id} type="button" aria-pressed={textMode === option.id} onClick={() => selectTextMode(option.id)} className="relative min-h-10 min-w-0 whitespace-nowrap rounded-md px-1 font-mono text-sm leading-none text-(--text-secondary) transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)" style={{ fontSize: "clamp(0.45rem, 4.4cqi, 0.875rem)" }}>
          {textMode === option.id && <motion.span layoutId="typing-mode-selection" className="absolute inset-0 rounded-md border" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 55%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 15%, transparent)" }} transition={{ duration: reducedMotion ? 0 : 0.2 }} />}
          <span className={cn("relative z-10", textMode === option.id && "text-(--theme-primary-light)")}>{option.label}</span>
        </button>
      ))}
    </div>
  );

  const passageView = (
    <div
      ref={passageViewportRef}
      className="grid min-h-[200px] max-h-[min(50svh,280px)] min-w-0 flex-1 grid-cols-1 grid-rows-1 overflow-hidden rounded-lg border px-4 py-3 font-mono leading-[1.7] text-(--text-secondary) lg:min-h-0 lg:max-h-none"
      style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 80%, transparent)", fontSize: "clamp(1.15rem, 2.6cqi, 1.75rem)" }}
      onClick={() => inputRef.current?.focus()}
      aria-label="Typing passage. Click or tap to focus and type."
    >
      <p className={cn("col-start-1 row-start-1 min-w-0 transition-[filter] duration-200 motion-reduce:transition-none", !isFocused && !finished && "blur-[3px]")}>
        {[...passage].map((character, index) => {
          const isTyped = index < typedCharacters.length;
          const isCorrect = typedCharacters[index] === character;
          const isCurrent = index === typedCharacters.length && !finished;
          const stateClass = isTyped
            ? isCorrect ? "text-(--text-primary)" : "underline decoration-2 underline-offset-2"
            : isCurrent ? "rounded-sm text-(--theme-primary-light)"
              : "text-(--text-muted)";

          return (
            <span
              key={`${index}-${character}`}
              ref={isCurrent ? currentCharacterRef : undefined}
              className={stateClass}
              style={isTyped && !isCorrect
                ? { color: "var(--theme-error)", textDecorationColor: "var(--theme-error)" }
                : isCurrent ? { backgroundColor: "color-mix(in srgb, var(--theme-primary) 20%, transparent)" } : undefined}
            >
              {isCurrent && <span aria-hidden="true" className="mr-1 inline-block h-[1.1em] w-0 align-middle rounded-full border-l-2 border-(--theme-primary-light)" style={{ boxShadow: "0 0 8px color-mix(in srgb, var(--theme-primary) 70%, transparent)" }} />}
              {character}
            </span>
          );
        })}
      </p>
      {!isFocused && !finished && (
        <button
          type="button"
          onClick={() => inputRef.current?.focus()}
          className="z-10 col-start-1 row-start-1 m-auto inline-flex min-h-10 min-w-0 max-w-full items-center justify-center rounded-md border px-4 font-mono text-[9px] uppercase tracking-[0.16em] text-(--theme-primary-light) shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)"
          style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 50%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 92%, var(--theme-primary) 8%)", boxShadow: "0 0 18px color-mix(in srgb, var(--theme-primary) 24%, transparent)" }}
        >
          Click to focus
        </button>
      )}
    </div>
  );

  return (
    <section
      className="relative grid h-auto min-w-0 grid-cols-1 gap-4 overflow-hidden rounded-xl border border-(--glass-border) p-3 sm:gap-5 sm:p-4 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,36fr)_minmax(0,64fr)] lg:gap-[clamp(12px,2.4svh,28px)] lg:p-[clamp(12px,2.2svh,20px)]"
      style={{ backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 92%, var(--theme-primary) 8%)", boxShadow: "inset 0 0 32px color-mix(in srgb, var(--theme-primary) 7%, transparent)" }}
      aria-label="KeySprint"
    >
      <div className="flex min-w-0 flex-col gap-[clamp(12px,2.4svh,28px)] lg:h-full lg:min-h-0">
        <header className="@container min-w-0">
          <p className="font-mono text-[8px] uppercase tracking-[0.22em] text-(--theme-primary-light) sm:text-[9px]">Keyboard Performance</p>
          <h3 className="font-display mt-1 min-w-0 break-words font-bold leading-[1.05] text-(--text-white)" style={{ fontSize: "clamp(1.5rem, 8cqi, 2.75rem)", overflowWrap: "anywhere" }}>
            KeySprint
          </h3>
          <p className="mt-2 max-w-full text-xs leading-relaxed text-(--text-secondary)">
            Choose a 10-, 20-, or 30-second round, then track speed and accuracy as you type. Review consistency and missed keys after each run, with personal bests saved for every duration.
          </p>
        </header>

        <div className="flex min-w-0 flex-col gap-[clamp(12px,2.4svh,28px)] lg:min-h-0 lg:flex-1 lg:justify-center">
          <div className="min-w-0 rounded-xl border p-2.5 sm:p-3" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 48%, transparent)", containerType: "inline-size" }}>
            <p className="mb-2 font-mono text-[8px] uppercase tracking-[0.18em] text-(--text-muted)">Test settings</p>
            <div className="grid gap-3">
              <div className="min-w-0">
                <p className="mb-1 font-mono text-[8px] uppercase tracking-wider text-(--text-tertiary)">Duration</p>
                {durationControls}
              </div>
              <div className="min-w-0">
                <p className="mb-1 font-mono text-[8px] uppercase tracking-wider text-(--text-tertiary)">Text</p>
                {textControls}
              </div>
            </div>
          </div>
          <BestRow bests={personalBests} />
        </div>

        <div className="flex min-w-0 flex-col gap-2 lg:mt-auto">
          <Chips />
          <p className="font-mono text-[8px] leading-relaxed text-(--text-muted)">Tab + Enter: restart <span className="mx-1">|</span> Esc: reset</p>
          {storageFailed && <p role="status" className="font-mono text-[8px]" style={{ color: "var(--theme-error)" }}>Personal best storage unavailable.</p>}
        </div>
      </div>

      <div className={cn("flex h-auto min-w-0 flex-col rounded-xl border p-2.5 sm:p-3 lg:h-full lg:min-h-0 lg:p-3", finished && "min-h-[24rem] lg:min-h-0")} style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 62%, transparent)", containerType: "inline-size" }}>
        <AnimatePresence mode="wait" initial={false}>
          {finished ? (
            <motion.div key="results" initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.2 }} className="flex min-h-0 min-w-0 flex-1 flex-col gap-2.5">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-(--theme-primary-light)">Test complete</p>
                  <h4 className="font-display truncate text-base font-bold text-(--text-primary)">Your result</h4>
                </div>
                {newBest && <span className="shrink-0 rounded-full border px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-(--theme-success)" style={{ borderColor: "color-mix(in srgb, var(--theme-success) 45%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-success) 12%, transparent)" }}>New personal best!</span>}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="col-span-1 row-span-2 flex min-w-0 flex-col justify-center rounded-lg border p-2" style={{ borderColor: "color-mix(in srgb, var(--theme-primary) 40%, var(--glass-border))", backgroundColor: "color-mix(in srgb, var(--theme-primary) 9%, transparent)" }}>
                  <span className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">WPM</span>
                  <motion.span className="font-mono text-3xl font-bold leading-none text-(--theme-primary-light) sm:text-4xl">{countUpWpm}</motion.span>
                </div>
                <StatTile label="Accuracy" value={result.accuracy} suffix="%" />
                <StatTile label="Raw WPM" value={result.rawWpm} suffix="WPM" />
                <StatTile label="Consistency" value={result.consistency} suffix="%" />
                <div className="min-w-0 rounded-lg border px-2 py-1.5" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darkest) 75%, transparent)" }}>
                  <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-(--text-muted)">Characters</p>
                  <p className="truncate font-mono text-sm font-semibold text-(--text-primary)">{result.correct}<span className="text-(--text-muted)"> / </span><span style={{ color: "var(--theme-error)" }}>{result.wrong}</span></p>
                </div>
              </div>

              <div className="grid min-h-0 min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0 rounded-lg border p-2" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 70%, transparent)" }}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">WPM over time</span>
                    <span className="font-mono text-[8px] text-(--theme-primary-light)">{duration}s</span>
                  </div>
                  <svg viewBox="0 0 300 72" preserveAspectRatio="none" className="h-14 w-full" role="img" aria-label="WPM over time chart">
                    <path d="M0,68 H300" fill="none" stroke="var(--glass-border)" strokeWidth="1" />
                    <motion.path d={chartPath(wpmSamples.length ? [...wpmSamples, result.wpm] : [0, result.wpm])} fill="none" stroke="var(--theme-primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reducedMotion ? 0 : 0.7, ease: "easeOut" }} />
                  </svg>
                </div>
                <div className="min-w-0 rounded-lg border p-2 sm:w-24" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-bg-darker) 70%, transparent)" }}>
                  <p className="font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">Missed keys</p>
                  <div className="mt-1 flex min-h-7 flex-wrap items-start gap-1">
                    {topMissedKeys.length ? topMissedKeys.map(([key, count]) => (
                      <span key={key} className="rounded border px-1.5 py-1 font-mono text-[8px]" style={{ borderColor: "color-mix(in srgb, var(--theme-error) 45%, var(--glass-border))", color: "var(--theme-error)" }}>{key}×{count}</span>
                    )) : <span className="font-mono text-[8px] text-(--text-muted)">None</span>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={restartSameText} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-2 font-mono text-[9px] uppercase tracking-wider text-(--text-primary) transition hover:border-(--theme-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)", backgroundColor: "color-mix(in srgb, var(--theme-primary) 10%, transparent)" }}>
                  <RotateCcw size={12} /> Try again
                </button>
                <button type="button" onClick={startNewText} className="min-h-10 rounded-lg border px-2 font-mono text-[9px] uppercase tracking-wider text-(--theme-primary-light) transition hover:border-(--theme-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>
                  New text
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="test" initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.18 }} className="flex min-h-0 min-w-0 flex-1 flex-col gap-2.5">
              <div className="flex min-w-0 shrink-0 items-center gap-1.5">
                <StatTile label="Speed" value={liveStats.wpm} suffix="WPM" />
                <StatTile label="Accuracy" value={liveStats.accuracy} suffix="%" />
                <div className="flex shrink-0 items-center gap-1 rounded-lg border px-1.5 py-1" style={{ borderColor: "var(--glass-border)" }}>
                  <TimerRing seconds={secondsLeft} duration={duration} />
                  <span className="hidden font-mono text-[8px] uppercase tracking-wider text-(--text-muted) xl:inline">Time</span>
                </div>
                <button ref={restartRef} type="button" onClick={restartSameText} aria-label="Restart typing test" className="grid min-h-10 min-w-10 shrink-0 place-items-center rounded-lg border text-(--text-secondary) transition hover:text-(--theme-primary-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-light)" style={{ borderColor: "var(--glass-border)" }}>
                  <RotateCcw size={14} />
                </button>
              </div>

              {passageView}
              <input
                ref={inputRef}
                value={typedText}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onCompositionStart={handleCompositionStart}
                onCompositionEnd={handleCompositionEnd}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                disabled={finished}
                maxLength={passage.length}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Type the displayed passage"
                className="sr-only"
              />

              <div className="flex h-16 min-w-0 shrink-0 flex-col justify-center gap-1">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="shrink-0 font-mono text-[8px] uppercase tracking-wider text-(--text-muted)">WPM trend</span>
                  {startedAt === null && <span className="truncate font-mono text-[8px] text-(--text-muted)">Sample pace · live after input</span>}
                </div>
                <svg
                  viewBox="0 0 120 24"
                  preserveAspectRatio="none"
                  className="h-8 w-full shrink-0"
                  role="img"
                  aria-label={startedAt === null ? "Illustrative WPM trend sample, updates with live typing data" : "Live WPM trend"}
                >
                  <path d="M0,6 H120 M0,12 H120 M0,18 H120" fill="none" stroke="var(--glass-border)" strokeWidth="0.5" />
                  {startedAt === null
                    ? <path d={chartAreaPath([...PREVIEW_WPM_SAMPLES], 120, 24)} fill="color-mix(in srgb, var(--theme-primary) 18%, transparent)" />
                    : <path d={chartPath(wpmSamples.length ? [...wpmSamples, liveStats.wpm] : [0, liveStats.wpm], 120, 24)} fill="none" stroke="var(--theme-primary-light)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
                  {startedAt === null && (
                    <>
                      <path d={chartPath([...PREVIEW_WPM_SAMPLES], 120, 24)} fill="none" stroke="var(--theme-primary-light)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      {chartPoints([...PREVIEW_WPM_SAMPLES], 120, 24).map(({ x, y }, index) => (
                        <circle key={index} cx={x} cy={y} r="1.5" fill="var(--theme-primary-light)" />
                      ))}
                    </>
                  )}
                </svg>
              </div>
              <div className="flex min-w-0 shrink-0 items-center gap-2">
                <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "color-mix(in srgb, var(--text-muted) 20%, transparent)" }}>
                  <motion.div className="h-full rounded-full" style={{ width: `${progress}%`, backgroundColor: "var(--theme-primary)" }} transition={{ duration: reducedMotion ? 0 : 0.18 }} />
                </div>
                <span className="shrink-0 font-mono text-[8px] text-(--text-muted)">{typedCharacters.length}/{passage.length}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="sr-only" aria-live="polite">
        {finished ? `Test complete. ${result.wpm} words per minute, ${result.accuracy} percent accuracy.` : `${secondsLeft} seconds remaining.`}
      </div>
    </section>
  );
}
