"use client";
import { useState, useEffect } from "react";
export default function Launch() {
  const [run, start] = useState(1);
  useEffect(() => {
    const replay = () => start(Date.now());
    window.addEventListener("intro", replay);
    return () => window.removeEventListener("intro", replay);
  }, []);
  useEffect(() => {
    if (!run) return;
    const close = () => start(0);
    const timer = setTimeout(
      close,
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 700 : 2750,
    );
    const key = (e) => {
      if (e.key === "Escape" || e.key === "Tab") close();
    };
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", key);
    };
  }, [run]);
  if (!run) return null;
  return (
    <button
      type="button"
      key={run}
      className="reveal"
      aria-label="SlotCraft. Your time. Your town. Sorted. Skip intro"
      onClick={() => start(0)}
    >
      <span className="orbit" />
      <span className="orbit second" />
      <span className="launchmark">
        <img src="/slotcraft-mark.png" alt="" />
        <i>✦</i>
      </span>
      <strong>SlotCraft</strong>
      <span className="tag">
        <span>Your time. </span>
        <span>Your town. </span>
        <b>Sorted.</b>
      </span>
      <small>Skip intro</small>
    </button>
  );
}
