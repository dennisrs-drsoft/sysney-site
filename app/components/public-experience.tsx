"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import "./public-experience.css";
import "./brand-motion.css";

export function PublicExperience({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const lastSound = useRef(0);
  const feedbackSelector = "a,button,summary,input,select,textarea,article,figure,.product-window,.journey-line li,.solution-audience li,.service-row";
  const [classicSound, setClassicSound] = useState(false);
  const [sound, setSound] = useState(false);
  const [paused, setPaused] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [volume, setVolume] = useState(60);
  const isAdmin = pathname.startsWith("/admin") || pathname.startsWith("/cliente/");
  const isTour = pathname === "/tour-sisblink";

  useEffect(() => {
    if (isAdmin || isTour || !root.current) return;
    const host = root.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = matchMedia("(min-width: 1025px) and (hover: hover) and (pointer: fine)");
    const ambient = host.querySelector<HTMLElement>(".ambient-stage");
    let frame = 0;
    const update = () => {
      frame = 0;
      ambient?.style.setProperty("--scroll", `${paused || reduced.matches || !finePointer.matches ? 0 : Math.min(window.scrollY * 0.06, 260)}px`);
      if (paused || reduced.matches || !finePointer.matches) {
        ambient?.style.setProperty("--pointer-x", "0px");
        ambient?.style.setProperty("--pointer-y", "0px");
      }
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const pointer = (event: PointerEvent) => {
      if (paused || reduced.matches || event.pointerType !== "mouse" || !finePointer.matches) return;
      ambient?.style.setProperty("--pointer-x", `${(event.clientX / innerWidth - 0.5) * 35}px`);
      ambient?.style.setProperty("--pointer-y", `${(event.clientY / innerHeight - 0.5) * 25}px`);
    };
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0, rootMargin: "120px 0px" });
    host.querySelectorAll("[data-reveal], .screen-showcase").forEach(element => {
      observer.observe(element);
    });
    if (finePointer.matches) window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pointermove", pointer, { passive: true });
    reduced.addEventListener("change", update);
    update();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", scroll); window.removeEventListener("pointermove", pointer); reduced.removeEventListener("change", update); };
  }, [pathname, paused, isAdmin, isTour]);

  useEffect(() => () => { void audio.current?.close(); }, []);

  async function toggleSound() {
    if (sound) { setSound(false); return; }
    try {
      if (!audio.current) audio.current = new AudioContext();
      if (audio.current.state === "suspended") await audio.current.resume();
      setSound(audio.current.state === "running");
      setAudioError(audio.current.state !== "running");
      if (audio.current.state === "running") tone(true, true);
    } catch { setAudioError(true); setSound(false); }
  }

  function tone(high = false, force = false) {
    if ((!sound && !force) || (!force && Date.now() - lastSound.current < 160)) return;
    const context = audio.current;
    if (!context || context.state !== "running") return;
    lastSound.current = Date.now();
    const notes = classicSound ? [high ? 640 : 420] : [392, 587.33, 880];
    for (const [index, frequency] of notes.entries()) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.035;
      oscillator.type = !classicSound && index === 0 ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      if (classicSound) oscillator.frequency.exponentialRampToValueAtTime(high ? 900 : 520, start + 0.06);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume / 100 * (classicSound ? 0.18 : 0.09 / (index + 1)), start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start);
      oscillator.stop(start + 0.25);
    }
  }

  if (isAdmin || pathname === "/criacao-de-sites") return children;
  return <div ref={root} className={`sysney-experience${paused ? " motion-paused" : ""}${sound ? " sound-enabled" : ""}`}
    onFocus={event => {
      if (classicSound && event.target.closest(feedbackSelector)) tone();
    }}
    onClick={event => {
      const target = event.target;
      if (!(target instanceof Element) || target.closest(".experience-controls")) return;
      if (target.closest(classicSound ? feedbackSelector : "a,button,summary")) tone(true);
    }}
    onPointerOver={event => {
      if (!classicSound || !(event.target instanceof Element)) return;
      const target = event.target.closest(feedbackSelector);
      const previous = event.relatedTarget;
      if (target && (!(previous instanceof Node) || !target.contains(previous))) tone();
    }}>
    {!isTour && <div className="ambient-stage" aria-hidden="true"><div className="ambient-orbit orbit-one" /><div className="ambient-orbit orbit-two" /><div className="ambient-swan-track"><div className="ambient-core" /></div></div>}
    <div className="route-surface" key={pathname}>{children}</div>
    <details className="experience-controls">
      <summary aria-label="Preferências de som e movimento" title="Som e movimento">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M4 6h5m4 0h7M4 12h10m4 0h2M4 18h2m4 0h10M9 4v4m9 2v4M6 16v4" />
        </svg>
      </summary>
      <div className="experience-panel" aria-label="Preferências da experiência">
      <button type="button" aria-pressed={sound} onClick={toggleSound}>Som {sound ? "ligado" : "desligado"}</button>
      <button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? "Retomar movimento" : "Pausar movimento"}</button>
      {sound && <div className="sound-settings">
        <label>Estilo <select className="bg-[#061d29] text-white" value={classicSound ? "classic" : "synth"} onChange={event => setClassicSound(event.target.value === "classic")}>
          <option value="synth">Acorde eletrônico</option>
          <option value="classic">Toque clássico</option>
        </select></label>
        <label>Volume <input aria-label="Volume dos efeitos" type="range" min="10" max="100" value={volume} onChange={event => setVolume(Number(event.target.value))} /></label><button type="button" onClick={event => { event.stopPropagation(); tone(true, true); }}>Testar som ♪</button></div>}
      {audioError && <span role="status">Áudio indisponível neste navegador.</span>}
      </div>
    </details>
  </div>;
}
