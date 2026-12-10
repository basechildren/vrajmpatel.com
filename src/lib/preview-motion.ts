import { whenFullyInView } from "./in-view";

/*
 * Play-once entrance for the project preview cards.
 *
 * The cards are static HTML. Only when motion is allowed do we mark them "pending"
 * (CSS moves their parts to a start state), then flip them to "play" once a card is
 * well into view, and CSS transitions carry each part to its natural state. When the
 * longest transition ends the attribute is removed, leaving the original markup.
 */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function settle(card: HTMLElement) {
  delete card.dataset.previewMotion;
}

function play(card: HTMLElement) {
  if (card.dataset.previewMotion !== "pending") return;
  card.dataset.previewMotion = "play";
  // Longest delay + duration in the card, then hand back to the static state.
  let longest = 0;
  card.querySelectorAll<HTMLElement>("[data-pm]").forEach((el) => {
    const style = getComputedStyle(el);
    const delays = style.transitionDelay.split(",").map(parseFloat);
    const durations = style.transitionDuration.split(",").map(parseFloat);
    durations.forEach((d, i) => {
      longest = Math.max(longest, (d + (delays[i] ?? delays[0] ?? 0)) * 1000);
    });
  });
  window.setTimeout(() => settle(card), longest + 1800);
}

const cards = [...document.querySelectorAll<HTMLElement>("[data-preview-motion]")];

if (!reducedMotion.matches && "IntersectionObserver" in window && cards.length) {
  const stops = new Map<HTMLElement, () => void>();
  const stop = (card: HTMLElement) => {
    stops.get(card)?.();
    stops.delete(card);
  };

  cards.forEach((card) => {
    card.dataset.previewMotion = "pending";
    // Play only once the whole card is on screen and scrolling has settled.
    const cancel = whenFullyInView(card, () => {
      stop(card);
      play(card);
    });
    if (cancel) stops.set(card, cancel);
  });

  const finishAll = () =>
    cards.forEach((card) => {
      stop(card);
      settle(card);
    });
  reducedMotion.addEventListener("change", () => reducedMotion.matches && finishAll());
  window.addEventListener("beforeprint", finishAll);
  document.addEventListener("focusin", (event) => {
    const card = (event.target as Element | null)?.closest?.<HTMLElement>("[data-preview-motion]");
    if (card) {
      stop(card);
      settle(card);
    }
  });
}
