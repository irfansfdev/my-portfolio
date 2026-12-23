"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import styles from "./AgentDemo.module.css";

export const QUERIES = {
  concrete: {
    chip: "CONCRETE SPEC",
    question: "What concrete strength is specified for the slab?",
    answer: "Structural notes call for 4,000 psi normal-weight concrete at 28 days for the slab-on-grade, poured 5\" thick over a vapor barrier.",
    highlight: "4,000 psi",
    file: "STRUCTURAL_NOTES.PDF",
    meta: "PAGE S-001",
    scores: [92, 31, 24],
  },
  fire: {
    chip: "FIRE RATING",
    question: "What fire rating applies to the stair enclosure?",
    answer: "The life-safety plan lists the stair enclosure as a 2-hour fire-rated assembly, with 90-minute rated doors at each landing.",
    highlight: "2-hour",
    file: "LIFE_SAFETY_PLAN.PDF",
    meta: "SHEET LS-101",
    scores: [38, 93, 20],
  },
  image: {
    chip: "IMAGE DETAIL",
    question: "Read the handwritten dimension on this site-plan image.",
    answer: "The sample site-plan image marks 12'-6\" between gridline C4 and the exterior wall.",
    highlight: "12'-6\"",
    file: "EAST_WING_SITE_PLAN.PNG",
    meta: "OCR REGION 06",
    scores: [34, 22, 94],
  },
  beam: {
    chip: "BEAM SIZE",
    question: "What beam size runs along gridline 2?",
    answer: "The framing plan shows a W16×36 steel beam spanning gridlines A to D, with a ½\" camber.",
    highlight: "W16×36",
    file: "FRAMING_PLAN.PDF",
    meta: "SHEET S-201",
    scores: [88, 18, 45],
  },
} as const;

type QueryKey = keyof typeof QUERIES;
type RunState = "idle" | "run" | "done";

const QUERY_KEYS = Object.keys(QUERIES) as QueryKey[];
const PIPELINE = ["DOCLING INGEST", "OCR + LAYOUT", "RECURSIVE CHUNKS", "HYBRID RETRIEVAL"];
const MATCH_NAMES = ["Structural notes", "Life-safety plan", "Site plan"];

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  );
}

function AnswerText({ text, highlight }: { text: string; highlight: string }) {
  const start = text.indexOf(highlight);
  if (start < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, start)}
      <b>{highlight}</b>
      {text.slice(start + highlight.length)}
    </>
  );
}

