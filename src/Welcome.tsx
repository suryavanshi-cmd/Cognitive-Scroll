import { useState } from "react";
import {
  ArrowRight,
  Brain,
  Focus,
  Puzzle,
  Sparkles,
  Timer,
} from "lucide-react";
import "./welcome.css";

export const WELCOME_KEY = "brainscroll.welcome.v1";
export const GOALS = [
  "Mix it up",
  "Memory",
  "Logic",
  "Mathematics",
  "Visual",
  "Reaction",
  "Spatial",
] as const;
export type Goal = (typeof GOALS)[number];
export function readWelcome(): Goal | null {
  try {
    const value = localStorage.getItem(WELCOME_KEY);
    return GOALS.find((g) => g === value) ?? null;
  } catch {
    return null;
  }
}
export function Welcome({ onStart }: { onStart: (goal: Goal) => void }) {
  const [choice, choose] = useState<number | null>(null);
  const [goal, setGoal] = useState<Goal>("Mix it up");
  const [breathing, setBreathing] = useState(false);
  return (
    <div className="welcome">
      <div className="welcome-shell">
        <div className="welcome-top">
          <a className="welcome-brand" href="/" aria-label="BrainScroll home">
            <img src="/icon.svg" alt="" /> BrainScroll
          </a>
          <button className="welcome-skip" onClick={() => onStart(goal)}>
            Skip to puzzles <ArrowRight size={16} />
          </button>
        </div>
        <div className="welcome-layout">
          <section className="welcome-intro" aria-labelledby="welcome-title">
            <div className="welcome-art" aria-hidden="true">
              <div className="welcome-orbit o1" />
              <div className="welcome-orbit o2" />
              <div className="welcome-orbit o3" />
              <div className="welcome-core">
                <Brain size={54} strokeWidth={1.4} />
              </div>
              <span className="welcome-spark s1" />
              <span className="welcome-spark s2" />
              <span className="welcome-spark s3" />
            </div>
            <h1 id="welcome-title">
              A little less scrolling.
              <br />
              <span>A little more thinking.</span>
            </h1>
            <p>
              Pause for a moment. Then explore playful, interactive challenges
              for your memory, attention and reasoning.
            </p>
            <button
              className="welcome-try"
              onClick={() => {
                document
                  .getElementById("welcome-challenge")
                  ?.focus({ preventScroll: true });
                document
                  .getElementById("welcome-challenge")
                  ?.scrollIntoView({
                    block: "start",
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  });
              }}
            >
              Try a challenge <ArrowRight size={17} />
            </button>
            <button
              className="welcome-pause"
              aria-pressed={breathing}
              onClick={() => setBreathing((v) => !v)}
            >
              <Focus size={17} />{" "}
              {breathing ? "End mindful pause" : "Take a mindful pause"}
            </button>
            {breathing && (
              <div className="welcome-breathe">
                <span className="welcome-breath-dot" />
                <p>
                  Let your breathing follow its natural rhythm. No need to hold
                  or force it.
                </p>
              </div>
            )}
            <div className="welcome-features">
              <span>
                <Timer size={16} /> Short challenges
              </span>
              <span>
                <Puzzle size={16} /> Learn as you play
              </span>
              <span>
                <Sparkles size={16} /> No account needed
              </span>
            </div>
          </section>
          <section className="welcome-card" aria-labelledby="welcome-challenge">
            <div className="welcome-card-label">
              <span>TRY A CHALLENGE</span>
              <span>Untimed</span>
            </div>
            <h2 id="welcome-challenge" tabIndex={-1}>
              Think before you tap.
            </h2>
            <div
              className="welcome-equation"
              aria-label="30 divided by one half plus 10"
            >
              30 ÷ ½ + 10
            </div>
            <div className="welcome-options">
              {[25, 40, 70, 15].map((n) => (
                <button
                  key={n}
                  className={
                    choice === n ? (n === 70 ? "correct" : "incorrect") : ""
                  }
                  aria-pressed={choice === n}
                  onClick={() => choose(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="welcome-feedback" role="status">
              {choice === 70
                ? "Correct! Dividing by ½ means multiplying by 2. 60 + 10 = 70."
                : choice !== null
                  ? "Try again. Dividing by half means asking how many halves fit."
                  : "Choose an answer whenever you're ready."}
            </p>
            <fieldset>
              <legend>What would you like to practice?</legend>
              <div className="welcome-goals">
                {GOALS.map((g) => (
                  <button
                    type="button"
                    key={g}
                    aria-pressed={goal === g}
                    onClick={() => setGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </fieldset>
            <button className="welcome-start" onClick={() => onStart(goal)}>
              Start exploring <ArrowRight size={19} />
            </button>
            <p className="welcome-note">
              Practice at your own pace. Your progress stays on this device.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
