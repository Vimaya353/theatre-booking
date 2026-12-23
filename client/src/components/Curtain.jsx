import { useEffect, useState } from "react";

function markReady() {
  // Tells the page "the curtains are opening, start the entrance animations"
  document.documentElement.classList.add("site-ready");
}

function shouldSkip() {
  try {
    if (sessionStorage.getItem("curtainOpened") === "1") return true;
  } catch {
    /* ignore */
  }
  // People who prefer less motion skip the intro
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function Curtain() {
  const [phase, setPhase] = useState(() => (shouldSkip() ? "gone" : "closed"));

  useEffect(() => {
    if (phase === "gone") markReady();
  }, [phase]);

  if (phase === "gone") return null;

  function open() {
    if (phase !== "closed") return;
    setPhase("opening");
    try {
      sessionStorage.setItem("curtainOpened", "1");
    } catch {
      /* ignore */
    }
    setTimeout(markReady, 500); // content starts rising as the curtains part
    setTimeout(() => setPhase("gone"), 2400); // remove the curtain layer
  }

  return (
    <div
      className={`curtain-stage ${phase}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label="Open the curtains to enter CinemaSeat"
    >
      <div className="curtain-panel left" />
      <div className="curtain-panel right" />
      <div className="curtain-valance" />
      <div className="curtain-center">
        <p className="curtain-kicker">Welcome to</p>
        <p className="curtain-title">CinemaSeat</p>
        <p className="curtain-hint">✦ Click anywhere to open the curtains ✦</p>
      </div>
    </div>
  );
}