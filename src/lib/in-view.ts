/*
 * "Fully in view" trigger shared by the figure engine and the preview cards.
 *
 * An element counts as in view when about 30% of it is visible below any sticky or
 * fixed header (or it covers 30% of the screen if taller). Anything already showing
 * when the page loads starts straight away, so the first screen never sits in its
 * dimmed start state waiting for a scroll.
 */
const SETTLE_MS = 0;
const COVER = 0.3;

let insetCandidates: HTMLElement[] | null = null;

/** Bottom edge of sticky or fixed bars pinned to the top of the viewport. */
function topInset() {
  insetCandidates ??= [...document.querySelectorAll<HTMLElement>("body *")].filter((el) => {
    const position = getComputedStyle(el).position;
    return position === "sticky" || position === "fixed";
  });
  let inset = 0;
  for (const el of insetCandidates) {
    const rect = el.getBoundingClientRect();
    const pinned = rect.top <= 1 && rect.height > 0 && rect.bottom < window.innerHeight * 0.4;
    if (pinned && rect.width >= window.innerWidth * 0.5) inset = Math.max(inset, rect.bottom);
  }
  return inset;
}

export function isFullyInView(el: Element) {
  return visibleShare(el) >= COVER;
}

function visibleShare(el: Element) {
  const rect = el.getBoundingClientRect();
  if (!rect.height) return 0;
  const top = topInset();
  const bottom = window.innerHeight;
  const available = bottom - top;
  const visible = Math.min(rect.bottom, bottom) - Math.max(rect.top, top);
  return Math.max(0, visible) / Math.min(rect.height, available);
}

interface Watch {
  el: Element;
  onEnter: () => void;
  timer: number;
  near: boolean;
}

const watches = new Set<Watch>();
let frame = 0;

function check() {
  frame = 0;
  watches.forEach((watch) => {
    if (!watch.near) return;
    const inView = isFullyInView(watch.el);
    if (inView && !SETTLE_MS) {
      watch.onEnter();
    } else if (inView && !watch.timer) {
      watch.timer = window.setTimeout(() => {
        watch.timer = 0;
        if (watches.has(watch) && isFullyInView(watch.el)) watch.onEnter();
      }, SETTLE_MS);
    } else if (!inView && watch.timer) {
      clearTimeout(watch.timer);
      watch.timer = 0;
    }
  });
}

const schedule = () => {
  if (!frame) frame = requestAnimationFrame(check);
};

let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("load", schedule);
}

const nearObserver =
  "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          watches.forEach((watch) => {
            if (watch.el === entry.target) watch.near = entry.isIntersecting;
          });
        });
        schedule();
      })
    : null;

/**
 * Call onEnter each time el settles fully into view (until the returned function stops it).
 * Returns null when IntersectionObserver is unavailable.
 */
export function whenFullyInView(el: Element, onEnter: () => void) {
  if (!nearObserver) return null;
  const watch: Watch = { el, onEnter, timer: 0, near: false };
  // Already on the first screen at load: start now rather than show the start state.
  if (document.readyState !== "complete" && window.scrollY < 2 && visibleShare(el) > 0) {
    requestAnimationFrame(() => onEnter());
    return () => {};
  }
  watches.add(watch);
  nearObserver.observe(el);
  listen();
  schedule();
  return () => {
    clearTimeout(watch.timer);
    watches.delete(watch);
    nearObserver.unobserve(el);
  };
}
