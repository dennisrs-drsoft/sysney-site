import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

type Slot = { title: string; x: number; y: number; w: number; h: number };

function panels(root: HTMLElement) {
  return Array.from(root.querySelectorAll("section"));
}

function measure(root: HTMLElement): Slot[] {
  const frame = root.getBoundingClientRect();
  return panels(root).map(card => {
    const rect = card.getBoundingClientRect();
    return { title: card.querySelector("h2")?.textContent ?? "",
      x: rect.left - frame.left, y: rect.top - frame.top, w: rect.width, h: rect.height };
  });
}

function distance(a: Slot, b: Slot) {
  return Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2);
}

// Keep matching reports in motion. Other tiles take the closest free slot,
// splitting an existing one when the next layout needs additional panels.
function matchTiles(previous: Slot[], next: Slot[]) {
  const free = new Set(previous);
  const origins = next.map(tile => {
    const same = previous.find(old => old.title === tile.title);
    if (same) free.delete(same);
    return same;
  });
  return next.map((tile, i) => {
    if (origins[i]) return origins[i];
    const candidates = free.size ? [...free] : [...previous];
    const source = candidates.sort((a,b) => distance(a,tile) - distance(b,tile))[0];
    free.delete(source);
    return source;
  });
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function assemble(root: HTMLElement, previous: Slot[], direction: number) {
  const cards = panels(root);
  const next = measure(root);
  const origins = matchTiles(previous, next);
  const animations: Animation[] = [];
  const compact = matchMedia(compactQuery).matches;
  const bounds = root.getBoundingClientRect();
  const ease = "cubic-bezier(.19,.82,.23,1)";
  root.dataset.assembling = "true";
  cards.forEach((card, i) => {
    const tile = next[i];
    if (!tile.w || !tile.h) return;
    const delay = Math.min(i, 5) * 24;
    const origin = origins[i] ?? { x:0, y:0, w:bounds.width, h:bounds.height };
    // On stacked screens limit travel to the visible part of the report.
    const inset = origins[i] ? .015 : 0;
    const sx = compact ? (direction ? 1 : .96) : (1 - 2 * inset) * origin.w / tile.w;
    const sy = compact ? (direction ? 1 : .88) : (1 - 2 * inset) * origin.h / tile.h;
    const dx = compact ? (direction ? direction * Math.min(120, tile.w * .28) : tile.w * .02) : origin.x + inset * origin.w - tile.x;
    const dy = compact ? Math.max(-34, Math.min(34, origin.y - tile.y)) : origin.y + inset * origin.h - tile.y;
    animations.push(card.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, opacity: origins[i] ? .74 : .25 },
      { transform: "none", opacity: 1 }
    ], { duration: compact ? 320 : 455, delay, easing:ease, fill:"backwards" }));
    for (const child of card.children) {
      animations.push(child.animate([{ opacity:0 }, { opacity:1 }],
        { duration:220, delay:delay + (compact ? 100 : 190), easing:"ease-out", fill:"backwards" }));
    }
  });
  const clear = () => { delete root.dataset.assembling; };
  void Promise.all(animations.map(animation => animation.finished)).then(clear, () => {});
  return () => {
    for (const animation of animations) animation.cancel();
    clear();
  };
}

const compactQuery = "(max-width:1180px)";
function watchLayout(onChange: () => void) {
  const media = matchMedia(compactQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useReportMotion<T extends string>(initial: T, ready: boolean) {
  const compact = useSyncExternalStore(watchLayout, () => matchMedia(compactQuery).matches, () => false);
  const [target, request] = useState({tab:initial, index:0});
  const [current, render] = useState(target);
  const selected = target.tab;
  function select(tab:T, index=0) {
    if (target.tab === tab && target.index === index) return;
    const next = {tab, index};
    request(next);
    if (reduced()) render(next);
  }
  const reportRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const previous = useRef<Slot[]>([]);
  const direction = useRef(0);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const button = nav?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!nav || !button) return;
    const position = () => {
      nav.style.setProperty("--tab-x", button.offsetLeft + "px");
      nav.style.setProperty("--tab-y", button.offsetTop + "px");
      nav.style.setProperty("--tab-w", button.offsetWidth + "px");
      nav.style.setProperty("--tab-h", button.offsetHeight + "px");
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(nav);
    observer.observe(button);
    return () => observer.disconnect();
  }, [selected, ready]);

  useLayoutEffect(() => {
    const root = reportRef.current;
    if (!root || target === current) return;
    previous.current = measure(root);
    direction.current = compact && current.tab === target.tab ? Math.sign(target.index-current.index) : 0;
    if (direction.current) root.style.setProperty("--leave-x", -36*direction.current+"px");
    root.dataset.leaving = "true";
    const timer = window.setTimeout(() => render(target), 145);
    return () => {
      window.clearTimeout(timer);
      root.style.removeProperty("--leave-x");
      delete root.dataset.leaving;
    };
  }, [target, current, compact]);

  useLayoutEffect(() => {
    const root = reportRef.current;
    if (!root || !ready || reduced()) return;
    const stop = assemble(root, previous.current, direction.current);
    direction.current = 0;
    previous.current = [];
    return stop;
  }, [current, ready, compact]);

  return { selected, select, view:current.tab, card:current.index, compact, navRef, reportRef };
}
