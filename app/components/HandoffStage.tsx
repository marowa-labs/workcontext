"use client";

import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState, type PointerEvent } from "react";

const phases = [
  {
    label: "Capture",
    eyebrow: "SESSION 01 / RAW NOTES",
    status: "NEEDS REVIEW",
    title: "What happened in the session",
    entries: [
      { label: "GOAL", text: "Add a readable Markdown import preview." },
      { label: "TRIED", text: "Removing frontmatter made review harder." },
      { label: "OPEN", text: "Check how long files and code blocks render." },
    ],
  },
  {
    label: "Human review",
    eyebrow: "CHECKPOINT / REVIEWED",
    status: "READY TO HAND OFF",
    title: "Keep the decisions, not the transcript",
    entries: [
      { label: "DECIDED", text: "Keep the original source with each excerpt." },
      { label: "TRIED", text: "Metadata removal made review harder." },
      { label: "NEXT", text: "Test a long file with several code blocks." },
    ],
  },
  {
    label: "Resume",
    eyebrow: "SESSION 02 / CONTEXT RESTORED",
    status: "SIMULATED RESUME",
    title: "Pick up where the work stopped",
    entries: [
      { label: "GOAL", text: "Finish the Markdown import preview." },
      { label: "DECIDED", text: "Preserve source details for each excerpt." },
      { label: "NEXT ACTION", text: "Run the long-file test and inspect rendering." },
    ],
  },
];

const sources = [
  { id: "git", label: "git diff" },
  { id: "session", label: "session-01.log" },
  { id: "decisions", label: "decisions.json" },
] as const;