export default function AgentDemo() {
  const [activeKey, setActiveKey] = useState<QueryKey>("image");
  const [typedQuestion, setTypedQuestion] = useState<string>(QUERIES.image.question);
  const [answer, setAnswer] = useState<string>(QUERIES.image.answer);
  const [processing, setProcessing] = useState(false);
  const [sourceVisible, setSourceVisible] = useState(true);
  const [steps, setSteps] = useState<RunState[]>(["done", "done", "done", "done"]);
  const [scores, setScores] = useState<number[]>([...QUERIES.image.scores]);
  const [indexProgress, setIndexProgress] = useState(84);
  const [elapsed, setElapsed] = useState(3);
  const [scanId, setScanId] = useState(0);
  const [chipRunId, setChipRunId] = useState(0);
  const [crosshair, setCrosshair] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false });
  const [fit, setFit] = useState({ scale: 1, width: 986, compact: false });
  const containerRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);
  const intervalsRef = useRef<number[]>([]);
  const runTokenRef = useRef(0);
  const autoPlayRef = useRef(true);
  const reducedMotionRef = useRef(false);
  const activeKeyRef = useRef<QueryKey>("image");

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    intervalsRef.current.forEach((timer) => window.clearInterval(timer));
    timersRef.current = [];
    intervalsRef.current = [];
  }, []);

  const stopAutoPlay = useCallback(() => {
    autoPlayRef.current = false;
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = media.matches;
    const updateReduced = () => { reducedMotionRef.current = media.matches; };
    media.addEventListener("change", updateReduced);
    return () => media.removeEventListener("change", updateReduced);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const compact = width < 768;
      if (compact) {
        setFit((current) => current.compact && Math.abs(current.width - width) < 0.5
          ? current
          : { scale: 1, width, compact: true });
        return;
      }
      const scale = Math.min(1, width / 986, height / 711);
      const widthLimitedByHeight = height / 711 < width / 986;
      setFit({
        scale,
        width: widthLimitedByHeight && scale > 0 ? width / scale : 986,
        compact: false,
      });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const run = useCallback((key: QueryKey) => {
    clearScheduled();
    const token = ++runTokenRef.current;
    activeKeyRef.current = key;
    setActiveKey(key);
    setChipRunId((value) => value + 1);
    const query = QUERIES[key];
    const startedAt = performance.now();
    setProcessing(true);
    setSourceVisible(false);
    setTypedQuestion("");
    setAnswer("");
    setSteps(["idle", "idle", "idle", "idle"]);
    setScores([0, 0, 0]);
    setIndexProgress(0);
    setElapsed(0);
    setScanId((value) => value + 1);

    if (reducedMotionRef.current) {
      setTypedQuestion(query.question);
      setAnswer(query.answer);
      setSteps(["done", "done", "done", "done"]);
      setScores([...query.scores]);
      setIndexProgress(84);
      setProcessing(false);
      setSourceVisible(true);
      setElapsed((performance.now() - startedAt) / 1000);
      return;
    }

    const timerInterval = window.setInterval(() => {
      if (token !== runTokenRef.current) return;
      setElapsed((performance.now() - startedAt) / 1000);
    }, 100);
    intervalsRef.current.push(timerInterval);

    let character = 0;
    const questionInterval = window.setInterval(() => {
      if (token !== runTokenRef.current) {
        window.clearInterval(questionInterval);
        return;
      }
      character += 1;
      setTypedQuestion(query.question.slice(0, character));
      if (character >= query.question.length) window.clearInterval(questionInterval);
    }, 16);
    intervalsRef.current.push(questionInterval);

    PIPELINE.forEach((_, index) => {
      timersRef.current.push(window.setTimeout(() => {
        if (token !== runTokenRef.current) return;
        setSteps((current) => current.map((_, stepIndex) =>
          stepIndex < index ? "done" : stepIndex === index ? "run" : "idle"
        ));
      }, index * 380));

      timersRef.current.push(window.setTimeout(() => {
        if (token !== runTokenRef.current) return;
        setSteps((current) => current.map((_, stepIndex) =>
          stepIndex <= index ? "done" : "idle"
        ));
      }, (index + 1) * 380));
    });

    const answerStart = Math.max(query.question.length * 16 + 120, 1320);
    timersRef.current.push(window.setTimeout(() => {
      if (token !== runTokenRef.current) return;
      setScanId((value) => value + 1);
      setScores([...query.scores]);
      setIndexProgress(84);

      const words = query.answer.split(" ");
      let wordIndex = 0;
      const answerInterval = window.setInterval(() => {
        if (token !== runTokenRef.current) {
          window.clearInterval(answerInterval);
          return;
        }
        wordIndex += 1;
        setAnswer(words.slice(0, wordIndex).join(" "));
        if (wordIndex >= words.length) {
          window.clearInterval(answerInterval);
          setProcessing(false);
          setSourceVisible(true);
          window.clearInterval(timerInterval);
          setElapsed((performance.now() - startedAt) / 1000);
          if (autoPlayRef.current) {
            const nextIndex = (QUERY_KEYS.indexOf(key) + 1) % QUERY_KEYS.length;
            timersRef.current.push(window.setTimeout(() => {
              if (token === runTokenRef.current && autoPlayRef.current) run(QUERY_KEYS[nextIndex]);
            }, 5500));
          }
        }
      }, 42);
      intervalsRef.current.push(answerInterval);
    }, answerStart));
  }, [clearScheduled]);

  useEffect(() => {
    run("image");
    return () => {
      ++runTokenRef.current;
      clearScheduled();
    };
  }, [run, clearScheduled]);

  const replayCurrent = () => {
    stopAutoPlay();
    run(activeKeyRef.current);
  };

  const chooseQuery = (key: QueryKey) => {
    stopAutoPlay();
    run(key);
  };

  const replaySweep = () => setScanId((value) => value + 1);

  const onPlanMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const svg = event.currentTarget.querySelector("svg");
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 540;
    const y = (event.clientY - rect.top) / rect.height * 214;
    setCrosshair({ x: Math.max(0, Math.min(540, x)), y: Math.max(0, Math.min(214, y)), visible: true });
  };

  const query = QUERIES[activeKey];
  const topScore = scores.length ? Math.max(...scores) : 0;

  return (
    <div
      ref={containerRef}
      className={`${styles.container} ${styles.spaceFont} ${styles.monoFont} ${styles.caveatFont}`}
      data-compact={fit.compact}
    >
      <div
        className={styles.scaledFrame}
        style={fit.compact ? undefined : { width: fit.width * fit.scale, height: 711 * fit.scale }}
      >
        <section
          className={styles.card}
          style={fit.compact ? undefined : { width: fit.width, transform: `scale(${fit.scale})` }}
        >
          <header className={styles.cardHeader}>
            <div className={styles.brand}>
              <div className={styles.logo}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 18h18M5 18v-3a7 7 0 0114 0v3M12 6v4M9 18v-4h6v4" />
                </svg>
              </div>
              <div>
                <b>BUILDMIND / <i>AGENT STUDIO</i></b>
                <span>Construction intelligence, workspace 01</span>
              </div>
            </div>
            <div className={styles.headerRight}>
              <div className={`${styles.pill} ${processing ? styles.busy : ""}`}>
                {processing ? "PROCESSING" : "ANSWERED"}
              </div>
              <span className={styles.timer}>{processing ? `RUN ${elapsed.toFixed(1)}S` : `DEMO ${elapsed.toFixed(1)}S`}</span>
            </div>
          </header>

          <div className={styles.body}>
            <div className={styles.left}>
              <div className={styles.titleRow}>
                <div>
                  <small>ASK YOUR PROJECT DOCUMENTS</small>
                  <h2>Answers built on the plans.</h2>
                </div>
                <small className={styles.retrieval}>SAMPLE RETRIEVAL</small>
              </div>

              <div className={styles.queryBox}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <circle cx="11" cy="11" r="6" />
                  <path d="M20 20l-4.5-4.5" />
                </svg>
                <div className={styles.queryText}>{typedQuestion}</div>
                <button type="button" className={styles.go} onClick={replayCurrent} aria-label="Run again">↗</button>
              </div>

              <div
                className={styles.plan}
                onMouseMove={onPlanMouseMove}
                onMouseLeave={() => setCrosshair((current) => ({ ...current, visible: false }))}
              >
                <span className={styles.planTag}>EAST WING · SITE PLAN</span>
                <span className={styles.xy}>
                  X {Math.round(crosshair.x).toString().padStart(3, "0")} · Y {Math.round(crosshair.y).toString().padStart(3, "0")}
                </span>
                <svg key={scanId} viewBox="0 0 540 214" preserveAspectRatio="xMidYMid meet" fontFamily="JetBrains Mono, monospace">
                  <defs>
                    <pattern id="agent-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <line x1="0" y1="0" x2="0" y2="8" stroke="var(--line)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <g stroke="var(--line)" strokeDasharray="3 4">
                    <path d="M70 28V190M170 28V190M270 28V190M370 28V190M28 44H500M28 88H500M28 132H500M28 176H500" />
                  </g>
                  <g fill="var(--mut)" fontSize="9" textAnchor="middle">
                    <text x="70" y="20">A</text><text x="170" y="20">B</text><text x="270" y="20">C</text><text x="370" y="20">D</text>
                    <text x="16" y="47">1</text><text x="16" y="91">2</text><text x="16" y="135">3</text><text x="16" y="179">4</text>
                  </g>
                  <rect x="70" y="44" width="300" height="132" fill="url(#agent-hatch)" stroke="var(--mut)" strokeOpacity=".6" />
                  <rect x="300" y="44" width="70" height="50" fill="var(--p2)" stroke="var(--mut)" strokeOpacity=".7" />
                  <path d="M470 24V192" stroke="var(--ink)" strokeWidth="5" strokeOpacity=".75" />
                  <g stroke="var(--ac)" fill="none">
                    <path d="M270 180V206M470 180V206M270 200H470" />
                    <path d="M276 196l-6 4 6 4M464 196l6 4-6 4" />
                  </g>
                  <text x="370" y="196" fill="var(--ac)" textAnchor="middle" className={styles.dimension} fontFamily="Caveat, cursive" fontSize="24" fontWeight="600">12'-6"</text>
                  <circle cx="270" cy="176" r="4" fill="var(--ac)" />
                  <g className={`${styles.highlight} ${activeKey === "concrete" ? styles.highlightOn : ""}`}>
                    <rect x="70" y="44" width="300" height="132" fill="var(--ac)" fillOpacity=".14" stroke="var(--ac)" strokeDasharray="5 4" />
                    <text x="78" y="58" fill="var(--ac)" fontSize="9">SLAB · 4,000 PSI</text>
                  </g>
                  <g className={`${styles.highlight} ${activeKey === "fire" ? styles.highlightOn : ""}`}>
                    <rect x="298" y="42" width="74" height="54" fill="var(--ac)" fillOpacity=".22" stroke="var(--ac)" strokeWidth="1.5" />
                    <text x="300" y="108" fill="var(--ac)" fontSize="9">STAIR · 2 HR</text>
                  </g>
                  <g className={`${styles.highlight} ${activeKey === "beam" ? styles.highlightOn : ""}`}>
                    <path d="M70 88H370" stroke="var(--ac)" strokeWidth="4" />
                    <text x="76" y="80" fill="var(--ac)" fontSize="9">W16×36</text>
                  </g>
                  <g className={`${styles.highlight} ${activeKey === "image" ? styles.highlightOn : ""}`}>
                    <rect x="262" y="166" width="216" height="46" fill="var(--ac)" fillOpacity=".1" stroke="var(--ac)" strokeDasharray="4 3" />
                    <text x="266" y="162" fill="var(--ac)" fontSize="9">OCR REGION 06</text>
                  </g>
                  {processing && (
                    <g className={styles.scan}>
                      <rect x="0" y="0" width="3" height="214" fill="var(--ac)" />
                      <rect x="-60" y="0" width="60" height="214" fill="var(--ac)" fillOpacity=".1" />
                    </g>
                  )}
                  {crosshair.visible && (
                    <g stroke="var(--ac)" strokeOpacity=".5">
                      <path d={`M${crosshair.x} 0V214`} />
                      <path d={`M0 ${crosshair.y}H540`} />
                    </g>
                  )}
                </svg>
              </div>

              <div className={styles.response}>
                <div className={styles.responseTop}>
                  <span>AGENT RESPONSE</span>
                  <span>SAMPLE RUN</span>
                </div>
                <div className={styles.answer} aria-live="polite">
                  {processing ? answer : <AnswerText text={answer} highlight={query.highlight} />}
                </div>
                <div className={`${styles.source} ${sourceVisible ? styles.sourceOn : ""}`}>
                  <button type="button" className={styles.file} onClick={replaySweep}>
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
                      <path d="M3 1h7l3 3v11H3z" />
                    </svg>
                    <span>{query.file}</span>
                  </button>
                  <em>{query.meta}</em>
                  <strong>✓ SOURCE MATCHED</strong>
                </div>
              </div>
            </div>

            <aside className={styles.right}>
              <div className={styles.pipeline}>
                <div className={styles.pipelineHeader}>
                  <div>
                    <small>AGENT PIPELINE</small>
                    <b>From file to field insight</b>
                  </div>
                  <div className={styles.layers}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" />
                    </svg>
                  </div>
                </div>
                <div className={styles.steps}>
                  {PIPELINE.map((label, index) => (
                    <div key={label} className={styles.step} data-state={steps[index]}>
                      <span className={styles.check}><CheckIcon /></span>
                      <span>{label}</span>
                      {index === PIPELINE.length - 1 && <span className={styles.ready}>READY</span>}
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.matches}>
                <div className={styles.matchesHeader}>
                  <b>TOP MATCHES</b>
                  <span>Retrieved chunks</span>
                </div>
                {MATCH_NAMES.map((name, index) => (
                  <div key={name} className={`${styles.matchRow} ${scores[index] === topScore && topScore > 0 ? styles.topMatch : ""}`}>
                    <i>0{index + 1}</i>
                    <span className={styles.matchName}>{name}</span>
                    <div className={styles.matchBar}><span style={{ width: `${scores[index]}%` }} /></div>
                    <span className={styles.matchValue}>{scores[index]}</span>
                  </div>
                ))}
              </div>

              <div className={styles.index}>
                <div className={styles.indexTop}>
                  <span>SAMPLE WORKSPACE INDEX <strong>✓ SYNCED</strong></span>
                  <span>84%</span>
                </div>
                <div className={styles.indexBar}><span style={{ width: `${indexProgress}%` }} /></div>
              </div>
            </aside>
          </div>

          <div className={styles.chips}>
            {QUERY_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                className={`${styles.chip} ${activeKey === key ? styles.activeChip : ""}`}
                onClick={() => chooseQuery(key)}
                aria-pressed={activeKey === key}
              >
                {activeKey === key && <span key={chipRunId} className={styles.chipProgress} />}
                <span>{QUERIES[key].chip}</span>
                <span>›</span>
              </button>
            ))}
          </div>

          <footer className={styles.footer}>
            <span>PYTHON / AGNO / STREAMLIT / DOCLING + OCR</span>
            <span>INTERACTIVE PREVIEW · SAMPLE PROJECT DATA</span>
          </footer>
        </section>
      </div>
    </div>
  );
}