export default function HandoffStage() {
  const [activePhase, setActivePhase] = useState(0);
  const [activeSource, setActiveSource] = useState<string | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const sceneRef = useRef<HTMLElement | null>(null);
  const pauseTimer = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 160, damping: 24, mass: 0.7 });
  const springY = useSpring(pointerY, { stiffness: 160, damping: 24, mass: 0.7 });
  const pointerRotateY = useTransform(springX, [-1, 1], [-8, 8]);
  const pointerRotateX = useTransform(springY, [-1, 1], [6, -6]);
  const spotlightX = useTransform(springX, [-1, 1], [18, 82]);
  const spotlightY = useTransform(springY, [-1, 1], [16, 84]);
  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${spotlightX}% ${spotlightY}%, rgba(212, 243, 74, 0.12), transparent 72%)`;
  const { scrollYProgress } = useScroll({
    target: sceneRef,
    offset: ["start 90%", "start 45%"],
  });
  const scrollRotateX = useTransform(scrollYProgress, [0, 1], [12, 0]);
  const currentPhase = phases[activePhase];
  const motionDuration = prefersReducedMotion ? 0 : 0.28;

  useEffect(() => {
    if (prefersReducedMotion || isHovered || isFocused || isManuallyPaused) {
      return;
    }

    const timer = window.setInterval(() => {
      setActivePhase((current) => (current + 1) % phases.length);
    }, 5600);

    return () => window.clearInterval(timer);
  }, [isFocused, isHovered, isManuallyPaused, prefersReducedMotion]);

  useEffect(
    () => () => {
      if (pauseTimer.current !== null) {
        window.clearTimeout(pauseTimer.current);
      }
    },
    [],
  );

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || prefersReducedMotion) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1);
    pointerY.set(((event.clientY - bounds.top) / bounds.height) * 2 - 1);
  }

  function handlePhaseSelect(index: number) {
    setActivePhase(index);
    setIsManuallyPaused(true);

    if (pauseTimer.current !== null) {
      window.clearTimeout(pauseTimer.current);
    }

    pauseTimer.current = window.setTimeout(() => {
      setIsManuallyPaused(false);
      pauseTimer.current = null;
    }, 9000);
  }

  return (
    <figure
      className="artifact-scene"
      data-reveal
      data-active-source={activeSource ?? ""}
      ref={sceneRef}
      onBlurCapture={() => setIsFocused(false)}
      onFocusCapture={() => setIsFocused(true)}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => {
        setIsHovered(false);
        setActiveSource(null);
        pointerX.set(0);
        pointerY.set(0);
      }}
      onPointerMove={handlePointerMove}
    >
      <div className="artifact-grid" aria-hidden="true" />
      <motion.div
        className="artifact-spotlight"
        aria-hidden="true"
        style={{ background: spotlight }}
      />
      <div className="artifact-ambient" aria-hidden="true" />

      <svg
        className="artifact-connections"
        viewBox="0 0 640 520"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path className="connection-track connection-git" d="M92 80 C155 94 192 127 262 190" />
        <path className="connection-flow connection-git" d="M92 80 C155 94 192 127 262 190" />
        <path className="connection-track connection-session" d="M320 49 C320 96 320 133 320 188" />
        <path className="connection-flow connection-session" d="M320 49 C320 96 320 133 320 188" />
        <path className="connection-track connection-decisions" d="M548 80 C485 94 448 127 378 190" />
        <path className="connection-flow connection-decisions" d="M548 80 C485 94 448 127 378 190" />
      </svg>

      {sources.map((source) => (
        <button
          className={`source-pill source-pill-${source.id}`}
          data-active={activeSource === source.id}
          key={source.id}
          type="button"
          aria-label={`Highlight ${source.label} connection`}
          onBlur={() => setActiveSource(null)}
          onFocus={() => setActiveSource(source.id)}
          onPointerEnter={() => setActiveSource(source.id)}
          onPointerLeave={() => setActiveSource(null)}
        >
          <span className="source-pip" aria-hidden="true" />
          {source.label}
        </button>
      ))}

      <div className="scene-label scene-label-top">
        <span className="scene-label-dot" aria-hidden="true" />
        {activePhase === 2 ? "RESUME PREVIEW" : "SAMPLE CHECKPOINT"}
      </div>

      <motion.div
        className="artifact-card-wrap"
        style={{ rotateX: prefersReducedMotion ? 0 : scrollRotateX }}
      >
        <motion.article
          className="artifact-window"
          style={{
            rotateX: prefersReducedMotion ? 0 : pointerRotateX,
            rotateY: prefersReducedMotion ? 0 : pointerRotateY,
          }}
          whileHover={
            prefersReducedMotion
              ? undefined
              : { z: 18, scale: 1.012, transition: { type: "spring", stiffness: 240, damping: 22 } }
          }
        >
          <div className="window-bar">
            <span className="window-indicator" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="window-file">handoff.md</span>
            <span className="window-state">{currentPhase.status}</span>
          </div>

          <div className="phase-content">
            <div className="phase-topline">
              <span className="project-index">{currentPhase.eyebrow}</span>
              <span className="phase-flag">
                <span className="footer-status" aria-hidden="true" />
                SAMPLE
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                className="phase-panel"
                key={activePhase}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8, rotateX: -3 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6, rotateX: 2 }}
                transition={{ duration: motionDuration, ease: "easeOut" }}
              >
                <h2>{currentPhase.title}</h2>
                <div className="phase-entries">
                  {currentPhase.entries.map((entry) => (
                    <div className="phase-entry" key={entry.label}>
                      <span className="field-label">{entry.label}</span>
                      <span>{entry.text}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="window-footer">
              <span>
                <span className="footer-status" aria-hidden="true" />
                Illustrative example
              </span>
              <span>HUMAN-REVIEWED</span>
            </div>
          </div>
        </motion.article>
      </motion.div>

      <div className="stage-controls" role="group" aria-label="Handoff demo steps">
        {phases.map((phase, index) => (
          <button
            className="stage-tab"
            key={phase.label}
            type="button"
            aria-pressed={activePhase === index}
            onClick={() => handlePhaseSelect(index)}
          >
            {activePhase === index && (
              <motion.span
                className="stage-tab-active"
                layoutId="handoff-active-tab"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 350, damping: 32 }
                }
              />
            )}
            <span className="stage-tab-index">0{index + 1}</span>
            <span>{phase.label}</span>
          </button>
        ))}
      </div>

      <figcaption>
        Click through a sample checkpoint. The CLI writes the same fields as
        reviewed Markdown.
      </figcaption>
    </figure>
  );
}
